/**
 * 免费公开资讯实时检索服务（零费用、免 API Key、纯前端 CORS 直连）
 *
 * 已实测支持浏览器与 Capacitor Android WebView 跨域访问：
 * 1. 华尔街见闻 · 深度文章检索（中文商业 / AI / 科技 / 财经）
 * 2. 华尔街见闻 · 7x24 实时快讯检索（中文突发动态）
 * 3. Hacker News · Algolia 公开检索（海外 AI / 科技一手链接）
 */

const CACHE_TTL_MS = 3 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 7000;
const memoryCache = new Map();

function stripHtml(raw) {
  if (!raw) return '';
  return String(raw)
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function sanitizeHttpUrl(rawUrl) {
  const s = String(rawUrl || '').trim();
  if (!s) return '';
  try {
    const parsed = new URL(s);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '';
    // 清理华尔街见闻自带的高亮 query 参数，保持链接简洁
    if (parsed.hostname.endsWith('wallstreetcn.com') && parsed.searchParams.has('keyword')) {
      parsed.searchParams.delete('keyword');
    }
    return parsed.toString();
  } catch {
    return '';
  }
}

function extractHost(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

export function formatRelativeTime(timestampMs) {
  const ts = Number(timestampMs);
  if (!ts || Number.isNaN(ts)) return '近期';
  const now = Date.now();
  const diffSec = Math.floor((now - ts) / 1000);
  if (diffSec < 60 && diffSec >= -60) return '刚刚';
  if (diffSec >= 60 && diffSec < 3600) return `${Math.floor(diffSec / 60)} 分钟前`;
  if (diffSec >= 3600 && diffSec < 86400) return `${Math.floor(diffSec / 3600)} 小时前`;
  const d = new Date(ts);
  const pad = (n) => String(n).padStart(2, '0');
  const nowDate = new Date(now);
  if (d.getFullYear() === nowDate.getFullYear()) {
    return `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

async function fetchJsonWithTimeout(url, timeoutMs = REQUEST_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: 'GET',
      signal: controller.signal,
      headers: { Accept: 'application/json' }
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

function buildReportRecord(base) {
  const host = extractHost(base.sourceUrl);
  const summaryText = base.summary || base.title;
  return {
    id: base.id,
    isLive: true,
    liveProvider: base.provider,
    liveTag: base.liveTag,
    sourceUrl: base.sourceUrl,
    sourceHost: host,
    publishedAt: base.publishedAt,
    title: base.title,
    shortTitle: base.title.length > 34 ? `${base.title.slice(0, 34)}…` : base.title,
    summary: summaryText,
    category: base.liveTag || '实时资讯',
    subCategories: ['实时检索', base.liveTag || '公开信源'],
    tagLabel: base.liveTag || '公开资讯',
    badgeTop: base.liveTag || '公开资讯',
    badgeBottom: '实时源',
    source: base.sourceName,
    shortSource: base.shortSource || base.sourceName,
    sourceCount: 1,
    timeLabel: formatRelativeTime(base.publishedAt),
    rankTag: `实时检索 · ${base.liveTag || '公开源'}`,
    verified: false,
    isBrief: base.provider === 'wscn-live',
    isSourceDoc: true,
    isReport: base.provider === 'wscn-article',
    folderId: 'live-search',
    folderName: '实时检索归档',
    thumb: base.thumb || '',
    sourceAvatar: '',
    sourceDots: [],
    likes: base.points || 0,
    liked: false,
    favorite: false,
    readTime: '点击原文阅读全文',
    wordCount: host ? `来源 ${host}` : '公开网页原文',
    bullets: [
      summaryText,
      `信源渠道：${base.sourceName}（发布于 ${formatRelativeTime(base.publishedAt)}）`,
      `本条为实时检索获取的公开一手链接，未经 AI 二次改写，可点击下方按钮直达原文核验。`
    ],
    metrics: [
      { value: base.liveTag || '公开源', label: '内容类型' },
      { value: formatRelativeTime(base.publishedAt), label: '发布时间' },
      { value: host ? host.slice(0, 14) : '外部原文', label: '原文站点' }
    ],
    bodySections: [
      {
        heading: '一、公开资讯原文摘录',
        text: summaryText
      },
      {
        heading: '二、溯源说明',
        text: `该情报由咕哒情报实时检索自公开信源「${base.sourceName}」，原始地址为 ${base.sourceUrl}。建议点击「打开原始网页」查看完整图文与最新更新。`
      }
    ]
  };
}

async function queryWscnArticles(query) {
  const url = `https://api-one-wscn.awtmt.com/apiv1/search/article?query=${encodeURIComponent(query)}&limit=8`;
  const data = await fetchJsonWithTimeout(url);
  const rawItems = data?.data?.items || [];
  const items = [];
  for (const row of rawItems) {
    const title = stripHtml(row.title);
    const sourceUrl = sanitizeHttpUrl(row.uri);
    if (!title || !sourceUrl) continue;
    const summary = stripHtml(row.content_short || row.content || row.subtitle || title);
    const author = stripHtml(row.author?.display_name || row.source_name || '');
    const ts = row.display_time ? Number(row.display_time) * 1000 : Date.now();
    items.push(
      buildReportRecord({
        id: `live-wscn-art-${row.id}`,
        provider: 'wscn-article',
        liveTag: '中文文章',
        title,
        summary,
        sourceUrl,
        sourceName: author ? `华尔街见闻 · ${author}` : '华尔街见闻',
        shortSource: '华尔街见闻',
        publishedAt: ts,
        thumb: sanitizeHttpUrl(row.image?.uri || '')
      })
    );
  }
  return items;
}

async function queryWscnLives(query) {
  const url = `https://api-one-wscn.awtmt.com/apiv1/search/live?query=${encodeURIComponent(query)}&limit=6`;
  const data = await fetchJsonWithTimeout(url);
  const rawItems = data?.data?.items || [];
  const items = [];
  for (const row of rawItems) {
    const body = stripHtml(row.content_text || row.content || '');
    const rawTitle = stripHtml(row.title || '');
    const title = rawTitle || (body.length > 46 ? `${body.slice(0, 46)}…` : body);
    const sourceUrl = sanitizeHttpUrl(row.uri);
    if (!title || !sourceUrl) continue;
    const ts = row.display_time ? Number(row.display_time) * 1000 : Date.now();
    items.push(
      buildReportRecord({
        id: `live-wscn-live-${row.id}`,
        provider: 'wscn-live',
        liveTag: '7×24快讯',
        title,
        summary: body || title,
        sourceUrl,
        sourceName: '华尔街见闻 · 快讯',
        shortSource: '见闻快讯',
        publishedAt: ts
      })
    );
  }
  return items;
}

async function queryHackerNews(query) {
  const url = `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(query)}&tags=story&hitsPerPage=6`;
  const data = await fetchJsonWithTimeout(url);
  const hits = data?.hits || [];
  const items = [];
  for (const hit of hits) {
    const title = stripHtml(hit.title || hit.story_title || '');
    const fallbackUrl = hit.objectID ? `https://news.ycombinator.com/item?id=${hit.objectID}` : '';
    const sourceUrl = sanitizeHttpUrl(hit.url || fallbackUrl);
    if (!title || !sourceUrl) continue;
    const host = extractHost(sourceUrl);
    const ts = hit.created_at_i
      ? Number(hit.created_at_i) * 1000
      : hit.created_at
        ? Date.parse(hit.created_at)
        : Date.now();
    const metaParts = [];
    if (typeof hit.points === 'number') metaParts.push(`${hit.points} 热度`);
    if (typeof hit.num_comments === 'number') metaParts.push(`${hit.num_comments} 条讨论`);
    if (hit.author) metaParts.push(`由 ${hit.author} 提交`);
    const summary = metaParts.length
      ? `海外科技社区 Hacker News 收录（${metaParts.join(' · ')}），原文来自 ${host || '外部站点'}。`
      : `海外科技社区 Hacker News 收录，原文来自 ${host || '外部站点'}。`;
    items.push(
      buildReportRecord({
        id: `live-hn-${hit.objectID}`,
        provider: 'hacker-news',
        liveTag: '海外一手',
        title,
        summary,
        sourceUrl,
        sourceName: host ? `HN · ${host}` : 'Hacker News',
        shortSource: host ? host.slice(0, 14) : 'Hacker News',
        publishedAt: ts,
        points: Number(hit.points) || 0
      })
    );
  }
  return items;
}

/**
 * 执行多源并行实时检索
 * @param {string} rawQuery 用户搜索关键词
 * @param {{ force?: boolean }} options
 */
export async function searchLiveNews(rawQuery, options = {}) {
  const query = String(rawQuery || '').trim();
  if (!query) {
    return { query: '', items: [], sources: [], fetchedAt: Date.now(), fromCache: false };
  }

  const cacheKey = query.toLowerCase();
  const cached = memoryCache.get(cacheKey);
  if (!options.force && cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    return { ...cached, fromCache: true };
  }

  const tasks = [
    { id: 'wscn-article', label: '见闻文章', fn: () => queryWscnArticles(query) },
    { id: 'wscn-live', label: '见闻快讯', fn: () => queryWscnLives(query) },
    { id: 'hacker-news', label: 'Hacker News', fn: () => queryHackerNews(query) }
  ];

  const settled = await Promise.allSettled(tasks.map((t) => t.fn()));
  const sources = [];
  const rawCollected = [];

  settled.forEach((res, idx) => {
    const task = tasks[idx];
    if (res.status === 'fulfilled') {
      sources.push({ id: task.id, label: task.label, status: 'ok', count: res.value.length });
      rawCollected.push(...res.value);
    } else {
      sources.push({
        id: task.id,
        label: task.label,
        status: 'error',
        count: 0,
        error: res.reason?.message || '请求失败'
      });
    }
  });

  // 按原文链接去重
  const seenUrl = new Set();
  const deduped = [];
  for (const item of rawCollected) {
    const key = item.sourceUrl.toLowerCase();
    if (seenUrl.has(key)) continue;
    seenUrl.add(key);
    deduped.push(item);
  }

  // 排序：中文搜索优先中文源在最前，内部按发布时间倒序；英文/混合词按发布时间倒序
  const hasChinese = /[\u4e00-\u9fa5]/.test(query);
  deduped.sort((a, b) => {
    if (hasChinese) {
      const aZh = a.liveProvider !== 'hacker-news' ? 1 : 0;
      const bZh = b.liveProvider !== 'hacker-news' ? 1 : 0;
      if (aZh !== bZh) return bZh - aZh;
    }
    return (b.publishedAt || 0) - (a.publishedAt || 0);
  });

  const payload = {
    query,
    items: deduped,
    sources,
    fetchedAt: Date.now(),
    fromCache: false,
    allFailed: sources.every((s) => s.status === 'error')
  };

  if (!payload.allFailed) {
    memoryCache.set(cacheKey, payload);
  }
  return payload;
}

/**
 * 在新标签页或安卓系统浏览器打开真实原文链接
 */
export function openExternalUrl(rawUrl) {
  const safeUrl = sanitizeHttpUrl(rawUrl);
  if (!safeUrl) return false;
  const win = window.open(safeUrl, '_blank', 'noopener,noreferrer');
  if (win) return true;
  const a = document.createElement('a');
  a.href = safeUrl;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  document.body.appendChild(a);
  a.click();
  a.remove();
  return true;
}
