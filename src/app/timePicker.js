/**
 * 双列仿 iOS 时间滚轮底部面板
 * - 小时列：01 至 24（24 时代表 00 时，选中时解释并实时预览规范化 00:mm）
 * - 分钟列：00 至 59
 * - 支持触屏惯性滑动 + scroll-snap、鼠标滚轮逐格、点击选中、键盘导航、精确居中
 * - 快速滑动后立即点击确认会实时读取当前 scrollTop 对应格，确保所见即所存
 */
import './timePicker.css';
import {
  WHEEL_HOURS,
  WHEEL_MINUTES,
  normalizeWheelTime,
  toWheelSelection,
  getQuietHoursConflict
} from '../services/reminderTime.js';

function clampIndex(idx, maxIdx) {
  return Math.min(maxIdx, Math.max(0, idx));
}

function getItemHeight(colEl) {
  const firstItem = colEl?.querySelector('.guda-tp-item');
  if (firstItem) {
    const h = firstItem.offsetHeight;
    if (h > 10) return h;
  }
  const cssVal = parseFloat(getComputedStyle(colEl).getPropertyValue('--tp-item-h'));
  return Number.isFinite(cssVal) && cssVal > 10 ? cssVal : 44;
}

function getIndexFromScroll(colEl, maxIdx) {
  const itemH = getItemHeight(colEl);
  if (!itemH) return 0;
  return clampIndex(Math.round(colEl.scrollTop / itemH), maxIdx);
}

function paintWheelDepth(colEl, activeIdx) {
  const items = colEl.querySelectorAll('.guda-tp-item');
  items.forEach((btn, idx) => {
    const dist = Math.abs(idx - activeIdx);
    const isActive = dist === 0;
    btn.classList.toggle('is-active', isActive);
    btn.classList.toggle('is-near', dist === 1);
    btn.classList.toggle('is-far', dist >= 2);
    btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
  });
}

function scrollToIndex(colEl, idx, behavior = 'smooth') {
  const itemH = getItemHeight(colEl);
  const top = idx * itemH;
  if (typeof colEl.scrollTo === 'function') {
    colEl.scrollTo({ top, behavior });
  } else {
    colEl.scrollTop = top;
  }
}

/**
 * 打开双列仿 iOS 时间滚轮底部面板
 * @param {object} ctx - main.js 传入的页面上下文（需含 openSheet / closeSheet）
 * @param {{
 *   title?: string,
 *   initialTime?: string,
 *   quietHours?: string,
 *   onConfirm?: (payload: ReturnType<typeof normalizeWheelTime>) => void,
 *   onCancel?: () => void
 * }} options
 */
export function openTimePickerSheet(
  ctx,
  {
    title = '选择每日简报推送时间',
    initialTime = '08:00',
    quietHours = '',
    onConfirm,
    onCancel
  } = {}
) {
  const init = toWheelSelection(initialTime);
  let hourIdx = Math.max(0, WHEEL_HOURS.indexOf(init.wheelHour));
  let minuteIdx = Math.max(0, WHEEL_MINUTES.indexOf(init.minute));

  const renderColumnItems = (values, unit) =>
    values
      .map(
        (val, idx) => `
          <button
            type="button"
            class="guda-tp-item"
            role="option" tabindex="-1"
            aria-selected="false"
            data-wheel-idx="${idx}"
            data-wheel-val="${val}"
          >
            <span>${val}</span><span class="guda-tp-unit">${unit}</span>
          </button>`
      )
      .join('');

  ctx.openSheet({
    title,
    bodyHtml: `
      <div class="guda-tp-root" id="gudaTimePickerRoot">
        <div class="guda-tp-preview">
          <div class="guda-tp-preview-left">
            <span class="guda-tp-preview-label">提醒时间</span>
            <span class="guda-tp-preview-value" id="gudaTpPreviewVal">${init.normalized}</span>
          </div>
          <span class="guda-tp-preview-pill ${init.isMidnight24 ? 'is-midnight' : ''}" id="gudaTpPreviewPill">
            ${init.isMidnight24 ? '24时 → 00时' : '本地时间'}
          </span>
        </div>

        <div class="guda-tp-stage" aria-label="双列时间滚轮">
          <div class="guda-tp-highlight" aria-hidden="true"></div>
          <div class="guda-tp-fade guda-tp-fade--top" aria-hidden="true"></div>
          <div class="guda-tp-fade guda-tp-fade--bottom" aria-hidden="true"></div>

          <div
            class="guda-tp-col"
            id="gudaTpHourCol"
            tabindex="0"
            role="listbox"
            aria-label="选择小时（01至24时）"
          >
            <div class="guda-tp-list">
              ${renderColumnItems(WHEEL_HOURS, '时')}
            </div>
          </div>

          <div class="guda-tp-colon" aria-hidden="true">:</div>

          <div
            class="guda-tp-col"
            id="gudaTpMinuteCol"
            tabindex="0"
            role="listbox"
            aria-label="选择分钟（00至59分）"
          >
            <div class="guda-tp-list">
              ${renderColumnItems(WHEEL_MINUTES, '分')}
            </div>
          </div>
        </div>

        <div class="guda-tp-note" id="gudaTpNote"></div>

        <div class="guda-tp-actions">
          <button type="button" class="guda-tp-btn-cancel" id="gudaTpCancelBtn">取消</button>
          <button type="button" class="guda-tp-btn-confirm" id="gudaTpConfirmBtn">确认保存</button>
        </div>
      </div>`,
    onBind: (sheet) => {
      const hourCol = sheet.querySelector('#gudaTpHourCol');
      const minuteCol = sheet.querySelector('#gudaTpMinuteCol');
      const previewValEl = sheet.querySelector('#gudaTpPreviewVal');
      const previewPillEl = sheet.querySelector('#gudaTpPreviewPill');
      const noteEl = sheet.querySelector('#gudaTpNote');
      const cancelBtn = sheet.querySelector('#gudaTpCancelBtn');
      const confirmBtn = sheet.querySelector('#gudaTpConfirmBtn');
      if (!hourCol || !minuteCol) return;

      const timers = { hourSnap: 0, minuteSnap: 0 };
      let disposed = false;

      const syncPreview = () => {
        const current = normalizeWheelTime(WHEEL_HOURS[hourIdx], WHEEL_MINUTES[minuteIdx]);
        if (previewValEl) previewValEl.textContent = current.normalized;
        if (previewPillEl) {
          previewPillEl.textContent = current.isMidnight24 ? `24时 → ${current.normalized}` : '本地时间';
          previewPillEl.classList.toggle('is-midnight', current.isMidnight24);
        }
        if (noteEl) {
          const conflict = getQuietHoursConflict(current.normalized, quietHours);
          if (current.isMidnight24 && conflict.conflict) {
            noteEl.textContent = `${current.normalized} 在免打扰时段内，将于 ${conflict.quietEnd} 提醒。`;
            noteEl.className = 'guda-tp-note is-warn';
          } else if (current.isMidnight24) {
            noteEl.textContent = current.hint;
            noteEl.className = 'guda-tp-note is-midnight';
          } else if (conflict.conflict) {
            noteEl.textContent = conflict.message;
            noteEl.className = 'guda-tp-note is-warn';
          } else {
            noteEl.textContent = '上下滑动选择时间，也可以直接点选数字。';
            noteEl.className = 'guda-tp-note';
          }
        }
        return current;
      };

      const commitIndex = (kind, nextIdx, { scrollBehavior = null } = {}) => {
        const isHour = kind === 'hour';
        const col = isHour ? hourCol : minuteCol;
        const maxIdx = (isHour ? WHEEL_HOURS.length : WHEEL_MINUTES.length) - 1;
        const clamped = clampIndex(nextIdx, maxIdx);
        if (isHour) hourIdx = clamped;
        else minuteIdx = clamped;
        paintWheelDepth(col, clamped);
        if (scrollBehavior) {
          scrollToIndex(col, clamped, scrollBehavior);
        }
        syncPreview();
      };

      const bindColumn = (kind, col, values, otherCol) => {
        const maxIdx = values.length - 1;
        let rafId = 0;
        let wheelAccum = 0;
        let lastWheelAt = 0;

        const scheduleSnap = () => {
          const key = kind === 'hour' ? 'hourSnap' : 'minuteSnap';
          window.clearTimeout(timers[key]);
          timers[key] = window.setTimeout(() => {
            if (disposed || !col.isConnected) return;
            const settledIdx = getIndexFromScroll(col, maxIdx);
            commitIndex(kind, settledIdx, { scrollBehavior: 'auto' });
          }, 115);
        };

        col.addEventListener(
          'scroll',
          () => {
            if (!rafId) {
              rafId = window.requestAnimationFrame(() => {
                rafId = 0;
                if (disposed || !col.isConnected) return;
                const liveIdx = getIndexFromScroll(col, maxIdx);
                commitIndex(kind, liveIdx);
              });
            }
            scheduleSnap();
          },
          { passive: true }
        );

        col.addEventListener('scrollend', () => {
          if (disposed || !col.isConnected) return;
          const settledIdx = getIndexFromScroll(col, maxIdx);
          commitIndex(kind, settledIdx);
        });

        // 鼠标滚轮逐格切换（兼顾普通滚轮与触控板微滚动）
        col.addEventListener(
          'wheel',
          (e) => {
            e.preventDefault();
            const now = Date.now();
            if (now - lastWheelAt > 140) wheelAccum = 0;
            lastWheelAt = now;
            wheelAccum += e.deltaY;
            if (Math.abs(wheelAccum) < 18) return;
            const dir = wheelAccum > 0 ? 1 : -1;
            wheelAccum = 0;
            const cur = getIndexFromScroll(col, maxIdx);
            commitIndex(kind, cur + dir, { scrollBehavior: 'auto' });
          },
          { passive: false }
        );

        // 点击某行数字精确居中
        col.addEventListener('click', (e) => {
          const btn = e.target.closest('.guda-tp-item');
          if (!btn) return;
          const clickedIdx = Number.parseInt(btn.getAttribute('data-wheel-idx') || '', 10);
          if (!Number.isFinite(clickedIdx)) return;
          col.focus({ preventScroll: true });
          commitIndex(kind, clickedIdx, { scrollBehavior: 'auto' });
        });

        // 键盘支持：上下逐格、翻页 5 格、首尾、左右切列、Enter 确认、Esc 取消
        col.addEventListener('keydown', (e) => {
          const cur = getIndexFromScroll(col, maxIdx);
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            commitIndex(kind, cur + 1, { scrollBehavior: 'auto' });
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            commitIndex(kind, cur - 1, { scrollBehavior: 'auto' });
          } else if (e.key === 'PageDown') {
            e.preventDefault();
            commitIndex(kind, cur + 5, { scrollBehavior: 'auto' });
          } else if (e.key === 'PageUp') {
            e.preventDefault();
            commitIndex(kind, cur - 5, { scrollBehavior: 'auto' });
          } else if (e.key === 'Home') {
            e.preventDefault();
            commitIndex(kind, 0, { scrollBehavior: 'auto' });
          } else if (e.key === 'End') {
            e.preventDefault();
            commitIndex(kind, maxIdx, { scrollBehavior: 'auto' });
          } else if (e.key === 'ArrowRight' && kind === 'hour') {
            e.preventDefault();
            otherCol.focus({ preventScroll: true });
          } else if (e.key === 'ArrowLeft' && kind === 'minute') {
            e.preventDefault();
            otherCol.focus({ preventScroll: true });
          } else if (e.key === 'Enter') {
            e.preventDefault();
            handleConfirm();
          } else if (e.key === 'Escape') {
            e.preventDefault();
            handleCancel();
          }
        });
      };

      const cleanup = () => {
        disposed = true;
        window.clearTimeout(timers.hourSnap);
        window.clearTimeout(timers.minuteSnap);
        sheet.removeEventListener('keydown', onGlobalKeyDown);
      };

      const handleCancel = () => {
        cleanup();
        ctx.closeSheet();
        onCancel?.();
      };

      const handleConfirm = () => {
        // 关键：处理快速滑动后立即保存——同步直接读取当前 scrollTop 定格到最近格
        const liveHourIdx = getIndexFromScroll(hourCol, WHEEL_HOURS.length - 1);
        const liveMinuteIdx = getIndexFromScroll(minuteCol, WHEEL_MINUTES.length - 1);
        hourIdx = liveHourIdx;
        minuteIdx = liveMinuteIdx;
        scrollToIndex(hourCol, liveHourIdx, 'auto');
        scrollToIndex(minuteCol, liveMinuteIdx, 'auto');
        const result = normalizeWheelTime(WHEEL_HOURS[hourIdx], WHEEL_MINUTES[minuteIdx]);
        cleanup();
        ctx.closeSheet();
        onConfirm?.(result);
      };

      const onGlobalKeyDown = (e) => {
        if (!sheet.isConnected) {
          cleanup();
          return;
        }
        if (e.key === 'Escape') {
          e.preventDefault();
          handleCancel();
        }
      };

      sheet.addEventListener('keydown', onGlobalKeyDown);
      hourCol.focus({ preventScroll: true });
      bindColumn('hour', hourCol, WHEEL_HOURS, minuteCol);
      bindColumn('minute', minuteCol, WHEEL_MINUTES, hourCol);

      cancelBtn?.addEventListener('click', handleCancel);
      confirmBtn?.addEventListener('click', handleConfirm);

      // 初始精确定位回显（两帧确保布局高度已测量完毕）
      const alignInitial = () => {
        if (disposed || !hourCol.isConnected) return;
        scrollToIndex(hourCol, hourIdx, 'auto');
        scrollToIndex(minuteCol, minuteIdx, 'auto');
        paintWheelDepth(hourCol, hourIdx);
        paintWheelDepth(minuteCol, minuteIdx);
        syncPreview();
      };

      alignInitial();
      window.requestAnimationFrame(alignInitial);
    }
  });
}
