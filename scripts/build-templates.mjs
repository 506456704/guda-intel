/**
 * 从 .true-src/*.html 无损提取原版页面样式与正文 DOM，
 * 精准去壳（外框尺寸/投影/圆角、假 9:41 状态栏、假 Home 指示条、静态底部 TabBar、内联 script），
 * 并把原 CSS 安全作用域化到 .page-canvas[data-page="<id>"]，输出到 src/pages/templates.js。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SRC_DIR = path.join(ROOT, '.true-src');
const OUT_FILE = path.join(ROOT, 'src', 'pages', 'templates.js');

const PAGE_DEFS = [
  { file: 'home.html', id: 'home', title: '首页', isMainTab: true, tabKey: 'home', themeBg: '#d5f6e4' },
  { file: 'search-discover.html', id: 'search', title: '搜索发现', isMainTab: true, tabKey: 'search', themeBg: '#dcf8ea' },
  { file: 'collections.html', id: 'collections', title: '我的收藏', isMainTab: true, tabKey: 'collections', themeBg: '#dcf8ea' },
  { file: 'profile.html', id: 'profile', title: '我的', isMainTab: true, tabKey: 'profile', themeBg: '#cff5df' },

  { file: 'search-input.html', id: 'search-input', title: '搜索', isMainTab: false, tabKey: null, themeBg: '#e4fbf0' },
  { file: 'search-results.html', id: 'search-results', title: '搜索结果', isMainTab: true, tabKey: 'search', themeBg: '#ffffff' },

  { file: 'sub-01-report-detail.html', id: 'report-detail', title: '研报详情', isMainTab: false, tabKey: null, themeBg: '#d7f7e6' },
  { file: 'sub-02-morning-brief.html', id: 'morning-brief', title: '早八速递', isMainTab: false, tabKey: null, themeBg: '#d7f7e6' },
  { file: 'sub-03-search-filter.html', id: 'search-filter', title: '高级筛选', isMainTab: false, tabKey: null, themeBg: '#d7f7e6' },
  { file: 'sub-04-folder-detail.html', id: 'folder-detail', title: '深度专题', isMainTab: false, tabKey: null, themeBg: '#d7f7e6' },
  { file: 'sub-05-vip-pro.html', id: 'vip-pro', title: '咕哒 Pro 会员', isMainTab: false, tabKey: null, themeBg: '#ffd8ba' },
  { file: 'sub-06-vane-verify.html', id: 'vane-verify', title: '风向标核验', isMainTab: false, tabKey: null, themeBg: '#d7f7e6' },
  { file: 'sub-07-source-manage.html', id: 'source-manage', title: '订阅信源管理', isMainTab: false, tabKey: null, themeBg: '#d7f7e6' },
  { file: 'sub-08-reminder-settings.html', id: 'reminder-settings', title: '每日提醒与推送', isMainTab: false, tabKey: null, themeBg: '#d7f7e6' },

  { file: 'onboarding-01.html', id: 'onboarding-01', title: '选择身份', isMainTab: false, tabKey: null, themeBg: '#9cf0c8' },
  { file: 'onboarding-02.html', id: 'onboarding-02', title: '关注话题', isMainTab: false, tabKey: null, themeBg: '#9cf0c8' },
  { file: 'onboarding-03.html', id: 'onboarding-03', title: '开启咕哒情报', isMainTab: false, tabKey: null, themeBg: '#9cf0c8' },
  { file: 'login-welcome.html', id: 'login-welcome', title: '欢迎使用咕哒情报', isMainTab: false, tabKey: null, themeBg: '#9cf0c8' },
  { file: 'login-form.html', id: 'login-form', title: '登录咕哒情报', isMainTab: false, tabKey: null, themeBg: '#9cf0c8' },

  { file: 'empty-01-topics.html', id: 'empty-topics', title: '关注主题引导', isMainTab: true, tabKey: 'home', themeBg: '#dcf8ea' },
  { file: 'empty-02-search.html', id: 'empty-search', title: '暂无搜索结果', isMainTab: true, tabKey: 'search', themeBg: '#ffffff' },
  { file: 'empty-03-favorites.html', id: 'empty-favorites', title: '暂无收藏', isMainTab: true, tabKey: 'collections', themeBg: '#dcf8ea' },
  { file: 'empty-04-network.html', id: 'empty-network', title: '当前无网络', isMainTab: false, tabKey: null, themeBg: '#e8ecef' }
];

/* ------------------------------------------------------------------ */
/* HTML 精准去壳工具                                                   */
/* ------------------------------------------------------------------ */

const VOID_TAGS = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input',
  'link', 'meta', 'param', 'source', 'track', 'wbr'
]);

/**
 * 找到从 startPos（指向 '<tag ...>' 的 '<'）开始的元素完整起止区间 [startPos, endPos)
 */
function findElementRange(html, startPos) {
  const openMatch = html.slice(startPos).match(/^<([a-zA-Z0-9-]+)(?=[\s>/])[^>]*>/);
  if (!openMatch) return null;
  const tagName = openMatch[1].toLowerCase();
  const afterOpen = startPos + openMatch[0].length;
  if (VOID_TAGS.has(tagName) || openMatch[0].endsWith('/>')) {
    return [startPos, afterOpen];
  }

  const tagRegex = new RegExp(`<(\\/)?${tagName}(?=[\\s>/])[^>]*>`, 'gi');
  tagRegex.lastIndex = afterOpen;
  let depth = 1;
  let m;
  while ((m = tagRegex.exec(html)) !== null) {
    if (m[0].endsWith('/>')) continue;
    if (m[1] === '/') {
      depth--;
      if (depth === 0) {
        return [startPos, m.index + m[0].length];
      }
    } else {
      depth++;
    }
  }
  return null;
}

/**
 * 移除或替换匹配 class 的元素
 */
function replaceElementsByClass(html, className, replacement = '') {
  const re = new RegExp(`<([a-zA-Z0-9-]+)(?=[^>]*\\bclass="[^"]*\\b${className}\\b[^"]*")[^>]*>`, 'gi');
  let result = html;
  while (true) {
    re.lastIndex = 0;
    const m = re.exec(result);
    if (!m) break;
    const range = findElementRange(result, m.index);
    if (!range) break;
    const rep = typeof replacement === 'function' ? replacement(result.slice(range[0], range[1])) : replacement;
    result = result.slice(0, range[0]) + rep + result.slice(range[1]);
  }
  return result;
}

/**
 * 剥离最外层 .phone-shell / .phone-frame 包裹标签，保留内部内容
 */
function unwrapPhoneShell(html) {
  const re = /<(div|main|section)\b[^>]*\bclass="[^"]*\bphone-(?:shell|frame)\b[^"]*"[^>]*>/i;
  const m = re.exec(html);
  if (!m) return html;
  const range = findElementRange(html, m.index);
  if (!range) return html;
  const tag = m[1];
  const innerStart = m.index + m[0].length;
  const closeTagLen = `</${tag}>`.length;
  return html.slice(innerStart, range[1] - closeTagLen);
}

function cleanBodyHtml(rawBody, pageId) {
  let html = rawBody;
  // 1. 移除所有内联 <script>...</script>
  html = html.replace(/<script\b[\s\S]*?<\/script>/gi, '');
  // 2. 移除预览顶栏 .preview-bar
  html = replaceElementsByClass(html, 'preview-bar', '');
  // 3. 剥离外层 .phone-shell / .phone-frame 壳
  html = unwrapPhoneShell(html);
  // 4. 将假 .status-bar 替换为透明安全区占位块，保留头部渐变无缝延伸至屏幕顶端
  html = replaceElementsByClass(html, 'status-bar', '<div class="safe-top-spacer" aria-hidden="true"></div>');
  // 5. 移除假 Home 指示条
  html = replaceElementsByClass(html, 'home-indicator-wrap', '');
  html = replaceElementsByClass(html, 'home-indicator', '');
  // 6. 移除静态底部 .tab-bar（统一由全局 #bottom-nav 接管）
  html = replaceElementsByClass(html, 'tab-bar', '');
  // 7. 移除所有遗留内联 on* 事件属性（由 interactions.js 统一绑定真实事件）
  html = html.replace(/\s+on(?:click|input|change|submit)\s*=\s*"[^"]*"/gi, '');
  // 8. 清理多余空行
  html = html.replace(/\n{3,}/g, '\n\n').trim();

  // 对 sub-01, sub-04, sub-05 的底部固定动作栏增加 sticky 吸底适配，确保长页阅读时操作栏可随手触达
  if (pageId === 'report-detail' || pageId === 'folder-detail' || pageId === 'vip-pro') {
    // 保持结构不变，CSS 层加 sticky 即可
  }
  return html;
}

/* ------------------------------------------------------------------ */
/* CSS 块解析与作用域化                                                */
/* ------------------------------------------------------------------ */

function splitCssBlocks(css) {
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const blocks = [];
  let i = 0;
  while (i < clean.length) {
    while (i < clean.length && /\s/.test(clean[i])) i++;
    if (i >= clean.length) break;
    const start = i;
    while (i < clean.length && clean[i] !== '{' && clean[i] !== ';') i++;
    if (i >= clean.length) break;
    if (clean[i] === ';') {
      // @charset / @import 等单行指令
      i++;
      continue;
    }
    const header = clean.slice(start, i).trim();
    i++; // skip '{'
    let depth = 1;
    const bodyStart = i;
    while (i < clean.length && depth > 0) {
      if (clean[i] === '{') depth++;
      else if (clean[i] === '}') depth--;
      i++;
    }
    const body = clean.slice(bodyStart, i - 1).trim();
    blocks.push({ header, body });
  }
  return blocks;
}

function splitDeclarations(body) {
  const decls = [];
  let cur = '';
  let paren = 0;
  let quote = null;
  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    if (quote) {
      cur += ch;
      if (ch === quote && body[i - 1] !== '\\') quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      cur += ch;
      continue;
    }
    if (ch === '(') paren++;
    else if (ch === ')' && paren > 0) paren--;
    if (ch === ';' && paren === 0) {
      if (cur.trim()) decls.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  if (cur.trim()) decls.push(cur.trim());
  return decls;
}

function filterDecls(body, dropProps) {
  return splitDeclarations(body)
    .filter((d) => {
      const colon = d.indexOf(':');
      if (colon === -1) return false;
      const prop = d.slice(0, colon).trim().toLowerCase();
      return !dropProps.has(prop);
    })
    .join('; ');
}

const DROP_SHELL_PROPS = new Set([
  'width',
  'max-width',
  'height',
  'min-height',
  'max-height',
  'border-radius',
  'box-shadow',
  'overflow',
  'overflow-x',
  'overflow-y',
  'border'
]);

const KEEP_BODY_PROPS = new Set([
  'font-family',
  'color',
  '-webkit-font-smoothing',
  'font-size',
  'line-height'
]);

const SKIP_EXACT_SELECTOR_RE = /^(?:body\.clean-mode.*|\.preview-bar.*|\.status-bar.*|\.dynamic-island.*|\.status-icons.*|\.status-time.*|\.home-indicator.*|\.tab-bar.*|\.tab-item.*)$/i;

function scopeSelector(sel, scopeRoot) {
  const s = sel.trim();
  if (!s) return null;
  if (SKIP_EXACT_SELECTOR_RE.test(s)) return null;

  if (s === '*') {
    return `${scopeRoot}, ${scopeRoot} *`;
  }
  if (s === ':root' || s === 'html' || s === 'body') {
    return scopeRoot;
  }
  if (/^(?:\.phone-shell|\.phone-frame)(::?[a-z-]+)?$/i.test(s)) {
    return s.replace(/^\.phone-(?:shell|frame)/i, scopeRoot);
  }
  if (/^(?:\.phone-shell|\.phone-frame)\s+/i.test(s)) {
    return s.replace(/^(?:\.phone-shell|\.phone-frame)/i, scopeRoot);
  }
  if (/^(?:html|body)\s+/i.test(s)) {
    return s.replace(/^(?:html|body)/i, scopeRoot);
  }
  return `${scopeRoot} ${s}`;
}

function transformCss(rawCss, pageId, isMainTab) {
  const scopeRoot = `.page-canvas[data-page="${pageId}"]`;
  const blocks = splitCssBlocks(rawCss);
  const out = [];

  for (const { header, body } of blocks) {
    if (!body) continue;

    if (header.startsWith('@keyframes') || header.startsWith('@-webkit-keyframes')) {
      out.push(`${header} {\n${body}\n}`);
      continue;
    }

    if (header.startsWith('@media')) {
      const inner = transformCss(body, pageId, isMainTab);
      if (inner.trim()) {
        out.push(`${header} {\n${inner}\n}`);
      }
      continue;
    }

    const selectors = header.split(',').map((s) => s.trim()).filter(Boolean);
    const hasOnlyBody = selectors.length === 1 && (selectors[0] === 'body' || selectors[0] === 'html');
    const hasPhoneShell = selectors.some((s) => /^(?:\.phone-shell|\.phone-frame)$/i.test(s));

    if (hasOnlyBody) {
      const kept = splitDeclarations(body)
        .filter((d) => {
          const prop = d.slice(0, d.indexOf(':')).trim().toLowerCase();
          return KEEP_BODY_PROPS.has(prop);
        })
        .join('; ');
      if (kept) out.push(`${scopeRoot} { ${kept}; }`);
      continue;
    }

    if (hasPhoneShell) {
      const kept = filterDecls(body, DROP_SHELL_PROPS);
      const scoped = selectors.map((s) => scopeSelector(s, scopeRoot)).filter(Boolean);
      if (scoped.length && kept) {
        out.push(`${scoped.join(', ')} { ${kept}; }`);
      }
      continue;
    }

    const scopedSelectors = selectors.map((s) => scopeSelector(s, scopeRoot)).filter(Boolean);
    if (!scopedSelectors.length) continue;

    // 针对 empty-01/02/03 的 is-empty-state，防止 overflow: hidden 在小屏裁切
    let finalBody = body;
    if (scopedSelectors.some((s) => /\.is-empty-state/.test(s))) {
      finalBody = filterDecls(body, new Set(['overflow', 'overflow-y', 'height', 'max-height']));
    }
    if (finalBody) {
      out.push(`${scopedSelectors.join(', ')} { ${finalBody} }`);
    }
  }

  // 确保画布自然撑高、不裁切长页；水平方向仅裁剪装饰光晕（clip 不破坏 sticky），有独立底部操作栏的二级页将其吸底
  out.push(`${scopeRoot} { width: 100%; min-height: 100%; height: auto !important; max-height: none !important; overflow-x: clip !important; overflow-y: visible !important; flex-shrink: 0; position: relative; }`);
  if (isMainTab) {
    out.push(`${scopeRoot} { padding-bottom: calc(var(--nav-height, 68px) + var(--safe-bottom, 0px) + 20px); }`);
  } else {
    out.push(`${scopeRoot} { padding-bottom: calc(var(--safe-bottom, 0px) + 16px); }`);
  }
  if (pageId === 'report-detail' || pageId === 'folder-detail' || pageId === 'vip-pro') {
    out.push(`${scopeRoot} { padding-bottom: 0; }`);
    out.push(`${scopeRoot} .bottom-bar, ${scopeRoot} .bottom-pay { position: sticky; bottom: 0; z-index: 20; padding-bottom: calc(14px + var(--safe-bottom, 0px)); }`);
  }

  return out.join('\n');
}

/* ------------------------------------------------------------------ */
/* 执行构建                                                            */
/* ------------------------------------------------------------------ */

function build() {
  const templates = {};
  const summary = [];

  for (const def of PAGE_DEFS) {
    const filePath = path.join(SRC_DIR, def.file);
    if (!fs.existsSync(filePath)) {
      throw new Error(`找不到源模板文件: ${filePath}`);
    }
    const raw = fs.readFileSync(filePath, 'utf8');
    const styleMatch = raw.match(/<style[^>]*>([\s\S]*?)<\/style>/i);
    const bodyMatch = raw.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
    if (!styleMatch || !bodyMatch) {
      throw new Error(`模板缺少 <style> 或 <body>: ${def.file}`);
    }

    const css = transformCss(styleMatch[1], def.id, def.isMainTab);
    const bodyHtml = cleanBodyHtml(bodyMatch[1], def.id);

    templates[def.id] = {
      id: def.id,
      title: def.title,
      isMainTab: def.isMainTab,
      tabKey: def.tabKey,
      themeBg: def.themeBg,
      css,
      bodyHtml
    };

    summary.push(`${def.id} (${def.file}) -> css ${(css.length / 1024).toFixed(1)}KB, html ${(bodyHtml.length / 1024).toFixed(1)}KB`);
  }

  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  const content = `/* eslint-disable */\n// 由 scripts/build-templates.mjs 自动生成，请勿手改\nexport const PAGE_TEMPLATES = ${JSON.stringify(templates, null, 2)};\n`;
  fs.writeFileSync(OUT_FILE, content, 'utf8');

  console.log(`已成功生成 ${Object.keys(templates).length} 个定稿页面模板 -> ${path.relative(ROOT, OUT_FILE)}`);
  summary.forEach((line) => console.log('  -', line));
}

build();
