/**
 * 早八速递独立控制模块：
 * 1. 基于当前真实本地日期动态生成日期条，消除写死日期
 * 2. 「今日」优先通过 fetchHomeFeed 获取真实 6 条并 registerLiveIntelItems；
 *    离线失败与历史固定日期显式标注「样例」
 * 3. 真实 window.speechSynthesis 中文播报：支持播放/暂停/倍速/定时/上一条/下一条/进度跳转、
 *    尊重 autoPlayVoice、切页即停、浏览器不支持或失败时明确提示
 */
import { getState, getReportById, registerLiveIntelItems } from '../data/gudaStore.js';
import { fetchHomeFeed } from '../services/liveSearch.js';

const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
const SPEEDS = [
  { label: '1.0x', rate: 1 },
  { label: '1.25x', rate: 1.25 },
  { label: '1.5x', rate: 1.5 },
  { label: '2.0x', rate: 2 }
];
const TIMERS = [
  { label: '定时', kind: 'off', minutes: 0 },
  { label: '15分钟', kind: 'minutes', minutes: 15 },
  { label: '30分钟', kind: 'minutes', minutes: 30 },
  { label: '播完本集', kind: 'episode', minutes: 0 }
];
const ARCHIVE_SAMPLE_SETS = [
  ['intel-cowos-hbm', 'intel-foreign-flow', 'intel-eu-ev'],
  ['intel-eu-ev', 'intel-nvda-next', 'intel-gemini-bf'],
  ['intel-claude-next', 'intel-cowos-hbm', 'intel-pboc-liquidity'],
  ['intel-nvda-next', 'intel-eu-ev', 'intel-foreign-flow', 'intel-claude-next']
];
const CHARS_PER_SEC_BASE = 4.2;

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function pad2(n) {
  return String(Math.max(0, Math.floor(n))).padStart(2, '0');
}

function formatClock(sec) {
  const s = Math.max(0, Math.floor(sec));
  return `${pad2(Math.floor(s / 60))}:${pad2(s % 60)}`;
}

function formatDatePill(date) {
  return `${pad2(date.getMonth() + 1)}月${pad2(date.getDate())}日 · ${WEEKDAYS[date.getDay()]}`;
}

function formatShortDay(date) {
  return `${pad2(date.getMonth() + 1)}.${pad2(date.getDate())}`;
}

function buildDaySlots(now = new Date()) {
  const slots = [];
  for (let offset = 4; offset >= 1; offset -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset);
    const sampleIdx = 4 - offset;
    slots.push({
      key: `day-${offset}`,
      label: formatShortDay(d),
      pill: `${formatDatePill(d)} · 样例`,
      isToday: false,
      isSample: true,
      sampleIds: ARCHIVE_SAMPLE_SETS[sampleIdx] || ARCHIVE_SAMPLE_SETS[0]
    });
  }
  slots.push({
    key: 'today',
    label: '今日',
    pill: formatDatePill(now),
    isToday: true,
    isSample: false,
    sampleIds: []
  });
  return slots;
}

function buildSpeechScript(item, idx) {
  if (!item) return '';
  const title = String(item.title || item.shortTitle || '').replace(/\s+/g, ' ').trim();
  const summary = String(item.summary || '').replace(/\s+/g, ' ').trim();
  const body = summary && summary !== title ? `${title}。${summary}` : title;
  return `第${idx + 1}条，${body}`.slice(0, 360);
}

function estimateDurationSec(item, idx) {
  const script = buildSpeechScript(item, idx);
  return Math.max(8, Math.round(script.length / CHARS_PER_SEC_BASE));
}

function hasSpeechSupport() {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance === 'function'
  );
}

function pickChineseVoice() {
  if (!hasSpeechSupport()) return null;
  try {
    const voices = window.speechSynthesis.getVoices() || [];
    if (!voices.length) return null;
    const exactZhCn = voices.find((v) => /^zh[-_]cn$/i.test(v.lang || ''));
    if (exactZhCn) return exactZhCn;
    const anyZh = voices.find((v) => /^zh/i.test(v.lang || '') || /chinese|中文|普通话/i.test(v.name || ''));
    return anyZh || null;
  } catch {
    return null;
  }
}

function snapCharOffset(text, rawIdx) {
  const len = text.length;
  if (rawIdx <= 0) return 0;
  if (rawIdx >= len - 2) return Math.max(0, len - 2);
  let idx = Math.floor(rawIdx);
  // 若落在英文/数字词中间，前移到词首避免截断单词
  while (idx > 0 && /[A-Za-z0-9]/.test(text[idx]) && /[A-Za-z0-9]/.test(text[idx - 1])) {
    idx -= 1;
  }
  return idx;
}

function describeSpeechError(errorCode) {
  switch (errorCode) {
    case 'not-allowed':
      return '浏览器限制了自动播报，请点击播放按钮开始收听';
    case 'language-unavailable':
    case 'voice-unavailable':
      return '当前设备缺少中文语音包，无法播报';
    case 'audio-busy':
    case 'audio-hardware':
      return '音频通道正被占用或不可用，请稍后重试';
    case 'synthesis-unavailable':
    case 'synthesis-failed':
      return '系统语音合成服务暂不可用';
    case 'network':
      return '在线语音引擎网络异常，请检查网络后重试';
    default:
      return '语音播报失败，请检查系统语音设置后重试';
  }
}

function tagClassOf(cat = '') {
  if (cat.includes('宏观')) return 'bt-amber';
  if (cat.includes('新能源')) return 'bt-green';
  if (cat.includes('大模型') || cat.includes('海外')) return 'bt-purple';
  return 'bt-blue';
}

export function mountMorningBrief(root, ctx) {
  root.querySelector('.nav-btn')?.addEventListener('click', () => ctx.goBack());

  const datePill = root.querySelector('.date-pill');
  datePill?.addEventListener('click', () => ctx.navigate('reminder-settings'));

  root.querySelector('.streak-pill')?.remove();

  const playCircle = root.querySelector('.play-circle');
  const ctrlTxts = root.querySelectorAll('.player-controls .ctrl-txt');
  const speedBtn = ctrlTxts[0];
  const timerBtn = ctrlTxts[1];
  const progressTrack = root.querySelector('.progress-track');
  const progressFill = root.querySelector('.progress-fill');
  const timeSpans = root.querySelectorAll('.progress-times span');
  const playerCoverImg = root.querySelector('.cover-wrap img');
  const playerTitle = root.querySelector('.player-title');
  const playerSub = root.querySelector('.player-sub');
  const secTitle = root.querySelector('.sec-title');
  const secSub = root.querySelector('.sec-sub');
  const briefList = root.querySelector('.brief-list');
  const playerCard = root.querySelector('.player-card');

  const playSvg = `<svg width="16" height="16" viewBox="0 0 24 24" fill="#FFFFFF"><polygon points="6 4 20 12 6 20 6 4"/></svg>`;
  const pauseSvg = `<svg width="16" height="16" viewBox="0 0 24 24" fill="#FFFFFF"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>`;

  // 播放器内轻提示行（不破坏原卡片风格，用于展示不支持/失败/定时状态）
  let voiceNoticeEl = root.querySelector('.mb-voice-notice');
  if (!voiceNoticeEl && playerCard) {
    voiceNoticeEl = document.createElement('div');
    voiceNoticeEl.className = 'mb-voice-notice';
    voiceNoticeEl.style.cssText =
      'display:none;font-size:11px;line-height:1.45;padding:6px 10px;border-radius:10px;background:#FFFBEB;color:#92400E;border:1px solid #FDE68A;';
    playerCard.appendChild(voiceNoticeEl);
  }

  // 数据来源提示条（今日实时 / 离线样例 + 重试 / 历史样例）
  let sourceBarEl = root.querySelector('.mb-source-bar');
  if (!sourceBarEl && briefList && briefList.parentElement) {
    sourceBarEl = document.createElement('div');
    sourceBarEl.className = 'mb-source-bar';
    sourceBarEl.style.cssText =
      'display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 10px;border-radius:10px;background:#F5FBF7;border:1px solid #E1F4E8;font-size:11px;color:#374151;';
    briefList.parentElement.insertBefore(sourceBarEl, briefList);
  }

  const daySlots = buildDaySlots(new Date());
  const dayCells = [...root.querySelectorAll('.date-strip .day-cell')];
  dayCells.forEach((cell, idx) => {
    const slot = daySlots[idx];
    if (!slot) return;
    cell.textContent = slot.label;
    cell.setAttribute('data-day-key', slot.key);
    cell.classList.toggle('active', slot.isToday);
  });

  let activeDayKey = 'today';
  let todayStatus = 'loading'; // 'loading' | 'live' | 'offline-sample'
  let todayLiveItems = [];
  let feedReqSeq = 0;

  let activeBriefIdx = 0;
  let playing = false;
  let speechStarted = false;
  let currentCharOffset = 0;
  let elapsedSec = 0;
  let lastBoundaryAt = 0;
  let lastTickAt = 0;
  let speedIdx = 0; // 默认 1.0x，对中文语音更自然清晰
  if (speedBtn) speedBtn.textContent = SPEEDS[speedIdx].label;
  let timerIdx = 0;
  let sleepTimeoutId = null;
  let progressTickId = null;
  let startWatchdogId = null;
  let speakSessionId = 0;
  let disposed = false;
  let userInteractedPlayback = false;
  let autoPlayTriggered = false;
  let selectedVoice = pickChineseVoice();

  const setVoiceNotice = (msg = '', tone = 'warn') => {
    if (!voiceNoticeEl) return;
    if (!msg) {
      voiceNoticeEl.style.display = 'none';
      voiceNoticeEl.textContent = '';
      return;
    }
    voiceNoticeEl.style.display = 'block';
    if (tone === 'info') {
      voiceNoticeEl.style.background = '#ECFDF5';
      voiceNoticeEl.style.color = '#065F46';
      voiceNoticeEl.style.borderColor = '#A7F3D0';
    } else {
      voiceNoticeEl.style.background = '#FFFBEB';
      voiceNoticeEl.style.color = '#92400E';
      voiceNoticeEl.style.borderColor = '#FDE68A';
    }
    voiceNoticeEl.textContent = msg;
  };

  const getFallbackTodayItems = () => {
    const all = Array.isArray(getState().intelItems) ? getState().intelItems : [];
    const nonLive = all.filter((it) => it && !it.isLive);
    return (nonLive.length ? nonLive : all).slice(0, 6);
  };

  const getCurrentSlot = () => daySlots.find((s) => s.key === activeDayKey) || daySlots[daySlots.length - 1];

  const isCurrentListSample = () => {
    const slot = getCurrentSlot();
    if (!slot.isToday) return true;
    return todayStatus !== 'live';
  };

  const getCurrentBriefItems = () => {
    const slot = getCurrentSlot();
    if (slot.isToday) {
      if (todayStatus === 'live' && todayLiveItems.length) {
        return todayLiveItems;
      }
      if (todayStatus === 'offline-sample') {
        return getFallbackTodayItems();
      }
      return [];
    }
    return slot.sampleIds.map((id) => getReportById(id)).filter(Boolean);
  };

  const getActiveScriptAndDuration = () => {
    const items = getCurrentBriefItems();
    const item = items[activeBriefIdx] || items[0];
    if (!item) return { item: null, script: '', totalSec: 0 };
    const script = buildSpeechScript(item, activeBriefIdx);
    const totalSec = Math.max(8, Math.round(script.length / CHARS_PER_SEC_BASE));
    return { item, script, totalSec };
  };

  const syncProgressUi = () => {
    const { totalSec } = getActiveScriptAndDuration();
    const safeTotal = Math.max(1, totalSec);
    elapsedSec = totalSec > 0 ? Math.min(totalSec, Math.max(0, elapsedSec)) : 0;
    const pct = totalSec > 0 ? Math.min(100, Math.max(0, (elapsedSec / safeTotal) * 100)) : 0;
    if (progressFill) progressFill.style.width = `${pct.toFixed(1)}%`;
    if (timeSpans[0]) timeSpans[0].textContent = formatClock(elapsedSec);
    if (timeSpans[1]) timeSpans[1].textContent = formatClock(totalSec);
  };

  const syncPlayUi = () => {
    if (!playCircle) return;
    playCircle.innerHTML = playing ? pauseSvg : playSvg;
    playCircle.style.background = playing ? '#0E9F4B' : '';
    playCircle.setAttribute('aria-label', playing ? '暂停语音' : '播放语音');
  };

  const clearProgressTick = () => {
    if (progressTickId) {
      clearInterval(progressTickId);
      progressTickId = null;
    }
  };

  const clearStartWatchdog = () => {
    if (startWatchdogId) {
      clearTimeout(startWatchdogId);
      startWatchdogId = null;
    }
  };

  const clearSleepTimer = () => {
    if (sleepTimeoutId) {
      clearTimeout(sleepTimeoutId);
      sleepTimeoutId = null;
    }
  };

  const cancelSpeechEngine = () => {
    speakSessionId += 1;
    speechStarted = false;
    clearProgressTick();
    clearStartWatchdog();
    if (hasSpeechSupport()) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        /* 忽略底层语音引擎取消异常 */
      }
    }
  };

  const stopPlayback = ({ resetProgress = false, keepNotice = false } = {}) => {
    playing = false;
    cancelSpeechEngine();
    if (resetProgress) {
      currentCharOffset = 0;
      elapsedSec = 0;
    }
    if (!keepNotice && hasSpeechSupport()) {
      setVoiceNotice('');
    }
    syncPlayUi();
    syncProgressUi();
    renderBriefList();
  };

  const startProgressTick = () => {
    clearProgressTick();
    lastTickAt = Date.now();
    progressTickId = window.setInterval(() => {
      if (disposed || !root.isConnected) {
        cleanup();
        return;
      }
      if (!playing || !speechStarted) return;
      const now = Date.now();
      const dtSec = Math.max(0, (now - lastTickAt) / 1000);
      lastTickAt = now;
      // 如果最近 900ms 已有真实 onboundary 回调，以真实字符进度为准
      if (now - lastBoundaryAt < 900) return;
      const { script, totalSec } = getActiveScriptAndDuration();
      if (!script.length || totalSec <= 0) return;
      const rate = SPEEDS[speedIdx].rate;
      const maxEstimated = Math.max(0, totalSec - 0.5);
      elapsedSec = Math.min(maxEstimated, elapsedSec + dtSec * rate);
      currentCharOffset = Math.min(
        Math.max(0, script.length - 1),
        Math.floor((elapsedSec / totalSec) * script.length)
      );
      syncProgressUi();
    }, 250);
  };

  const speakCurrentFromOffset = (offsetChars = 0, { isAutoPlay = false } = {}) => {
    if (disposed || !root.isConnected) return false;
    if (!hasSpeechSupport()) {
      playing = false;
      syncPlayUi();
      setVoiceNotice('当前浏览器或环境不支持语音合成（speechSynthesis），请升级浏览器或使用系统浏览器收听。');
      if (!isAutoPlay) ctx.toast('当前浏览器不支持语音播报');
      return false;
    }

    const { item, script, totalSec } = getActiveScriptAndDuration();
    if (!item || !script) {
      playing = false;
      syncPlayUi();
      if (!isAutoPlay) ctx.toast('当前暂无可播报的简报内容');
      return false;
    }

    cancelSpeechEngine();
    const mySession = speakSessionId;
    const safeOffset = snapCharOffset(script, offsetChars >= script.length - 2 ? 0 : offsetChars);
    const speakText = script.slice(safeOffset).trim();
    if (!speakText) {
      currentCharOffset = 0;
      elapsedSec = 0;
      return speakCurrentFromOffset(0, { isAutoPlay });
    }

    currentCharOffset = safeOffset;
    elapsedSec = Math.round((safeOffset / script.length) * totalSec);
    playing = true;
    speechStarted = false;
    setVoiceNotice('');
    syncPlayUi();
    syncProgressUi();
    renderBriefList();

    try {
      const utter = new window.SpeechSynthesisUtterance(speakText);
      utter.lang = 'zh-CN';
      utter.rate = SPEEDS[speedIdx].rate;
      if (!selectedVoice) selectedVoice = pickChineseVoice();
      if (selectedVoice) utter.voice = selectedVoice;

      utter.onstart = () => {
        if (disposed || mySession !== speakSessionId || !root.isConnected) return;
        clearStartWatchdog();
        speechStarted = true;
        lastBoundaryAt = 0;
        startProgressTick();
      };

      utter.onboundary = (ev) => {
        if (disposed || mySession !== speakSessionId || !root.isConnected) return;
        if (typeof ev.charIndex === 'number' && ev.charIndex >= 0) {
          lastBoundaryAt = Date.now();
          const absChar = Math.min(script.length, safeOffset + ev.charIndex);
          currentCharOffset = absChar;
          elapsedSec = Math.min(totalSec, (absChar / Math.max(1, script.length)) * totalSec);
          syncProgressUi();
        }
      };

      utter.onend = () => {
        if (disposed || mySession !== speakSessionId || !root.isConnected) return;
        clearStartWatchdog();
        clearProgressTick();
        speechStarted = false;

        if (TIMERS[timerIdx].kind === 'episode') {
          timerIdx = 0;
          if (timerBtn) {
            timerBtn.textContent = TIMERS[0].label;
            timerBtn.classList.remove('is-timer-on');
          }
          playing = false;
          currentCharOffset = 0;
          elapsedSec = 0;
          syncPlayUi();
          syncProgressUi();
          renderBriefList();
          ctx.toast('本集播报完毕，已按定时停止');
          return;
        }

        const items = getCurrentBriefItems();
        if (activeBriefIdx < items.length - 1) {
          activeBriefIdx += 1;
          currentCharOffset = 0;
          elapsedSec = 0;
          speakCurrentFromOffset(0, { isAutoPlay: false });
        } else {
          playing = false;
          currentCharOffset = 0;
          elapsedSec = 0;
          syncPlayUi();
          syncProgressUi();
          renderBriefList();
          ctx.toast('本期早八语音已播报完毕');
        }
      };

      utter.onerror = (ev) => {
        if (disposed || mySession !== speakSessionId || !root.isConnected) return;
        clearStartWatchdog();
        clearProgressTick();
        speechStarted = false;
        const code = ev?.error || '';
        if (code === 'canceled' || code === 'interrupted') {
          return;
        }
        playing = false;
        const msg = describeSpeechError(code);
        setVoiceNotice(msg);
        syncPlayUi();
        renderBriefList();
        ctx.toast(msg);
      };

      window.speechSynthesis.speak(utter);

      startWatchdogId = window.setTimeout(() => {
        if (disposed || mySession !== speakSessionId || !root.isConnected) return;
        if (!speechStarted && !window.speechSynthesis.speaking) {
          playing = false;
          cancelSpeechEngine();
          const msg = isAutoPlay
            ? '浏览器限制了自动播报，请点击播放按钮开始收听'
            : '语音引擎未能启动，请检查浏览器语音支持或点击重试';
          setVoiceNotice(msg);
          syncPlayUi();
          renderBriefList();
          if (!isAutoPlay) ctx.toast(msg);
        }
      }, isAutoPlay ? 1500 : 2500);

      return true;
    } catch {
      playing = false;
      const msg = '语音播报初始化失败，当前环境可能受限';
      setVoiceNotice(msg);
      syncPlayUi();
      renderBriefList();
      if (!isAutoPlay) ctx.toast(msg);
      return false;
    }
  };

  const renderSourceBar = (items) => {
    if (!sourceBarEl) return;
    const slot = getCurrentSlot();
    if (slot.isToday && todayStatus === 'loading') {
      sourceBarEl.style.background = '#F5FBF7';
      sourceBarEl.style.borderColor = '#E1F4E8';
      sourceBarEl.innerHTML = `
        <span style="display:inline-flex;align-items:center;gap:6px;font-weight:700;color:#065F46;">
          <span class="live-dot is-pulse"></span>正在拉取今日公开早八简报（6 条）…
        </span>
        <span style="color:#6B7280;">实时公开源</span>`;
      return;
    }
    if (slot.isToday && todayStatus === 'live') {
      sourceBarEl.style.background = '#F5FBF7';
      sourceBarEl.style.borderColor = '#E1F4E8';
      sourceBarEl.innerHTML = `
        <span style="display:inline-flex;align-items:center;gap:6px;font-weight:700;color:#065F46;">
          <span class="live-dot"></span>今日实时公开源 · 共 ${items.length} 条
        </span>
        <button type="button" class="live-refresh-btn" data-mb-refresh>刷新</button>`;
      sourceBarEl.querySelector('[data-mb-refresh]')?.addEventListener('click', () => {
        loadTodayFeed(true);
      });
      return;
    }
    if (slot.isToday && todayStatus === 'offline-sample') {
      sourceBarEl.style.background = '#FFFBEB';
      sourceBarEl.style.borderColor = '#FDE68A';
      sourceBarEl.innerHTML = `
        <span style="display:inline-flex;align-items:center;gap:6px;font-weight:700;color:#92400E;">
          <span class="live-dot is-warn"></span>离线样例 · 公开源暂不可用，当前展示本地演示数据
        </span>
        <button type="button" class="live-refresh-btn" data-mb-refresh>重试</button>`;
      sourceBarEl.querySelector('[data-mb-refresh]')?.addEventListener('click', () => {
        loadTodayFeed(true);
      });
      return;
    }
    sourceBarEl.style.background = '#FFFBEB';
    sourceBarEl.style.borderColor = '#FDE68A';
    sourceBarEl.innerHTML = `
      <span style="display:inline-flex;align-items:center;gap:6px;font-weight:700;color:#92400E;">
        <span class="live-dot is-warn"></span>历史样例 · 固定本地演示数据（非当日真实归档）
      </span>`;
  };

  const renderBriefList = () => {
    if (disposed) return;
    const slot = getCurrentSlot();
    const items = getCurrentBriefItems();
    const sampleMode = isCurrentListSample();

    if (datePill) {
      datePill.textContent = slot.isToday && todayStatus === 'offline-sample'
        ? `${slot.pill} · 样例`
        : slot.pill;
    }
    if (secTitle) {
      const prefix = slot.isToday ? '今日精简必读' : `${slot.label} 样例必读`;
      secTitle.textContent =
        slot.isToday && todayStatus === 'loading' ? '今日精简必读 (加载中)' : `${prefix} (${items.length})`;
    }
    if (secSub) {
      secSub.textContent =
        slot.isToday && todayStatus === 'live'
          ? '实时公开源 · 点击查看全文'
          : slot.isToday && todayStatus === 'loading'
            ? '正在同步公开源'
            : '样例数据 · 非实时新闻';
    }

    renderSourceBar(items);

    if (slot.isToday && todayStatus === 'loading') {
      if (playerTitle) playerTitle.textContent = '正在获取今日 6 条早八简报…';
      if (playerSub) playerSub.textContent = '拉取完成后支持中文语音播报';
      if (briefList) {
        briefList.innerHTML = `
          <div class="live-skeleton-list">
            <div class="live-skeleton-row" style="height:88px;"></div>
            <div class="live-skeleton-row" style="height:88px;"></div>
            <div class="live-skeleton-row" style="height:88px;"></div>
          </div>`;
      }
      syncProgressUi();
      return;
    }

    if (activeBriefIdx >= items.length) activeBriefIdx = 0;
    const activeItem = items[activeBriefIdx];

    if (activeItem) {
      const curNum = pad2(activeBriefIdx + 1);
      const curName = activeItem.shortTitle || activeItem.title || '';
      if (playerCoverImg) {
        const nextSrc = activeItem.thumb || 'assets/media/icon_morning_3d.png';
        if (playerCoverImg.getAttribute('src') !== nextSrc) {
          playerCoverImg.style.opacity = '0.35';
          playerCoverImg.setAttribute('src', nextSrc);
          requestAnimationFrame(() => {
            playerCoverImg.style.opacity = '1';
          });
        }
        playerCoverImg.alt = curName;
      }
      if (playerTitle) {
        playerTitle.textContent = `${curNum} ${curName}`;
      }
      if (playerSub) {
        if (items.length > 1) {
          const nextIdx = (activeBriefIdx + 1) % items.length;
          const nextItem = items[nextIdx];
          playerSub.textContent = `下一条：${pad2(nextIdx + 1)} ${nextItem.shortTitle || nextItem.title || ''}`;
        } else {
          playerSub.textContent = '已是当前列表最后一条简报';
        }
      }
    }

    if (!briefList) return;
    if (!items.length) {
      briefList.innerHTML = `<div style="padding:20px 12px;text-align:center;color:#6B7280;font-size:12.5px;background:#fff;border-radius:14px;">暂无可展示简报</div>`;
      syncProgressUi();
      return;
    }

    briefList.innerHTML = items
      .map((item, idx) => {
        const isCur = idx === activeBriefIdx;
        const num = pad2(idx + 1);
        const durSec = estimateDurationSec(item, idx);
        const srcMeta = item.isLive
          ? `${escapeHtml(item.shortSource || item.source || '公开源')} · ${escapeHtml(item.timeLabel || '实时')}`
          : `样例 · ${item.sourceCount || 3} 个示例信源`;
        const tagText = sampleMode
          ? `样例 · ${item.tagLabel || item.category || '简报'}`
          : item.tagLabel || item.category || '实时资讯';
        return `
          <div class="brief-card${isCur ? ' playing' : ''}" data-brief-idx="${idx}" data-report-id="${escapeHtml(item.id)}">
            <div class="brief-top">
              <div class="brief-idx"><span class="idx-box">${num}</span><span>${isCur ? (playing ? '播报中' : '当前选中') : '待播报'}</span></div>
              <span class="brief-tag ${tagClassOf(item.tagLabel || item.category || '')}">${escapeHtml(tagText)}</span>
            </div>
            <div class="brief-title">${escapeHtml(item.shortTitle || item.title)}</div>
            <div class="brief-desc">一句话要点：${escapeHtml(item.summary || item.title)}</div>
            <div class="brief-foot">
              <span>预计 ${formatClock(durSec)} · ${srcMeta}</span>
              <span class="foot-link">查看全文 &gt;</span>
            </div>
          </div>`;
      })
      .join('');

    briefList.querySelectorAll('.brief-card').forEach((card) => {
      const idx = Number(card.getAttribute('data-brief-idx'));
      const reportId = card.getAttribute('data-report-id');
      card.querySelector('.foot-link')?.addEventListener('click', (e) => {
        e.stopPropagation();
        stopPlayback();
        ctx.navigate('report-detail', { id: reportId });
      });
      card.querySelector('.brief-top')?.addEventListener('click', (e) => {
        e.stopPropagation();
        userInteractedPlayback = true;
        activeBriefIdx = idx;
        currentCharOffset = 0;
        elapsedSec = 0;
        speakCurrentFromOffset(0, { isAutoPlay: false });
      });
      card.addEventListener('click', () => {
        if (idx !== activeBriefIdx) {
          activeBriefIdx = idx;
          currentCharOffset = 0;
          elapsedSec = 0;
          if (playing) {
            speakCurrentFromOffset(0, { isAutoPlay: false });
          } else {
            syncProgressUi();
            renderBriefList();
          }
          return;
        }
        stopPlayback();
        ctx.navigate('report-detail', { id: reportId });
      });
    });

    syncProgressUi();
  };

  const maybeAutoPlay = () => {
    if (disposed || !root.isConnected || autoPlayTriggered || userInteractedPlayback) return;
    if (!getState().reminders?.autoPlayVoice) return;
    if (getCurrentBriefItems().length === 0) return;
    autoPlayTriggered = true;
    speakCurrentFromOffset(0, { isAutoPlay: true });
  };

  const loadTodayFeed = async (force = false) => {
    const seq = ++feedReqSeq;
    todayStatus = 'loading';
    if (activeDayKey === 'today') {
      stopPlayback({ resetProgress: true, keepNotice: true });
    }
    try {
      const res = await fetchHomeFeed({ tab: 'left', category: '全部', force });
      if (disposed || seq !== feedReqSeq || !root.isConnected) return;
      if (!res?.allFailed && Array.isArray(res?.items) && res.items.length > 0) {
        const six = res.items.slice(0, 6);
        registerLiveIntelItems(six);
        todayLiveItems = six;
        todayStatus = 'live';
      } else {
        todayLiveItems = [];
        todayStatus = 'offline-sample';
      }
    } catch {
      if (disposed || seq !== feedReqSeq || !root.isConnected) return;
      todayLiveItems = [];
      todayStatus = 'offline-sample';
    }
    if (activeDayKey === 'today') {
      activeBriefIdx = 0;
      currentCharOffset = 0;
      elapsedSec = 0;
      renderBriefList();
      maybeAutoPlay();
    }
  };

  // 播放 / 暂停
  playCircle?.addEventListener('click', () => {
    userInteractedPlayback = true;
    if (playing) {
      stopPlayback({ resetProgress: false });
      ctx.toast('已暂停语音播报');
    } else {
      const ok = speakCurrentFromOffset(currentCharOffset, { isAutoPlay: false });
      if (ok) ctx.toast('正在中文播报早八速递');
    }
  });

  // 上一条 / 下一条
  const navCtrlSvgs = [...root.querySelectorAll('.player-controls > svg')];
  navCtrlSvgs[0]?.addEventListener('click', () => {
    const items = getCurrentBriefItems();
    if (!items.length) return;
    userInteractedPlayback = true;
    activeBriefIdx = (activeBriefIdx - 1 + items.length) % items.length;
    currentCharOffset = 0;
    elapsedSec = 0;
    if (playing) {
      speakCurrentFromOffset(0, { isAutoPlay: false });
    } else {
      syncProgressUi();
      renderBriefList();
    }
    ctx.toast(`已切换至第 ${pad2(activeBriefIdx + 1)} 条简报`);
  });
  navCtrlSvgs[1]?.addEventListener('click', () => {
    const items = getCurrentBriefItems();
    if (!items.length) return;
    userInteractedPlayback = true;
    activeBriefIdx = (activeBriefIdx + 1) % items.length;
    currentCharOffset = 0;
    elapsedSec = 0;
    if (playing) {
      speakCurrentFromOffset(0, { isAutoPlay: false });
    } else {
      syncProgressUi();
      renderBriefList();
    }
    ctx.toast(`已切换至第 ${pad2(activeBriefIdx + 1)} 条简报`);
  });

  // 进度跳转（按字符偏移真实重播）
  progressTrack?.addEventListener('click', (e) => {
    const { script, totalSec } = getActiveScriptAndDuration();
    if (!script.length || totalSec <= 0) return;
    const rect = progressTrack.getBoundingClientRect();
    if (!rect.width) return;
    userInteractedPlayback = true;
    const ratio = Math.min(0.98, Math.max(0, (e.clientX - rect.left) / rect.width));
    const nextOffset = snapCharOffset(script, Math.floor(ratio * script.length));
    currentCharOffset = nextOffset;
    elapsedSec = Math.round((nextOffset / script.length) * totalSec);
    if (playing) {
      speakCurrentFromOffset(nextOffset, { isAutoPlay: false });
    } else {
      syncProgressUi();
    }
  });

  // 倍速切换
  speedBtn?.addEventListener('click', () => {
    speedIdx = (speedIdx + 1) % SPEEDS.length;
    speedBtn.textContent = SPEEDS[speedIdx].label;
    ctx.toast(`播报倍速已切换为 ${SPEEDS[speedIdx].label}`);
    if (playing) {
      speakCurrentFromOffset(currentCharOffset, { isAutoPlay: false });
    }
  });

  // 定时关闭（真实倒计时 + 播完本集）
  timerBtn?.addEventListener('click', () => {
    timerIdx = (timerIdx + 1) % TIMERS.length;
    const mode = TIMERS[timerIdx];
    timerBtn.textContent = mode.label;
    timerBtn.classList.toggle('is-timer-on', mode.kind !== 'off');
    clearSleepTimer();
    if (mode.kind === 'minutes') {
      sleepTimeoutId = window.setTimeout(() => {
        if (disposed) return;
        timerIdx = 0;
        if (timerBtn) {
          timerBtn.textContent = TIMERS[0].label;
          timerBtn.classList.remove('is-timer-on');
        }
        stopPlayback({ resetProgress: false });
        ctx.toast(`已到 ${mode.label} 定时，停止早八语音播报`);
      }, mode.minutes * 60 * 1000);
      ctx.toast(`已设置 ${mode.label} 后自动停止播报`);
    } else if (mode.kind === 'episode') {
      ctx.toast('已设置：播完本集后自动停止');
    } else {
      ctx.toast('已关闭定时停止');
    }
  });

  // 日期切换
  dayCells.forEach((cell) => {
    cell.addEventListener('click', () => {
      const nextKey = cell.getAttribute('data-day-key') || 'today';
      if (nextKey === activeDayKey) return;
      dayCells.forEach((c) => c.classList.remove('active'));
      cell.classList.add('active');
      activeDayKey = nextKey;
      activeBriefIdx = 0;
      currentCharOffset = 0;
      elapsedSec = 0;
      userInteractedPlayback = true;
      stopPlayback({ resetProgress: true });
      const slot = getCurrentSlot();
      ctx.toast(slot.isToday ? '已切换至今日早八简报' : `已切换至 ${slot.label} 历史样例`);
    });
  });

  // 语音列表异步就绪监听
  const handleVoicesChanged = () => {
    selectedVoice = pickChineseVoice();
  };
  if (hasSpeechSupport() && typeof window.speechSynthesis.addEventListener === 'function') {
    window.speechSynthesis.addEventListener('voiceschanged', handleVoicesChanged);
  }

  // 切页与离开时彻底停止播报与定时器
  let domObserver = null;
  const cleanup = () => {
    if (disposed) return;
    disposed = true;
    playing = false;
    clearSleepTimer();
    cancelSpeechEngine();
    if (hasSpeechSupport() && typeof window.speechSynthesis.removeEventListener === 'function') {
      window.speechSynthesis.removeEventListener('voiceschanged', handleVoicesChanged);
    }
    window.removeEventListener('hashchange', cleanup);
    window.removeEventListener('popstate', cleanup);
    window.removeEventListener('pagehide', cleanup);
    window.removeEventListener('beforeunload', cleanup);
    if (domObserver) {
      domObserver.disconnect();
      domObserver = null;
    }
  };

  window.addEventListener('hashchange', cleanup);
  window.addEventListener('popstate', cleanup);
  window.addEventListener('pagehide', cleanup);
  window.addEventListener('beforeunload', cleanup);

  if (typeof MutationObserver === 'function' && root.parentElement) {
    domObserver = new MutationObserver(() => {
      if (!root.isConnected) cleanup();
    });
    domObserver.observe(root.parentElement, { childList: true });
  }

  // 若浏览器不支持语音，提前明确提示
  if (!hasSpeechSupport()) {
    setVoiceNotice('当前浏览器暂不支持 speechSynthesis 中文语音合成，仅支持文字浏览。');
  }

  // 焦点动效（保留原有入口参数逻辑）
  const focusMode = ctx.route?.params?.focus || '';
  if (focusMode === 'list' || focusMode === 'player') {
    requestAnimationFrame(() => {
      if (focusMode === 'list') {
        const listAnchor = root.querySelector('.sec-title') || briefList;
        const firstCard = root.querySelector('.brief-list .brief-card') || briefList;
        listAnchor?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        if (firstCard) {
          firstCard.classList.add('guda-focus-pulse');
          window.setTimeout(() => firstCard.classList.remove('guda-focus-pulse'), 1600);
        }
      } else {
        const scroller = root.closest('.screen-root');
        if (scroller) scroller.scrollTop = 0;
        if (playerCard) {
          playerCard.classList.add('guda-focus-pulse');
          window.setTimeout(() => playerCard.classList.remove('guda-focus-pulse'), 1600);
        }
      }
    });
  }

  syncPlayUi();
  renderBriefList();
  loadTodayFeed(false);
}
