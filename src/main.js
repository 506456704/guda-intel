/**
 * 咕哒情报 v2 · 应用总入口
 *
 * 职责：
 * 1. Capacitor 原生适配（状态栏浅色沉浸 + 安卓物理返回键）
 * 2. Hash 路由 + 历史导航栈（默认直达 home 首页）
 * 3. 1:1 复刻 home.html 原版 4 格吸底导航（首页 / 搜索 / 收藏 / 我的）
 * 4. 动态注入当前页提取样式与 DOM，并挂载全页真实交互
 */
import { Capacitor } from '@capacitor/core';
import { PAGE_TEMPLATES } from './pages/templates.js';
import { CUSTOM_PAGE_TEMPLATES } from './pages/customPages.js';
import { bindPageInteractions, resolveEffectivePageId } from './app/interactions.js';
import { getUnreadNotificationCount } from './data/gudaStore.js';
import { reminderService } from './services/reminderService.js';

const ALL_PAGE_TEMPLATES = { ...PAGE_TEMPLATES, ...CUSTOM_PAGE_TEMPLATES };
const VALID_ROUTES = new Set(Object.keys(ALL_PAGE_TEMPLATES));
const DEFAULT_ROUTE = 'home';
const ENTRY_DONE_KEY = 'guda_demo_entry_done';
const MAX_STACK = 40;

const screenRoot = document.getElementById('screen-root');
const bottomNav = document.getElementById('bottom-nav');
const overlayRoot = document.getElementById('overlay-root');
const toastRoot = document.getElementById('toast-root');
const metaThemeColor = document.querySelector('meta[name="theme-color"]');

const dynamicStyleEl = document.createElement('style');
dynamicStyleEl.id = 'guda-page-style';
document.head.appendChild(dynamicStyleEl);

const runtime = {
  route: { name: DEFAULT_ROUTE, params: {} },
  stack: [],
  historyDepth: 0,
  lastBackAt: 0
};

/* ------------------------------------------------------------------ */
/* 1:1 原版底部 4 Tab SVG（取自 .true-src/home/search/collections/profile） */
/* ------------------------------------------------------------------ */

const NAV_DEFS = [
  {
    key: 'home',
    label: '首页',
    activeSvg: `
      <svg width="24" height="24" viewBox="0 0 28 28" fill="none">
        <defs>
          <linearGradient id="gudaNavPopGreen" x1="15%" y1="5%" x2="85%" y2="95%">
            <stop offset="0%" stop-color="#4EF292"/>
            <stop offset="55%" stop-color="#22DA70"/>
            <stop offset="100%" stop-color="#13C05D"/>
          </linearGradient>
        </defs>
        <path d="M5.6 11.7L12.75 6.2C13.49 5.63 14.51 5.63 15.25 6.2L22.4 11.7C23.03 12.18 23.4 12.93 23.4 13.73V20.4C23.4 21.73 22.33 22.8 21 22.8H7C5.67 22.8 4.6 21.73 4.6 20.4V13.73C4.6 12.93 4.97 12.18 5.6 11.7Z" fill="url(#gudaNavPopGreen)" stroke="#121714" stroke-width="2.35" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M9.7 16.5L12.3 14.2L15.1 16.7L18.3 14.1" stroke="#121714" stroke-width="2.35" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>`,
    idleSvg: `
      <svg width="24" height="24" viewBox="0 0 28 28" fill="none">
        <path d="M5.6 11.7L12.75 6.2C13.49 5.63 14.51 5.63 15.25 6.2L22.4 11.7C23.03 12.18 23.4 12.93 23.4 13.73V20.4C23.4 21.73 22.33 22.8 21 22.8H7C5.67 22.8 4.6 21.73 4.6 20.4V13.73C4.6 12.93 4.97 12.18 5.6 11.7Z" fill="none" stroke="#808A94" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M9.7 16.5L12.3 14.2L15.1 16.7L18.3 14.1" stroke="#808A94" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>`
  },
  {
    key: 'search',
    label: '搜索',
    activeSvg: `
      <svg width="24" height="24" viewBox="0 0 28 28" fill="none">
        <defs>
          <linearGradient id="gudaNavPopGreen" x1="15%" y1="5%" x2="85%" y2="95%">
            <stop offset="0%" stop-color="#4EF292"/>
            <stop offset="55%" stop-color="#22DA70"/>
            <stop offset="100%" stop-color="#13C05D"/>
          </linearGradient>
        </defs>
        <circle cx="12.7" cy="12.7" r="7.5" fill="url(#gudaNavPopGreen)" stroke="#121714" stroke-width="2.35"/>
        <path d="M9.6 11.4C10.05 9.95 11.2 9.05 12.6 8.95" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round" stroke-opacity="0.88"/>
        <path d="M18.3 18.3L22.8 22.8" stroke="#121714" stroke-width="2.6" stroke-linecap="round"/>
      </svg>`,
    idleSvg: `
      <svg width="24" height="24" viewBox="0 0 28 28" fill="none">
        <circle cx="12.7" cy="12.7" r="7.5" fill="none" stroke="#808A94" stroke-width="2.2"/>
        <path d="M10.1 11.5C10.45 10.35 11.35 9.65 12.45 9.55" stroke="#808A94" stroke-width="1.65" stroke-linecap="round" stroke-opacity="0.72"/>
        <path d="M18.3 18.3L22.8 22.8" stroke="#808A94" stroke-width="2.6" stroke-linecap="round"/>
      </svg>`
  },
  {
    key: 'collections',
    label: '收藏',
    activeSvg: `
      <svg width="24" height="24" viewBox="0 0 28 28" fill="none">
        <defs>
          <linearGradient id="gudaNavPopGreen" x1="15%" y1="5%" x2="85%" y2="95%">
            <stop offset="0%" stop-color="#4EF292"/>
            <stop offset="55%" stop-color="#22DA70"/>
            <stop offset="100%" stop-color="#13C05D"/>
          </linearGradient>
        </defs>
        <path d="M6.8 7.5C6.8 6.12 7.92 5 9.3 5H18.7C20.08 5 21.2 6.12 21.2 7.5V21.75C21.2 22.58 20.28 23.08 19.6 22.6L14.58 19.05C14.23 18.8 13.77 18.8 13.42 19.05L8.4 22.6C7.72 23.08 6.8 22.58 6.8 21.75V7.5Z" fill="url(#gudaNavPopGreen)" stroke="#121714" stroke-width="2.35" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M14 9.1L15.1 11.3L17.5 11.65L15.75 13.35L16.16 15.75L14 14.62L11.84 15.75L12.25 13.35L10.5 11.65L12.9 11.3L14 9.1Z" fill="#FFFFFF" fill-opacity="0.95" stroke="#121714" stroke-width="1.5" stroke-linejoin="round"/>
      </svg>`,
    idleSvg: `
      <svg width="24" height="24" viewBox="0 0 28 28" fill="none">
        <path d="M6.8 7.5C6.8 6.12 7.92 5 9.3 5H18.7C20.08 5 21.2 6.12 21.2 7.5V21.75C21.2 22.58 20.28 23.08 19.6 22.6L14.58 19.05C14.23 18.8 13.77 18.8 13.42 19.05L8.4 22.6C7.72 23.08 6.8 22.58 6.8 21.75V7.5Z" fill="none" stroke="#808A94" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M14 9.1L15.1 11.3L17.5 11.65L15.75 13.35L16.16 15.75L14 14.62L11.84 15.75L12.25 13.35L10.5 11.65L12.9 11.3L14 9.1Z" fill="none" stroke="#808A94" stroke-width="1.75" stroke-linejoin="round"/>
      </svg>`
  },
  {
    key: 'profile',
    label: '我的',
    activeSvg: `
      <svg width="24" height="24" viewBox="0 0 28 28" fill="none">
        <defs>
          <linearGradient id="gudaNavPopGreen" x1="15%" y1="5%" x2="85%" y2="95%">
            <stop offset="0%" stop-color="#4EF292"/>
            <stop offset="55%" stop-color="#22DA70"/>
            <stop offset="100%" stop-color="#13C05D"/>
          </linearGradient>
        </defs>
        <circle cx="14" cy="14" r="8.8" fill="url(#gudaNavPopGreen)" stroke="#121714" stroke-width="2.35"/>
        <circle cx="11.1" cy="12.2" r="1.25" fill="#121714"/>
        <circle cx="16.9" cy="12.2" r="1.25" fill="#121714"/>
        <path d="M10.8 16.3C11.6 17.65 12.7 18.25 14 18.25C15.3 18.25 16.4 17.65 17.2 16.3" stroke="#121714" stroke-width="2.2" stroke-linecap="round"/>
      </svg>`,
    idleSvg: `
      <svg width="24" height="24" viewBox="0 0 28 28" fill="none">
        <circle cx="14" cy="14" r="8.8" fill="none" stroke="#808A94" stroke-width="2.2"/>
        <circle cx="11.1" cy="12.2" r="1.25" fill="#808A94"/>
        <circle cx="16.9" cy="12.2" r="1.25" fill="#808A94"/>
        <path d="M10.8 16.3C11.6 17.65 12.7 18.25 14 18.25C15.3 18.25 16.4 17.65 17.2 16.3" stroke="#808A94" stroke-width="2.2" stroke-linecap="round"/>
      </svg>`
  }
];

/* ------------------------------------------------------------------ */
/* Toast & 模态抽屉                                                    */
/* ------------------------------------------------------------------ */

let lastToastAt = 0;

function showToast(msg) {
  if (!toastRoot || !msg) return;
  lastToastAt = Date.now();
  const node = document.createElement('div');
  node.className = 'guda-toast';
  node.textContent = msg;
  toastRoot.replaceChildren(node);
  window.setTimeout(() => {
    if (node.parentNode === toastRoot) node.remove();
  }, 2200);
}

function closeSheet() {
  if (!overlayRoot) return;
  overlayRoot.classList.remove('is-open');
  overlayRoot.innerHTML = '';
}

function hasOpenOverlay() {
  return Boolean(overlayRoot && overlayRoot.classList.contains('is-open'));
}

function openSheet({ title = '', headerActionHtml = '', bodyHtml = '', onBind }) {
  if (!overlayRoot) return;
  overlayRoot.classList.add('is-open');
  overlayRoot.innerHTML = `
    <div class="guda-backdrop" id="gudaBackdrop">
      <div class="guda-sheet" role="dialog" aria-modal="true">
        <div class="guda-sheet__head">
          <h3 class="guda-sheet__title">${title}</h3>
          <div class="guda-sheet__actions">
            ${headerActionHtml}
            <button type="button" class="guda-close-btn" id="gudaSheetClose" aria-label="关闭">×</button>
          </div>
        </div>
        ${bodyHtml}
      </div>
    </div>`;

  overlayRoot.querySelector('#gudaSheetClose')?.addEventListener('click', closeSheet);
  overlayRoot.querySelector('#gudaBackdrop')?.addEventListener('click', (e) => {
    if (e.target.id === 'gudaBackdrop') closeSheet();
  });
  onBind?.(overlayRoot.querySelector('.guda-sheet'));
}

async function shareContent({ title = '咕哒情报', text = '' }) {
  const payload = { title, text: `${title}${text ? ` — ${text}` : ''}`, url: window.location.href };
  try {
    if (Capacitor.isNativePlatform()) {
      const { Share } = await import('@capacitor/share');
      await Share.share(payload);
      return;
    }
    if (navigator.share) {
      await navigator.share(payload);
      return;
    }
  } catch {
    /* 取消或不可用时降级剪贴板 */
  }
  try {
    await navigator.clipboard.writeText(`${payload.title}\n${payload.url}`);
    showToast('已复制情报链接到剪贴板');
  } catch {
    showToast('已准备好分享内容');
  }
}

/* ------------------------------------------------------------------ */
/* 路由解析与导航                                                      */
/* ------------------------------------------------------------------ */

function parseHash() {
  const raw = String(window.location.hash || '').replace(/^#\/?/, '');
  if (!raw) return { name: DEFAULT_ROUTE, params: {} };
  const [namePart, queryPart = ''] = raw.split('?');
  const name = VALID_ROUTES.has(namePart) ? namePart : DEFAULT_ROUTE;
  const params = {};
  try {
    new URLSearchParams(queryPart).forEach((v, k) => {
      if (v !== '') params[k] = v;
    });
  } catch {
    /* 忽略异常查询串 */
  }
  return { name, params };
}

function toHash(route) {
  const qs = new URLSearchParams();
  Object.entries(route.params || {}).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
  });
  const s = qs.toString();
  return `#/${route.name}${s ? `?${s}` : ''}`;
}

function renderBottomNav(activeTabKey) {
  if (!bottomNav) return;
  if (!activeTabKey) {
    bottomNav.classList.add('is-hidden');
    bottomNav.innerHTML = '';
    return;
  }
  bottomNav.classList.remove('is-hidden');
  bottomNav.innerHTML = NAV_DEFS.map((item) => {
    const isActive = item.key === activeTabKey;
    return `
      <button type="button" class="tab-item ${isActive ? 'active' : ''}" data-nav-tab="${item.key}" aria-current="${isActive ? 'page' : 'false'}">
        ${isActive ? item.activeSvg : item.idleSvg}
        <span>${item.label}</span>
      </button>`;
  }).join('');

  bottomNav.querySelectorAll('[data-nav-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-nav-tab');
      navigate(target, {}, { resetStack: true });
    });
  });
}

function renderCurrentRoute() {
  closeSheet();
  if (toastRoot && Date.now() - lastToastAt > 120) {
    toastRoot.innerHTML = '';
  }
  const effectiveId = resolveEffectivePageId(runtime.route);
  const tpl = ALL_PAGE_TEMPLATES[effectiveId] || ALL_PAGE_TEMPLATES[DEFAULT_ROUTE];

  dynamicStyleEl.textContent = tpl.css;
  if (metaThemeColor && tpl.themeBg) {
    metaThemeColor.setAttribute('content', tpl.themeBg);
  }

  const canvas = document.createElement('div');
  canvas.className = 'page-canvas';
  canvas.setAttribute('data-page', effectiveId);
  canvas.innerHTML = tpl.bodyHtml;

  screenRoot.replaceChildren(canvas);
  screenRoot.scrollTop = 0;

  renderBottomNav(tpl.isMainTab ? tpl.tabKey : null);

  bindPageInteractions(effectiveId, canvas, {
    route: runtime.route,
    navigate,
    goBack,
    rerender: renderCurrentRoute,
    toast: showToast,
    openSheet,
    closeSheet,
    share: shareContent
  });
}

function cloneRoute(route) {
  return {
    name: route?.name && VALID_ROUTES.has(route.name) ? route.name : DEFAULT_ROUTE,
    params: { ...(route?.params || {}) }
  };
}

function isSameRoute(a, b) {
  if (!a || !b || a.name !== b.name) return false;
  const entriesA = Object.entries(a.params || {}).filter(([, v]) => v !== undefined && v !== null && v !== '');
  const entriesB = Object.entries(b.params || {}).filter(([, v]) => v !== undefined && v !== null && v !== '');
  if (entriesA.length !== entriesB.length) return false;
  const mapB = new Map(entriesB.map(([k, v]) => [k, String(v)]));
  return entriesA.every(([k, v]) => mapB.get(k) === String(v));
}

function buildHistoryState(route, stack, depth) {
  return {
    __guda: true,
    route: cloneRoute(route),
    stack: stack.map(cloneRoute),
    depth: Math.max(0, Math.min(depth, stack.length))
  };
}

function replaceHistoryEntry(route, stack, depth) {
  const hash = toHash(route);
  const state = buildHistoryState(route, stack, depth);
  try {
    window.history.replaceState(state, '', hash);
  } catch {
    if (window.location.hash !== hash) {
      window.location.hash = hash;
    }
  }
}

function pushHistoryEntry(route, stack, depth) {
  const hash = toHash(route);
  const state = buildHistoryState(route, stack, depth);
  try {
    if (window.location.hash !== hash) {
      window.history.pushState(state, '', hash);
    } else {
      window.history.replaceState(state, '', hash);
    }
  } catch {
    if (window.location.hash !== hash) {
      window.location.hash = hash;
    }
  }
}

function syncFromLocation(historyState) {
  const parsed = parseHash();
  const state =
    historyState && historyState.__guda
      ? historyState
      : window.history.state?.__guda
        ? window.history.state
        : null;

  if (state && isSameRoute(state.route, parsed)) {
    const nextStack = Array.isArray(state.stack) ? state.stack.map(cloneRoute).slice(-MAX_STACK) : [];
    const nextDepth = Number.isInteger(state.depth)
      ? Math.max(0, Math.min(state.depth, nextStack.length))
      : nextStack.length;
    const unchanged =
      isSameRoute(runtime.route, parsed) &&
      runtime.stack.length === nextStack.length &&
      runtime.historyDepth === nextDepth;
    runtime.route = parsed;
    runtime.stack = nextStack;
    runtime.historyDepth = nextDepth;
    if (!unchanged) {
      renderCurrentRoute();
    }
    return;
  }

  if (isSameRoute(runtime.route, parsed)) {
    return;
  }

  let matchIdx = -1;
  for (let i = runtime.stack.length - 1; i >= 0; i -= 1) {
    if (isSameRoute(runtime.stack[i], parsed)) {
      matchIdx = i;
      break;
    }
  }
  if (matchIdx < 0) {
    for (let i = runtime.stack.length - 1; i >= 0; i -= 1) {
      if (runtime.stack[i].name === parsed.name) {
        matchIdx = i;
        break;
      }
    }
  }

  if (matchIdx >= 0) {
    runtime.stack = runtime.stack.slice(0, matchIdx);
    runtime.historyDepth = Math.min(runtime.historyDepth, runtime.stack.length);
  } else if (parsed.name === DEFAULT_ROUTE) {
    runtime.stack = [];
    runtime.historyDepth = 0;
  } else if (runtime.route && runtime.route.name !== parsed.name) {
    runtime.stack.push(cloneRoute(runtime.route));
    if (runtime.stack.length > MAX_STACK) runtime.stack.shift();
    runtime.historyDepth = Math.min(runtime.historyDepth + 1, runtime.stack.length);
  }

  runtime.route = parsed;
  replaceHistoryEntry(runtime.route, runtime.stack, runtime.historyDepth);
  renderCurrentRoute();
}

export function navigate(name, params = {}, options = {}) {
  const nextName = VALID_ROUTES.has(name) ? name : DEFAULT_ROUTE;
  const nextRoute = { name: nextName, params: { ...params } };
  const prev = runtime.route;

  let shouldPush = false;
  if (options.resetStack) {
    runtime.stack = [];
    runtime.historyDepth = 0;
  } else if (!options.replace && prev && prev.name !== nextName) {
    runtime.stack.push(cloneRoute(prev));
    if (runtime.stack.length > MAX_STACK) runtime.stack.shift();
    runtime.historyDepth = Math.min(runtime.historyDepth + 1, runtime.stack.length);
    shouldPush = true;
  }

  runtime.route = nextRoute;
  if (shouldPush) {
    pushHistoryEntry(nextRoute, runtime.stack, runtime.historyDepth);
  } else {
    replaceHistoryEntry(nextRoute, runtime.stack, runtime.historyDepth);
  }

  renderCurrentRoute();
}

export function goBack() {
  if (hasOpenOverlay()) {
    closeSheet();
    return true;
  }
  if (runtime.stack.length > 0) {
    if (runtime.historyDepth > 0) {
      window.history.back();
      return true;
    }
    const prev = runtime.stack.pop();
    runtime.route = prev;
    replaceHistoryEntry(prev, runtime.stack, 0);
    renderCurrentRoute();
    return true;
  }
  if (runtime.route.name !== DEFAULT_ROUTE) {
    navigate(DEFAULT_ROUTE, {}, { replace: true, resetStack: true });
    return true;
  }
  return false;
}

/* ------------------------------------------------------------------ */
/* Capacitor 原生环境与启动初始化                                      */
/* ------------------------------------------------------------------ */

async function initNativeShell() {
  if (!Capacitor.isNativePlatform()) return;
  document.body.classList.add('is-native');
  try {
    const { StatusBar, Style } = await import('@capacitor/status-bar');
    await StatusBar.setOverlaysWebView({ overlay: true });
    await StatusBar.setStyle({ style: Style.Light });
  } catch {
    /* 浏览器或低版本系统忽略 */
  }
  try {
    const { App } = await import('@capacitor/app');
    App.addListener('backButton', () => {
      if (hasOpenOverlay()) {
        closeSheet();
        return;
      }
      if (runtime.route.name !== DEFAULT_ROUTE && goBack()) {
        return;
      }
      const now = Date.now();
      if (now - runtime.lastBackAt < 2000) {
        App.exitApp();
      } else {
        runtime.lastBackAt = now;
        showToast('再按一次退出咕哒情报');
      }
    });
  } catch {
    /* 非原生环境忽略 */
  }
}

function bootstrap() {
  const rawHash = String(window.location.hash || '').replace(/^#\/?/, '').trim();
  let parsed = parseHash();
  const needsEntryFlow = !sessionStorage.getItem(ENTRY_DONE_KEY);
  if (needsEntryFlow && (!rawHash || parsed.name === DEFAULT_ROUTE)) {
    parsed = { name: 'splash', params: {} };
  }
  runtime.route = parsed;
  const existingState = window.history.state?.__guda ? window.history.state : null;
  if (parsed.name !== DEFAULT_ROUTE && existingState && isSameRoute(existingState.route, parsed)) {
    runtime.stack = Array.isArray(existingState.stack) ? existingState.stack.map(cloneRoute).slice(-MAX_STACK) : [];
    runtime.historyDepth = Number.isInteger(existingState.depth)
      ? Math.max(0, Math.min(existingState.depth, runtime.stack.length))
      : 0;
  } else {
    runtime.stack = [];
    runtime.historyDepth = 0;
  }
  replaceHistoryEntry(runtime.route, runtime.stack, runtime.historyDepth);

  window.addEventListener('popstate', (event) => {
    syncFromLocation(event.state);
  });
  window.addEventListener('hashchange', () => {
    syncFromLocation(window.history.state);
  });

  initNativeShell();
  renderCurrentRoute();

  reminderService.start({
    onScheduleChange: () => document.getElementById('remRuntimeBanner')?.dispatchEvent(new Event('reminder-update')),
    onNotify: (item) => {
      document.getElementById('remRuntimeBanner')?.dispatchEvent(new Event('reminder-update'));
      const bellDot = document.querySelector('.v3-bell-dot');
      if (bellDot) {
        bellDot.style.display = getUnreadNotificationCount() > 0 ? 'block' : 'none';
      }
      if (item?.title && document.visibilityState === 'visible') {
        showToast(item.title);
      }
    },
    onNavigate: (routeName, params = {}) => {
      navigate(routeName, params);
    }
  });
}

bootstrap();
