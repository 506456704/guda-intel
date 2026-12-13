/**
 * 定时提醒时间转换、免打扰时段解析与本地时钟调度纯逻辑模块
 * 零外部依赖，供时间滚轮面板、网页内提醒引擎与 node --test 单测共用。
 */

export const WHEEL_HOURS = Array.from({ length: 24 }, (_, idx) => String(idx + 1).padStart(2, '0'));
export const WHEEL_MINUTES = Array.from({ length: 60 }, (_, idx) => String(idx).padStart(2, '0'));

export const WEEKDAY_NAMES = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

function pad2(num) {
  return String(Math.max(0, Math.floor(num))).padStart(2, '0');
}

function clampInt(val, min, max, fallback) {
  const n = Number.parseInt(String(val ?? '').trim(), 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

/**
 * 将滚轮选择的时（01..24）与分（00..59）规范化为标准 24 小时制 HH:mm（00:00..23:59）。
 * 其中 24 时代表 00 时（次日零点）。
 */
export function normalizeWheelTime(hourInput, minuteInput) {
  const rawHour = Number.parseInt(String(hourInput ?? '').trim(), 10);
  const wheelHourNum = Number.isFinite(rawHour)
    ? rawHour === 0
      ? 24
      : Math.min(24, Math.max(1, rawHour))
    : 8;
  const minuteNum = clampInt(minuteInput, 0, 59, 0);

  const isMidnight24 = wheelHourNum === 24;
  const normalizedHourNum = isMidnight24 ? 0 : wheelHourNum;
  const wheelHour = pad2(wheelHourNum);
  const hour24 = pad2(normalizedHourNum);
  const minute = pad2(minuteNum);
  const normalized = `${hour24}:${minute}`;

  return {
    wheelHour,
    hour24,
    minute,
    normalized,
    isMidnight24,
    hint: isMidnight24
      ? `24 时表示 00 时，提醒时间为 ${normalized}。`
      : `每日本地时间 ${normalized} 触发网页内提醒`
  };
}

/**
 * 将已保存的 HH:mm 字符串解析为滚轮初始选中值（小时 01..24，分钟 00..59）。
 * 00:mm 会准确回显到滚轮的 24 时 + mm 分。
 */
export function toWheelSelection(hhmm = '08:00') {
  const match = String(hhmm ?? '').trim().match(/^(\d{1,2})\s*:\s*(\d{1,2})$/);
  if (!match) {
    return normalizeWheelTime(8, 0);
  }
  const h = Number.parseInt(match[1], 10);
  const m = Number.parseInt(match[2], 10);
  if (!Number.isFinite(h) || !Number.isFinite(m) || h < 0 || h > 24 || m < 0 || m > 59) {
    return normalizeWheelTime(8, 0);
  }
  const wheelHourNum = h === 0 || h === 24 ? 24 : h;
  return normalizeWheelTime(wheelHourNum, m);
}

/**
 * 规范化任意 HH:mm 字符串（如 "24:05" -> "00:05"，"8:5" -> "08:05"）。
 */
export function normalizeStoredTime(hhmm = '08:00') {
  return toWheelSelection(hhmm).normalized;
}

/**
 * 解析 HH:mm 为一天中的分钟数（0..1439）。
 */
export function parseHHMMToMinutes(hhmm) {
  const match = String(hhmm ?? '').trim().match(/^(\d{1,2})\s*:\s*(\d{1,2})$/);
  if (!match) return null;
  let h = Number.parseInt(match[1], 10);
  const m = Number.parseInt(match[2], 10);
  if (!Number.isFinite(h) || !Number.isFinite(m) || h < 0 || h > 24 || m < 0 || m > 59) {
    return null;
  }
  if (h === 24) h = 0;
  return h * 60 + m;
}

export function formatMinutesToHHMM(totalMinutes) {
  const safe = ((Math.floor(totalMinutes) % 1440) + 1440) % 1440;
  return `${pad2(Math.floor(safe / 60))}:${pad2(safe % 60)}`;
}

export function formatLocalDateKey(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function formatLocalTimeHHMM(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

export function getLocalMinuteOfDay(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  return d.getHours() * 60 + d.getMinutes();
}

/**
 * 解析免打扰时段，如 "22:30 - 07:30"、"00:00 - 07:30"；"全天提醒" 或空串返回 null。
 */
export function parseQuietHours(quietHoursStr) {
  const raw = String(quietHoursStr ?? '').trim();
  if (!raw || raw === '全天提醒' || raw === '关闭') return null;
  const match = raw.match(/^(\d{1,2}:\d{2})\s*[-–—~至]\s*(\d{1,2}:\d{2})$/);
  if (!match) return null;
  const startMin = parseHHMMToMinutes(match[1]);
  const endMin = parseHHMMToMinutes(match[2]);
  if (startMin === null || endMin === null || startMin === endMin) return null;
  return {
    startMin,
    endMin,
    startLabel: formatMinutesToHHMM(startMin),
    endLabel: formatMinutesToHHMM(endMin),
    crossesMidnight: startMin > endMin
  };
}

/**
 * 判断某个分钟时刻（0..1439）是否落在免打扰时段内（左闭右开 [start, end)）。
 */
export function isMinuteInQuietHours(minuteOfDay, quietHoursStr) {
  const range = parseQuietHours(quietHoursStr);
  if (!range) return false;
  const m = ((Math.floor(minuteOfDay) % 1440) + 1440) % 1440;
  if (range.crossesMidnight) {
    return m >= range.startMin || m < range.endMin;
  }
  return m >= range.startMin && m < range.endMin;
}

/**
 * 检测提醒时间与免打扰时段是否冲突，并给出明确解释与预计补发时间。
 */
export function getQuietHoursConflict(timeHHMM, quietHoursStr) {
  const range = parseQuietHours(quietHoursStr);
  if (!range) {
    return { conflict: false, quietEnd: '', message: '' };
  }
  const targetMin = parseHHMMToMinutes(timeHHMM);
  if (targetMin === null) {
    return { conflict: false, quietEnd: range.endLabel, message: '' };
  }
  const conflict = isMinuteInQuietHours(targetMin, quietHoursStr);
  return {
    conflict,
    quietStart: range.startLabel,
    quietEnd: range.endLabel,
    message: conflict
      ? `${formatMinutesToHHMM(targetMin)} 在免打扰时段内，将于 ${range.endLabel} 提醒。`
      : ''
  };
}

/**
 * 判断指定本地日期是否命中频率设置（每天 / 仅工作日 / 自定义星期）。
 */
export function isDayScheduled(date, frequency = '每天', customDays = []) {
  const d = date instanceof Date ? date : new Date(date);
  const dow = d.getDay(); // 0=周日 .. 6=周六
  if (frequency === '仅工作日') {
    return dow >= 1 && dow <= 5;
  }
  if (frequency === '自定义') {
    const list = Array.isArray(customDays) ? customDays : [];
    return list.includes(WEEKDAY_NAMES[dow]);
  }
  return true;
}

/**
 * 当用户修改提醒时间/频率/开启开关时，计算是否需要抑制「当天已过时刻」的立即误触发。
 * - 若新设定时刻 <= 当前本地分钟，返回 todayKey（避免改完立刻误发）
 * - 若新设定时刻 > 当前本地分钟，返回 ''（今天到点时正常触发）
 */
export function computeSuppressDateOnConfigChange(nextReminders, now = new Date()) {
  if (!nextReminders?.enabled) return '';
  const targetMin = parseHHMMToMinutes(nextReminders.time);
  if (targetMin === null) return '';
  const nowMin = getLocalMinuteOfDay(now);
  if (nowMin >= targetMin) {
    return formatLocalDateKey(now);
  }
  return '';
}

/**
 * 核心本地时钟调度判定器（纯函数）。
 * 返回动作：
 * - { action: 'idle', reason }
 * - { action: 'defer-quiet', dateKey, scheduledTime, quietEnd, reason }
 * - { action: 'deliver-deferred', dateKey, scheduledTime, reason }
 * - { action: 'trigger', dateKey, scheduledTime, reason }
 */
export function evaluateReminderSchedule(reminders = {}, now = new Date()) {
  const d = now instanceof Date ? now : new Date(now);
  const todayKey = formatLocalDateKey(d);
  const nowMin = getLocalMinuteOfDay(d);

  if (!reminders || !reminders.enabled) {
    return { action: 'idle', reason: 'disabled', dateKey: todayKey };
  }

  const normalizedTime = normalizeStoredTime(reminders.time || '08:00');
  const targetMin = parseHHMMToMinutes(normalizedTime);
  if (targetMin === null) {
    return { action: 'idle', reason: 'invalid-time', dateKey: todayKey };
  }

  // 1. 每日去重：当天已正式触发过，不再重复提醒
  if (reminders.lastTriggeredDate === todayKey) {
    return { action: 'idle', reason: 'already-triggered-today', dateKey: todayKey };
  }

  const inQuietNow = isMinuteInQuietHours(nowMin, reminders.quietHours);
  const pending = reminders.pendingQuietDelivery;

  // 夜间延迟的提醒属于原计划日，次日补发不能占用新一天的名额。
  const yesterday = formatLocalDateKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1));
  const overnight = pending?.dateKey === yesterday && nowMin < targetMin;
  if (pending && (pending.dateKey === todayKey || overnight)) {
    if (inQuietNow) {
      return { action: 'idle', reason: 'waiting-quiet-end', dateKey: todayKey };
    }
    return {
      action: 'deliver-deferred',
      dateKey: pending.dateKey,
      scheduledTime: pending.scheduledTime || normalizedTime,
      reason: 'quiet-ended'
    };
  }

  // 3. 星期频率校验
  if (!isDayScheduled(d, reminders.frequency, reminders.customDays)) {
    return { action: 'idle', reason: 'day-not-scheduled', dateKey: todayKey };
  }

  // 4. 尚未到达今日设定时刻
  if (nowMin < targetMin) {
    return { action: 'idle', reason: 'before-target', dateKey: todayKey };
  }

  // 5. 避免修改时间或重新开启后针对「当天已过时刻」立即误触发
  if (reminders.suppressDateKey === todayKey) {
    return { action: 'idle', reason: 'suppressed-after-edit', dateKey: todayKey };
  }

  // 6. 已到点但当前处于免打扰时段：记录延后补发任务，不打扰用户
  if (inQuietNow) {
    const q = parseQuietHours(reminders.quietHours);
    return {
      action: 'defer-quiet',
      dateKey: todayKey,
      scheduledTime: normalizedTime,
      quietEnd: q ? q.endLabel : '',
      reason: 'in-quiet-hours'
    };
  }

  // 7. 正常触发（包括休眠/切回标签页后的激活恢复补发）
  return {
    action: 'trigger',
    dateKey: todayKey,
    scheduledTime: normalizedTime,
    reason: nowMin === targetMin ? 'on-time' : 'catch-up-active'
  };
}

/**
 * 计算下一次预计提醒的可读说明，用于提醒设置页实时状态展示。
 */
export function describeNextReminder(reminders = {}, now = new Date()) {
  if (!reminders?.enabled) {
    return '每日定时提醒已暂停';
  }
  const d = now instanceof Date ? now : new Date(now);
  const todayKey = formatLocalDateKey(d);
  const normalizedTime = normalizeStoredTime(reminders.time || '08:00');
  const targetMin = parseHHMMToMinutes(normalizedTime) ?? 480;
  const nowMin = getLocalMinuteOfDay(d);

  if (reminders.pendingQuietDelivery && reminders.lastTriggeredDate !== todayKey) {
    const q = parseQuietHours(reminders.quietHours);
    return q
      ? `${normalizedTime} 的提醒将在 ${q.endLabel} 补发`
      : `待补发 ${normalizedTime} 的提醒`;
  }

  for (let offset = 0; offset <= 7; offset += 1) {
    const candidate = new Date(d.getFullYear(), d.getMonth(), d.getDate() + offset, 0, 0, 0, 0);
    if (!isDayScheduled(candidate, reminders.frequency, reminders.customDays)) continue;
    const candKey = formatLocalDateKey(candidate);
    if (offset === 0) {
      if (reminders.lastTriggeredDate === todayKey || reminders.suppressDateKey === todayKey) {
        continue;
      }
      if (nowMin >= targetMin) {
        const conflict = getQuietHoursConflict(normalizedTime, reminders.quietHours);
        if (conflict.conflict) {
          return `今日 ${normalizedTime} 在免打扰内，将在 ${conflict.quietEnd} 后补发`;
        }
        return `今日 ${normalizedTime} 待触发（网页保持打开即提醒）`;
      }
      return `今日 ${normalizedTime}（本地时钟）`;
    }
    const dayLabel = offset === 1 ? '明日' : WEEKDAY_NAMES[candidate.getDay()];
    return `${dayLabel} ${normalizedTime}（${candKey.slice(5)}）`;
  }

  return `按 ${normalizedTime} 计划运行（未勾选提醒星期）`;
}
