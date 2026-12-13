/**
 * 网页内真实定时提醒与自定义主题/专题追踪服务
 *
 * 设计边界：
 * - 仅在网页保持打开或后台运行期间按用户本地时钟运行（关闭网页后纯前端无法后台定时）
 * - 支持每天 / 仅工作日 / 自定义星期、总开关、免打扰时段（冲突明确提示并在结束后自动补发）、每日去重与切回激活恢复
 * - 修改时间或开关后抑制当天已过时刻的立即误触发
 * - 复用已有 fetchHomeFeed 与 searchLiveNews 获取真实公开资讯并严格去重，绝不伪造新闻更新
 * - 默认仅站内通知，仅当用户主动选择开启浏览器通知时才请求 Notification 权限
 */
import {
  getState,
  updateReminders,
  addNotification,
  registerLiveIntelItems
} from '../data/gudaStore.js';
import { fetchHomeFeed, searchLiveNews } from './liveSearch.js';
import {
  normalizeStoredTime,
  formatLocalDateKey,
  formatLocalTimeHHMM,
  computeSuppressDateOnConfigChange,
  evaluateReminderSchedule
} from './reminderTime.js';

const MAX_SEEN_KEYS = 160;
const TICK_INTERVAL_MS = 20 * 1000;

/**
 * 为公开新闻条目生成稳定的去重键（优先规范化 sourceUrl，其次 id）
 */
export function buildItemDedupeKey(item) {
  if (!item || typeof item !== 'object') return '';
  const url = String(item.sourceUrl || '').trim().toLowerCase();
  if (url) return `url:${url}`;
  const id = String(item.id || '').trim();
  return id ? `id:${id}` : '';
}

/**
 * 从当前状态汇总用户正在追踪的自定义关键词与已追更专题
 */
export function collectTrackedTargets(state) {
  const targets = [];
  const seen = new Set();

  const pushTarget = (query, label, sourceType) => {
    const q = String(query || '').trim();
    if (!q) return;
    const norm = q.toLowerCase();
    if (seen.has(norm)) return;
    seen.add(norm);
    targets.push({ query: q, label: label || q, sourceType });
  };

  const keywords = Array.isArray(state?.reminders?.trackedKeywords) ? state.reminders.trackedKeywords : [];
  keywords.forEach((kw) => pushTarget(kw, kw, 'keyword'));

  const followedIds = Array.isArray(state?.user?.followedTopicIds) ? state.user.followedTopicIds : [];
  const folders = Array.isArray(state?.folders) ? state.folders : [];
  followedIds.forEach((fid) => {
    const folder = folders.find((f) => f.id === fid);
    if (folder?.name) {
      pushTarget(folder.name, folder.name, 'topic');
    }
  });

  return targets;
}

function buildCompactReportPayload(item) {
  if (!item || typeof item !== 'object') return null;
  return {
    id: item.id,
    title: item.title,
    shortTitle: item.shortTitle || item.title,
    summary: item.summary || '',
    category: item.category || '实时追踪',
    tagLabel: item.tagLabel || '实时追踪',
    badgeTop: item.badgeTop || '公开源',
    badgeBottom: item.badgeBottom || '实时资讯',
    source: item.source || item.shortSource || '公开资讯源',
    shortSource: item.shortSource || item.source || '公开源',
    sourceCount: item.sourceCount || 1,
    timeLabel: item.timeLabel || '刚刚',
    rankTag: item.rankTag || '# 主题追踪',
    verified: Boolean(item.verified),
    isLive: true,
    liveProvider: item.liveProvider || '',
    sourceUrl: item.sourceUrl || '',
    publishedAt: item.publishedAt || Date.now(),
    thumb: item.thumb || '',
    bullets: Array.isArray(item.bullets) ? item.bullets.slice(0, 4) : [],
    bodySections: Array.isArray(item.bodySections) ? item.bodySections.slice(0, 3) : []
  };
}

/**
 * 创建可测试、支持依赖注入的定时提醒与追踪控制器
 */
export function createReminderController(deps = {}) {
  const getStoreState = deps.getState || getState;
  const saveReminders = deps.updateReminders || updateReminders;
  const writeNotification = deps.addNotification || addNotification;
  const registerLive = deps.registerLiveIntelItems || registerLiveIntelItems;
  const loadHomeFeed = deps.fetchHomeFeed || fetchHomeFeed;
  const runLiveSearch = deps.searchLiveNews || searchLiveNews;
  const getNow = deps.now || (() => new Date());
  const getNotificationCtor =
    deps.getNotificationCtor ||
    (() => (typeof window !== 'undefined' && 'Notification' in window ? window.Notification : null));

  let intervalId = null;
  let running = false;
  let checking = false;
  let scheduleRevision = 0;
  let activeHandlers = {};
  let visibilityListener = null;
  let focusListener = null;
  let lastLiveResults = [];

  function getBrowserNotificationStatus() {
    const NotificationCtor = getNotificationCtor();
    const rem = getStoreState().reminders || {};
    if (!NotificationCtor) {
      return {
        supported: false,
        permission: 'unsupported',
        enabled: false,
        label: '当前浏览器不支持桌面通知，仅使用站内提醒'
      };
    }
    const permission = NotificationCtor.permission || 'default';
    const enabled = Boolean(rem.browserNotifyEnabled) && permission === 'granted';
    let label = '仅站内提醒（未开启浏览器通知）';
    if (permission === 'denied') {
      label = '浏览器通知已被拦截（需在浏览器站点设置中放行）';
    } else if (enabled) {
      label = '已开启站内 + 浏览器本地通知';
    } else if (permission === 'granted') {
      label = '浏览器已授权，当前处于仅站内模式';
    }
    return { supported: true, permission, enabled, label };
  }

  async function requestBrowserNotificationPermission() {
    const NotificationCtor = getNotificationCtor();
    if (!NotificationCtor) {
      saveReminders({ browserNotifyEnabled: false });
      return {
        ok: false,
        permission: 'unsupported',
        message: '当前环境不支持浏览器 Notification API，将继续使用站内提醒'
      };
    }
    if (NotificationCtor.permission === 'granted') {
      saveReminders({ browserNotifyEnabled: true });
      return { ok: true, permission: 'granted', message: '已开启浏览器本地通知（仅在网页运行时生效）' };
    }
    if (NotificationCtor.permission === 'denied') {
      saveReminders({ browserNotifyEnabled: false });
      return {
        ok: false,
        permission: 'denied',
        message: '浏览器已拒绝通知权限，请在地址栏站点设置中手动允许后再试'
      };
    }
    try {
      const result = await NotificationCtor.requestPermission();
      if (result === 'granted') {
        saveReminders({ browserNotifyEnabled: true });
        return { ok: true, permission: 'granted', message: '已获得浏览器授权，网页运行时将同步弹出本地通知' };
      }
      saveReminders({ browserNotifyEnabled: false });
      return {
        ok: false,
        permission: result,
        message: result === 'denied' ? '您拒绝了浏览器通知权限，将继续仅站内提醒' : '未完成授权，将继续仅站内提醒'
      };
    } catch {
      saveReminders({ browserNotifyEnabled: false });
      return { ok: false, permission: 'default', message: '请求浏览器通知权限失败，将继续仅站内提醒' };
    }
  }

  function disableBrowserNotification() {
    saveReminders({ browserNotifyEnabled: false });
    return { ok: true, message: '已切回「仅站内提醒」模式' };
  }

  function fireBrowserNotificationIfAllowed(title, body, clickPayload = {}) {
    const status = getBrowserNotificationStatus();
    if (!status.enabled) return false;
    const NotificationCtor = getNotificationCtor();
    if (!NotificationCtor) return false;
    try {
      const n = new NotificationCtor(title, {
        body,
        tag: clickPayload.tag || `guda-rem-${Date.now()}`
      });
      if (n && typeof activeHandlers.onNavigate === 'function') {
        n.onclick = () => {
          try {
            if (typeof window !== 'undefined' && typeof window.focus === 'function') {
              window.focus();
            }
          } catch {
            /* ignore */
          }
          if (clickPayload.reportId) {
            activeHandlers.onNavigate('report-detail', { id: clickPayload.reportId });
          } else if (clickPayload.query) {
            activeHandlers.onNavigate('search-results', { q: clickPayload.query });
          } else {
            activeHandlers.onNavigate('reminder-settings', {});
          }
        };
      }
      return true;
    } catch {
      return false;
    }
  }

  /**
   * 变更提醒配置，并计算防误触发标记（避免刚改完时间或打开开关就立即误发）
   */
  function applyReminderConfigChange(patch = {}, nowOverride) {
    const now = nowOverride || getNow();
    const prev = getStoreState().reminders || {};
    const nextPatch = { ...patch };

    if (typeof nextPatch.time === 'string') {
      nextPatch.time = normalizeStoredTime(nextPatch.time);
    }

    const mergedPreview = { ...prev, ...nextPatch };
    const touchedSchedule =
      Object.prototype.hasOwnProperty.call(nextPatch, 'time') ||
      Object.prototype.hasOwnProperty.call(nextPatch, 'frequency') ||
      Object.prototype.hasOwnProperty.call(nextPatch, 'customDays') ||
      (Object.prototype.hasOwnProperty.call(nextPatch, 'enabled') && nextPatch.enabled === true);

    if (touchedSchedule) {
      nextPatch.suppressDateKey = computeSuppressDateOnConfigChange(mergedPreview, now);
      if (nextPatch.time && nextPatch.time !== prev.time && !nextPatch.suppressDateKey) {
        nextPatch.lastTriggeredDate = '';
      }
      // 用户主动调整时间或计划后，清空旧计划产生的待补发队列
      nextPatch.pendingQuietDelivery = null;
    }

    if (Object.prototype.hasOwnProperty.call(nextPatch, 'enabled') && nextPatch.enabled === false) {
      nextPatch.pendingQuietDelivery = null;
    }

    if (touchedSchedule || 'enabled' in patch || 'quietHours' in patch) scheduleRevision++;
    return saveReminders(nextPatch);
  }

  /**
   * 抓取自定义关键词 + 已追更专题的真实公开新闻（严格去重，绝不伪造）
   */
  async function runTrackedTopicsCheck({ force = false, writeNotifications = false, maxTopics = 5 } = {}) {
    const revision = scheduleRevision;
    const state = getStoreState();
    const targets = collectTrackedTargets(state);
    const now = getNow();
    const nowLabel = formatLocalTimeHHMM(now);

    if (!targets.length) {
      const summary = '尚未添加追踪关键词或追更专题';
      saveReminders({ lastCheckAt: nowLabel, lastCheckSummary: summary });
      lastLiveResults = [];
      return { targets: [], items: [], newItems: [], allFailed: false, summary };
    }

    const settled = [];
    const batchSize = Math.max(1, Math.floor(maxTopics) || 4);
    for (let i = 0; i < targets.length; i += batchSize) {
      const batch = targets.slice(i, i + batchSize);
      settled.push(...await Promise.allSettled(batch.map(async target => ({
        target, res: await runLiveSearch(target.query, { force })
      }))));
    }

    const prevSeen = Array.isArray(state.reminders?.seenItemKeys) ? state.reminders.seenItemKeys : [];
    const seenSet = new Set(prevSeen);
    const batchSeen = new Set();
    const allItems = [];
    const newItems = [];
    let okCount = 0;

    settled.forEach((entry) => {
      if (entry.status !== 'fulfilled') return;
      const { target, res } = entry.value;
      if (!res || res.allFailed) return;
      okCount += 1;
      const list = Array.isArray(res.items) ? res.items : [];
      for (const item of list.slice(0, 4)) {
        const key = buildItemDedupeKey(item);
        if (!key || batchSeen.has(key)) continue;
        batchSeen.add(key);
        const enriched = {
          ...item,
          matchedTarget: target.label,
          matchedQuery: target.query,
          matchedSourceType: target.sourceType,
          dedupeKey: key
        };
        allItems.push(enriched);
        if (!seenSet.has(key)) {
          newItems.push(enriched);
        }
      }
    });

    const allFailed = okCount === 0;
    allItems.sort((a, b) => (b.publishedAt || 0) - (a.publishedAt || 0));
    newItems.sort((a, b) => (b.publishedAt || 0) - (a.publishedAt || 0));

    if (allItems.length) {
      registerLive(allItems);
    }

    lastLiveResults = allItems;

    let addedNotificationCount = 0;
    const nextSeen = [...prevSeen];

    if (writeNotifications && revision === scheduleRevision && newItems.length > 0) {
      // 最多写入 3 条最新真实主题更新，避免刷屏；每条都保留真实 reportPayload 与 query
      const toDeliver = newItems.slice(0, 3);
      for (const item of toDeliver) {
        const res = writeNotification({
          title: `【主题追踪 · ${item.matchedTarget}】${item.shortTitle || item.title}`,
          desc: `${item.shortSource || item.source || '公开源'} · ${item.summary || item.title}`.slice(0, 110),
          time: nowLabel,
          reportId: item.id,
          query: item.matchedQuery,
          sourceUrl: item.sourceUrl,
          kind: 'topic-track',
          dedupeKey: `track:${item.dedupeKey}`,
          reportPayload: buildCompactReportPayload(item)
        });
        if (res?.added) {
          addedNotificationCount += 1;
        }
      }
      newItems.forEach((it) => {
        if (!seenSet.has(it.dedupeKey)) {
          seenSet.add(it.dedupeKey);
          nextSeen.unshift(it.dedupeKey);
        }
      });
    }

    const summary = allFailed
      ? '公开资讯源连接失败，请稍后重试'
      : allItems.length
        ? `命中 ${allItems.length} 条公开资讯（新增 ${newItems.length} 条）`
        : '暂未检索到相关公开资讯';

    saveReminders({
      seenItemKeys: nextSeen.slice(0, MAX_SEEN_KEYS),
      lastCheckAt: nowLabel,
      lastCheckSummary: summary
    });

    return {
      targets,
      items: allItems,
      newItems,
      allFailed,
      addedNotificationCount,
      summary
    };
  }

  /**
   * 执行定时提醒送达（常规到点或免打扰结束补发）
   */
  async function executeScheduledDelivery(decision, now) {
    const state = getStoreState();
    const rem = state.reminders || {};
    const nowLabel = formatLocalTimeHHMM(now);
    const isDeferred = decision.action === 'deliver-deferred';
    const revision = scheduleRevision;

    // 1. 拉取真实今日简报（fetchHomeFeed）与追踪主题更新（searchLiveNews）
    const [feedRes, topicRes] = await Promise.all([
      loadHomeFeed({ tab: 'left', category: '全部', force: true }).catch(() => ({
        items: [],
        allFailed: true
      })),
      runTrackedTopicsCheck({ force: true, writeNotifications: rem.breakingPush !== false, maxTopics: 4 }).catch(() => ({
        items: [],
        newItems: [],
        allFailed: true,
        addedNotificationCount: 0
      }))
    ]);

    if (revision !== scheduleRevision) return { delivered: false };
    const feedItems = Array.isArray(feedRes?.items) ? feedRes.items : [];
    if (feedItems.length) {
      registerLive(feedItems);
    }

    const prevSeen = Array.isArray(getStoreState().reminders?.seenItemKeys)
      ? [...getStoreState().reminders.seenItemKeys]
      : [];
    const seenSet = new Set(prevSeen);

    const freshFeed = feedItems.filter((it) => {
      const k = buildItemDedupeKey(it);
      return k && !seenSet.has(k);
    });
    const leadItem = freshFeed[0] || feedItems[0] || topicRes.newItems[0] || topicRes.items[0] || null;

    let title = '';
    let desc = '';
    let reportId = '';
    let query = '';
    let sourceUrl = '';
    let reportPayload = null;

    const prefix = isDeferred ? `【免打扰补发 ${decision.scheduledTime}】` : `【定时提醒 ${decision.scheduledTime}】`;

    if (leadItem) {
      title = `${prefix}${leadItem.shortTitle || leadItem.title}`;
      const extraCount = Math.max(0, feedItems.length - 1) + (topicRes.newItems?.length || 0);
      desc =
        rem.summaryStyle === '仅标题提示'
          ? `${leadItem.shortSource || leadItem.source || '公开资讯源'} · 点击查看真实详情`
          : `${leadItem.shortSource || leadItem.source || '公开资讯源'}：${(leadItem.summary || leadItem.title).slice(0, 72)}${extraCount > 0 ? `（另有 ${extraCount} 条实时动态）` : ''}`;
      reportId = leadItem.id || '';
      query = leadItem.matchedQuery || '';
      sourceUrl = leadItem.sourceUrl || '';
      reportPayload = buildCompactReportPayload(leadItem);

      const leadKey = buildItemDedupeKey(leadItem);
      if (leadKey && !seenSet.has(leadKey)) {
        seenSet.add(leadKey);
        prevSeen.unshift(leadKey);
      }
    } else {
      // 绝不伪造新闻！公开源暂不可达或暂无内容时如实通知
      title = `${prefix}暂无新增资讯`;
      desc =
        feedRes?.allFailed && topicRes?.allFailed
          ? '公开资讯源暂不可用，请稍后刷新。'
          : '暂未找到匹配的公开资讯，点击调整追踪关键词。';
    }

    const notiRes = writeNotification({
      title,
      desc,
      time: nowLabel,
      reportId,
      query,
      sourceUrl,
      kind: isDeferred ? 'scheduled-deferred' : 'scheduled-daily',
      dedupeKey: `daily:${decision.dateKey}:${decision.scheduledTime}`,
      reportPayload
    });

    // 标记今日已触发并清除待补发记录（每日去重）
    saveReminders({
      lastTriggeredDate: decision.dateKey,
      pendingQuietDelivery: null,
      suppressDateKey: '',
      seenItemKeys: prevSeen.slice(0, MAX_SEEN_KEYS),
      lastCheckAt: nowLabel,
      lastCheckSummary: leadItem ? `已送达 ${decision.scheduledTime} 定时提醒` : '暂无新资讯'
    });

    if (notiRes?.added) {
      fireBrowserNotificationIfAllowed(title, desc, {
        tag: `guda-daily-${decision.dateKey}`,
        reportId,
        query
      });
      activeHandlers.onNotify?.(notiRes.item);
    }

    return {
      delivered: true,
      deferred: isDeferred,
      dateKey: decision.dateKey,
      hasRealContent: Boolean(leadItem),
      notification: notiRes?.item || null,
      topicAddedCount: topicRes.addedNotificationCount || 0
    };
  }

  /**
   * 核心时钟检查：被定时器、页面启动、切回前台（visibilitychange/focus）调用
   */
  async function checkNow(nowOverride) {
    if (checking) return { action: 'busy' };
    checking = true;
    try {
      const now = nowOverride || getNow();
      const rem = getStoreState().reminders || {};

      // 跨午夜的免打扰在次晨结束，保留前一天的待发记录。
      const todayKey = formatLocalDateKey(now);
      const yesterday = formatLocalDateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
      if (rem.pendingQuietDelivery && ![todayKey, yesterday].includes(rem.pendingQuietDelivery.dateKey)) {
        saveReminders({ pendingQuietDelivery: null });
      }

      const decision = evaluateReminderSchedule(getStoreState().reminders || {}, now);

      if (decision.action === 'defer-quiet') {
        saveReminders({
          pendingQuietDelivery: {
            dateKey: decision.dateKey,
            scheduledTime: decision.scheduledTime,
            quietEnd: decision.quietEnd,
            createdAt: now.getTime()
          }
        });
        activeHandlers.onScheduleChange?.();
        return { ...decision, deferredRecorded: true };
      }

      if (decision.action === 'trigger' || decision.action === 'deliver-deferred') {
        const result = await executeScheduledDelivery(decision, now);
        return { ...decision, ...result };
      }

      return decision;
    } finally {
      checking = false;
    }
  }

  /**
   * 真实本地测试通知（替代设置页原假按钮）
   */
  async function sendTestLocalNotification() {
    const now = getNow();
    const nowLabel = formatLocalTimeHHMM(now);
    const targets = collectTrackedTargets(getStoreState());
    let sampleItem = null;

    try {
      if (targets.length > 0) {
        const searchRes = await runLiveSearch(targets[0].query, { force: false });
        if (!searchRes.allFailed && searchRes.items?.length) {
          sampleItem = { ...searchRes.items[0], matchedQuery: targets[0].query, matchedTarget: targets[0].label };
        }
      }
      if (!sampleItem) {
        const feedRes = await loadHomeFeed({ tab: 'left', category: '全部', force: false });
        if (!feedRes.allFailed && feedRes.items?.length) {
          sampleItem = feedRes.items[0];
        }
      }
    } catch {
      sampleItem = null;
    }

    if (sampleItem) {
      registerLive([sampleItem]);
    }

    const title = sampleItem
      ? `【本地通知试发】${sampleItem.shortTitle || sampleItem.title}`
      : `【本地通知试发】咕哒提醒通道测试（${nowLabel}）`;
    const desc = sampleItem
      ? `来自真实公开源（${sampleItem.shortSource || sampleItem.source || '公开源'}），点击可查看详情。`
      : '暂时无法获取公开资讯。这是一条测试提醒。';

    const notiRes = writeNotification({
      title,
      desc,
      time: nowLabel,
      reportId: sampleItem?.id || '',
      query: sampleItem?.matchedQuery || '',
      sourceUrl: sampleItem?.sourceUrl || '',
      kind: 'test-local',
      reportPayload: sampleItem ? buildCompactReportPayload(sampleItem) : null
    });

    const browserSent = fireBrowserNotificationIfAllowed(title, desc, {
      tag: `guda-test-${Date.now()}`,
      reportId: sampleItem?.id || '',
      query: sampleItem?.matchedQuery || ''
    });

    if (notiRes?.item) {
      activeHandlers.onNotify?.(notiRes.item);
    }

    const status = getBrowserNotificationStatus();
    return {
      ok: true,
      inAppSent: Boolean(notiRes?.added),
      browserSent,
      hasRealArticle: Boolean(sampleItem),
      message: browserSent
        ? '测试提醒已发送至消息中心和浏览器'
        : status.permission === 'denied'
          ? '已写入站内通知（浏览器桌面通知已被系统/浏览器拦截）'
          : '已写入首页消息中心'
    };
  }

  function start(handlers = {}) {
    activeHandlers = handlers || {};
    if (running) return;
    running = true;

    // 第一次打开网页时，默认计划从现在开始，不追发启用前的简报。
    const plan = getStoreState().reminders;
    if (!plan.scheduleStarted && !plan.pendingQuietDelivery && !plan.lastTriggeredDate) {
      const now = getNow();
      saveReminders({
        scheduleStarted: true,
        suppressDateKey: formatLocalTimeHHMM(now) > plan.time ? formatLocalDateKey(now) : ''
      });
      activeHandlers.onScheduleChange?.();
    }
    checkNow();

    if (typeof window !== 'undefined') {
      intervalId = window.setInterval(() => {
        checkNow();
      }, TICK_INTERVAL_MS);

      visibilityListener = () => {
        if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
          checkNow();
        }
      };
      focusListener = () => {
        checkNow();
      };

      if (typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', visibilityListener);
      }
      window.addEventListener('focus', focusListener);
    }
  }

  function stop() {
    running = false;
    if (typeof window !== 'undefined' && intervalId !== null) {
      window.clearInterval(intervalId);
      intervalId = null;
    }
    if (typeof document !== 'undefined' && visibilityListener) {
      document.removeEventListener('visibilitychange', visibilityListener);
      visibilityListener = null;
    }
    if (typeof window !== 'undefined' && focusListener) {
      window.removeEventListener('focus', focusListener);
      focusListener = null;
    }
  }

  function getLastLiveResults() {
    return lastLiveResults;
  }

  return {
    start,
    stop,
    checkNow,
    applyReminderConfigChange,
    runTrackedTopicsCheck,
    sendTestLocalNotification,
    getBrowserNotificationStatus,
    requestBrowserNotificationPermission,
    disableBrowserNotification,
    getLastLiveResults
  };
}

export const reminderService = createReminderController();
