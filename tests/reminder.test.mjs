import test from 'node:test';
import assert from 'node:assert/strict';

import {
  WHEEL_HOURS,
  WHEEL_MINUTES,
  normalizeWheelTime,
  toWheelSelection,
  normalizeStoredTime,
  parseQuietHours,
  isMinuteInQuietHours,
  getQuietHoursConflict,
  isDayScheduled,
  computeSuppressDateOnConfigChange,
  evaluateReminderSchedule,
  describeNextReminder,
  formatLocalDateKey
} from '../src/services/reminderTime.js';
import {
  createReminderController,
  collectTrackedTargets,
  buildItemDedupeKey
} from '../src/services/reminderService.js';

function createMemoryStore(initialOverride = {}) {
  const state = {
    user: {
      followedTopicIds: ['ai-chip'],
      ...(initialOverride.user || {})
    },
    folders: [
      { id: 'ai-chip', name: 'AI 算力与芯片追踪' },
      { id: 'semi-chain', name: '先进封装与供应链' }
    ],
    notifications: [],
    reminders: {
      enabled: true,
      time: '08:00',
      frequency: '每天',
      customDays: ['周一', '周三', '周五'],
      breakingPush: true,
      vanePush: true,
      autoPlayVoice: false,
      quietHours: '22:30 - 07:30',
      summaryStyle: '详细摘要',
      browserNotifyEnabled: false,
      trackedKeywords: ['英伟达'],
      lastTriggeredDate: '',
      suppressDateKey: '',
      pendingQuietDelivery: null,
      seenItemKeys: [],
      lastCheckAt: '',
      lastCheckSummary: '',
      ...(initialOverride.reminders || {})
    }
  };

  const registeredLive = [];

  return {
    state,
    registeredLive,
    getState: () => state,
    updateReminders: (patch) => {
      state.reminders = { ...state.reminders, ...patch };
      return state.reminders;
    },
    addNotification: (entry) => {
      if (entry.dedupeKey && state.notifications.some((n) => n.dedupeKey === entry.dedupeKey)) {
        return { added: false, item: null };
      }
      const item = { id: `n-${state.notifications.length + 1}`, unread: true, ...entry };
      state.notifications.unshift(item);
      return { added: true, item };
    },
    registerLiveIntelItems: (items = []) => {
      registeredLive.push(...items);
    }
  };
}

/* ------------------------------------------------------------------ */
/* 1. 时间滚轮范围、24 时规范化与重开回显                               */
/* ------------------------------------------------------------------ */

test('时间滚轮提供 01-24 时与 00-59 分，24 时规范化为 00:mm 并准确回显', () => {
  assert.equal(WHEEL_HOURS.length, 24);
  assert.equal(WHEEL_HOURS[0], '01');
  assert.equal(WHEEL_HOURS[23], '24');

  assert.equal(WHEEL_MINUTES.length, 60);
  assert.equal(WHEEL_MINUTES[0], '00');
  assert.equal(WHEEL_MINUTES[59], '59');

  const midnight00 = normalizeWheelTime('24', '00');
  assert.equal(midnight00.normalized, '00:00');
  assert.equal(midnight00.wheelHour, '24');
  assert.equal(midnight00.hour24, '00');
  assert.equal(midnight00.minute, '00');
  assert.equal(midnight00.isMidnight24, true);
  assert.match(midnight00.hint, /24 时.*00 时.*00:00/);

  const midnight35 = normalizeWheelTime(24, 35);
  assert.equal(midnight35.normalized, '00:35');
  assert.equal(midnight35.isMidnight24, true);
  assert.match(midnight35.hint, /00:35/);

  // 重开回显：已保存 00:35 时，滚轮小时列应精准回显 24，分钟列回显 35
  const reopenedMidnight = toWheelSelection('00:35');
  assert.equal(reopenedMidnight.wheelHour, '24');
  assert.equal(reopenedMidnight.minute, '35');
  assert.equal(reopenedMidnight.normalized, '00:35');
  assert.equal(reopenedMidnight.isMidnight24, true);

  const normal = normalizeWheelTime('08', '05');
  assert.equal(normal.normalized, '08:05');
  assert.equal(normal.wheelHour, '08');
  assert.equal(normal.isMidnight24, false);

  const reopenedNormal = toWheelSelection('08:05');
  assert.equal(reopenedNormal.wheelHour, '08');
  assert.equal(reopenedNormal.minute, '05');
  assert.equal(reopenedNormal.isMidnight24, false);

  // 非法输入兜底为 08:00
  assert.equal(normalizeStoredTime('24:09'), '00:09');
  assert.equal(normalizeStoredTime('invalid'), '08:00');
  assert.equal(normalizeStoredTime('99:99'), '08:00');
});

/* ------------------------------------------------------------------ */
/* 2. 免打扰时段解析（含跨午夜）与冲突检测                              */
/* ------------------------------------------------------------------ */

test('免打扰时段准确区分跨午夜、同日与全天提醒，并给出冲突补发提示', () => {
  const cross = parseQuietHours('22:30 - 07:30');
  assert.equal(cross.crossesMidnight, true);
  assert.equal(cross.startLabel, '22:30');
  assert.equal(cross.endLabel, '07:30');

  assert.equal(isMinuteInQuietHours(22 * 60 + 29, '22:30 - 07:30'), false);
  assert.equal(isMinuteInQuietHours(22 * 60 + 30, '22:30 - 07:30'), true);
  assert.equal(isMinuteInQuietHours(0 * 60 + 15, '22:30 - 07:30'), true);
  assert.equal(isMinuteInQuietHours(7 * 60 + 29, '22:30 - 07:30'), true);
  assert.equal(isMinuteInQuietHours(7 * 60 + 30, '22:30 - 07:30'), false);

  assert.equal(isMinuteInQuietHours(0, '00:00 - 07:30'), true);
  assert.equal(isMinuteInQuietHours(7 * 60 + 30, '00:00 - 07:30'), false);
  assert.equal(isMinuteInQuietHours(23 * 60, '00:00 - 07:30'), false);

  assert.equal(parseQuietHours('全天提醒'), null);
  assert.equal(getQuietHoursConflict('00:15', '全天提醒').conflict, false);

  const conflict = getQuietHoursConflict('00:15', '22:30 - 07:30');
  assert.equal(conflict.conflict, true);
  assert.equal(conflict.quietEnd, '07:30');
  assert.match(conflict.message, /00:15/);
  assert.match(conflict.message, /07:30/);
});

/* ------------------------------------------------------------------ */
/* 3. 本地时钟调度：频率、开关、每日去重、防改后误触发、免打扰补发        */
/* ------------------------------------------------------------------ */

test('频率判定正确支持每天、仅工作日与自定义星期', () => {
  const mon = new Date(2026, 11, 14, 8, 0, 0); // 周一
  const sat = new Date(2026, 11, 12, 8, 0, 0); // 周六
  const sun = new Date(2026, 11, 13, 8, 0, 0); // 周日

  assert.equal(isDayScheduled(sat, '每天', []), true);
  assert.equal(isDayScheduled(mon, '仅工作日', []), true);
  assert.equal(isDayScheduled(sat, '仅工作日', []), false);
  assert.equal(isDayScheduled(sun, '仅工作日', []), false);
  assert.equal(isDayScheduled(sat, '自定义', ['周六']), true);
  assert.equal(isDayScheduled(mon, '自定义', ['周六']), false);
});

test('调度评估覆盖关闭、未到点、准点、激活恢复、每日去重与修改防误触发', () => {
  const baseRem = {
    enabled: true,
    time: '08:00',
    frequency: '每天',
    customDays: [],
    quietHours: '22:30 - 07:30',
    lastTriggeredDate: '',
    suppressDateKey: '',
    pendingQuietDelivery: null
  };

  // 关闭时永不触发
  assert.equal(
    evaluateReminderSchedule({ ...baseRem, enabled: false }, new Date(2026, 11, 14, 8, 0, 0)).action,
    'idle'
  );

  // 未到点
  const before = evaluateReminderSchedule(baseRem, new Date(2026, 11, 14, 7, 59, 0));
  assert.equal(before.action, 'idle');
  assert.equal(before.reason, 'before-target');

  // 准点触发
  const onTime = evaluateReminderSchedule(baseRem, new Date(2026, 11, 14, 8, 0, 0));
  assert.equal(onTime.action, 'trigger');
  assert.equal(onTime.reason, 'on-time');

  // 切回网页激活恢复补发
  const catchUp = evaluateReminderSchedule(baseRem, new Date(2026, 11, 14, 9, 15, 0));
  assert.equal(catchUp.action, 'trigger');
  assert.equal(catchUp.reason, 'catch-up-active');

  // 每日去重
  const todayKey = formatLocalDateKey(new Date(2026, 11, 14, 9, 15, 0));
  const deduped = evaluateReminderSchedule(
    { ...baseRem, lastTriggeredDate: todayKey },
    new Date(2026, 11, 14, 9, 30, 0)
  );
  assert.equal(deduped.action, 'idle');
  assert.equal(deduped.reason, 'already-triggered-today');

  // 修改时间避免立即误触发：09:00 把时间改为 08:00 或 09:00 -> 抑制当天
  const editNow = new Date(2026, 11, 14, 9, 0, 0);
  const suppressPast = computeSuppressDateOnConfigChange({ enabled: true, time: '08:00' }, editNow);
  assert.equal(suppressPast, todayKey);
  const suppressedEval = evaluateReminderSchedule(
    { ...baseRem, suppressDateKey: suppressPast },
    new Date(2026, 11, 14, 9, 1, 0)
  );
  assert.equal(suppressedEval.action, 'idle');
  assert.equal(suppressedEval.reason, 'suppressed-after-edit');

  // 改成未来 09:05 -> 不抑制，09:05 正常触发
  const suppressFuture = computeSuppressDateOnConfigChange({ enabled: true, time: '09:05' }, editNow);
  assert.equal(suppressFuture, '');
  const futureEval = evaluateReminderSchedule(
    { ...baseRem, time: '09:05', suppressDateKey: suppressFuture },
    new Date(2026, 11, 14, 9, 5, 0)
  );
  assert.equal(futureEval.action, 'trigger');
});

test('晚间跨日补发归属原日期，不占用次日晚间的提醒', async () => {
  const store = createMemoryStore({ reminders: { time: '23:15', quietHours: '22:30 - 07:30' } });
  const controller = createReminderController({
    ...store,
    fetchHomeFeed: async () => ({items: []}),
    searchLiveNews: async () => ({items: []})
  });
  const at = (day, hour, minute) => controller.checkNow(new Date(2026, 11, day, hour, minute));
  assert.equal((await at(14, 23, 15)).action, 'defer-quiet');
  assert.equal((await at(15, 7, 29)).action, 'idle');
  assert.equal((await at(15, 7, 30)).action, 'deliver-deferred');
  assert.equal(store.state.reminders.lastTriggeredDate, '2026-12-14');
  assert.equal((await at(15, 7, 31)).action, 'idle');
  assert.equal((await at(15, 23, 15)).action, 'defer-quiet');
  assert.equal(store.state.notifications.length, 1);
});

test('免打扰冲突时先延后暂存，免打扰结束后自动补发且当日不重复', async () => {
  const store = createMemoryStore({
    reminders: {
      time: '00:30',
      quietHours: '22:30 - 07:30'
    }
  });

  let currentNow = new Date(2026, 11, 14, 0, 30, 0);
  const controller = createReminderController({
    ...store,
    now: () => currentNow,
    fetchHomeFeed: async () => ({
      items: [
        {
          id: 'live-wscn-1',
          title: '公开源要闻：AI 液冷需求走高',
          summary: '真实公开源摘要',
          source: '华尔街见闻',
          shortSource: '华尔街见闻',
          sourceUrl: 'https://wallstreetcn.com/articles/1001',
          publishedAt: currentNow.getTime()
        }
      ],
      allFailed: false
    }),
    searchLiveNews: async () => ({ items: [], allFailed: false }),
    getNotificationCtor: () => null
  });

  // 00:30 位于 22:30 - 07:30 免打扰内 -> 延后暂存，不打扰
  const first = await controller.checkNow();
  assert.equal(first.action, 'defer-quiet');
  assert.equal(store.state.notifications.length, 0);
  assert.equal(store.state.reminders.pendingQuietDelivery?.dateKey, '2026-12-14');
  assert.match(describeNextReminder(store.state.reminders, currentNow), /07:30/);

  // 07:10 仍在免打扰内 -> 继续等待
  currentNow = new Date(2026, 11, 14, 7, 10, 0);
  const stillQuiet = await controller.checkNow();
  assert.equal(stillQuiet.action, 'idle');
  assert.equal(stillQuiet.reason, 'waiting-quiet-end');
  assert.equal(store.state.notifications.length, 0);

  // 07:30 免打扰结束 -> 自动补发一次
  currentNow = new Date(2026, 11, 14, 7, 30, 0);
  const delivered = await controller.checkNow();
  assert.equal(delivered.action, 'deliver-deferred');
  assert.equal(delivered.delivered, true);
  assert.equal(delivered.hasRealContent, true);
  assert.equal(store.state.notifications.length, 1);
  assert.match(store.state.notifications[0].title, /免打扰补发/);
  assert.equal(store.state.reminders.pendingQuietDelivery, null);
  assert.equal(store.state.reminders.lastTriggeredDate, '2026-12-14');

  // 同日 08:00 再次检查 -> 每日去重，不再重复发送
  currentNow = new Date(2026, 11, 14, 8, 0, 0);
  const duplicateCheck = await controller.checkNow();
  assert.equal(duplicateCheck.action, 'idle');
  assert.equal(duplicateCheck.reason, 'already-triggered-today');
  assert.equal(store.state.notifications.length, 1);
});

/* ------------------------------------------------------------------ */
/* 4. 主题追踪去重、不伪造新闻与通知权限按需申请                        */
/* ------------------------------------------------------------------ */

test('主题追踪汇总自定义关键词与已追更专题、严格去重且公开源失败时不伪造新闻', async () => {
  const store = createMemoryStore({
    reminders: {
      trackedKeywords: ['英伟达'],
      time: '08:00'
    }
  });

  const targets = collectTrackedTargets(store.state);
  assert.equal(targets.length, 2);
  assert.equal(targets[0].query, '英伟达');
  assert.equal(targets[1].query, 'AI 算力与芯片追踪');

  const sharedArticle = {
    id: 'live-dup-1',
    title: '英伟达与云厂商合作推进液冷集群',
    summary: '公开披露信息',
    source: '华尔街见闻',
    shortSource: '华尔街见闻',
    sourceUrl: 'https://wallstreetcn.com/articles/9999',
    publishedAt: Date.now()
  };

  assert.equal(buildItemDedupeKey(sharedArticle), 'url:https://wallstreetcn.com/articles/9999');

  const controller = createReminderController({
    ...store,
    now: () => new Date(2026, 11, 14, 10, 0, 0),
    fetchHomeFeed: async () => ({ items: [], allFailed: true }),
    searchLiveNews: async () => ({ items: [sharedArticle, { ...sharedArticle }], allFailed: false }),
    getNotificationCtor: () => null
  });

  // 第一次抓取：2 个主题返回同一链接，应去重为 1 条并写入 1 条站内通知
  const r1 = await controller.runTrackedTopicsCheck({ force: true, writeNotifications: true });
  assert.equal(r1.items.length, 1);
  assert.equal(r1.newItems.length, 1);
  assert.equal(r1.addedNotificationCount, 1);
  assert.equal(store.state.notifications.length, 1);
  assert.equal(store.state.notifications[0].reportId, 'live-dup-1');
  assert.equal(store.state.notifications[0].query, '英伟达');

  // 第二次抓取同一条新闻：命中 seenItemKeys 去重，不再重复发通知
  const r2 = await controller.runTrackedTopicsCheck({ force: true, writeNotifications: true });
  assert.equal(r2.newItems.length, 0);
  assert.equal(r2.addedNotificationCount, 0);
  assert.equal(store.state.notifications.length, 1);

  // 公开源全部失败：绝不伪造新闻
  const failStore = createMemoryStore({ reminders: { time: '08:00' } });
  const failController = createReminderController({
    ...failStore,
    now: () => new Date(2026, 11, 14, 8, 0, 0),
    fetchHomeFeed: async () => ({ items: [], allFailed: true }),
    searchLiveNews: async () => ({ items: [], allFailed: true }),
    getNotificationCtor: () => null
  });

  const failTrigger = await failController.checkNow();
  assert.equal(failTrigger.delivered, true);
  assert.equal(failTrigger.hasRealContent, false);
  assert.equal(failStore.state.notifications.length, 1);
  assert.match(failStore.state.notifications[0].desc, /公开资讯源暂不可用/);
  assert.equal(failStore.state.notifications[0].reportId, '');
});

test('默认仅站内不自动请求浏览器权限，修改时间到已过时刻不立即误触发', async () => {
  let requestPermissionCalls = 0;
  let constructedNotifications = 0;

  class MockNotification {
    static permission = 'default';
    static async requestPermission() {
      requestPermissionCalls += 1;
      MockNotification.permission = 'granted';
      return 'granted';
    }
    constructor(title, opts) {
      constructedNotifications += 1;
      this.title = title;
      this.opts = opts;
    }
  }

  const store = createMemoryStore({ reminders: { time: '08:00' } });
  let currentNow = new Date(2026, 11, 14, 10, 0, 0);

  const controller = createReminderController({
    ...store,
    now: () => currentNow,
    fetchHomeFeed: async () => ({ items: [], allFailed: true }),
    searchLiveNews: async () => ({ items: [], allFailed: true }),
    getNotificationCtor: () => MockNotification
  });

  // 修改提醒时间为今天已过的 09:00 -> 立即 checkNow 不误触发，且绝不自动申请权限
  controller.applyReminderConfigChange({ time: '09:00' }, currentNow);
  const afterEdit = await controller.checkNow();
  assert.equal(afterEdit.action, 'idle');
  assert.equal(afterEdit.reason, 'suppressed-after-edit');
  assert.equal(requestPermissionCalls, 0);
  assert.equal(constructedNotifications, 0);

  // 未开启浏览器通知时试发测试通知 -> 仅写站内，不请求权限、不弹浏览器通知
  const testInApp = await controller.sendTestLocalNotification();
  assert.equal(testInApp.inAppSent, true);
  assert.equal(testInApp.browserSent, false);
  assert.equal(requestPermissionCalls, 0);
  assert.equal(constructedNotifications, 0);

  // 仅在用户主动选择开启时才请求浏览器权限，授权后再试发才真实弹出本地通知
  const permRes = await controller.requestBrowserNotificationPermission();
  assert.equal(permRes.ok, true);
  assert.equal(requestPermissionCalls, 1);

  const testBrowser = await controller.sendTestLocalNotification();
  assert.equal(testBrowser.inAppSent, true);
  assert.equal(testBrowser.browserSent, true);
  assert.equal(constructedNotifications, 1);
});
