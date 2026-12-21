#!/usr/bin/env node
/**
 * 咕哒情报 · 本地低成本权威信源静态采集脚本（Node 22+）
 *
 * 设计约束：
 * - 无 Cloudflare Worker、无数据库、无 AI 调用，零运行成本
 * - 严格固定白名单域名与端点，禁止未知域名与非 HTTPS 原文链接
 * - 仅保存标题、源名、发布时间、原文 HTTPS 链接与必要 ID 元数据，绝不转载正文
 * - 并发上限 3、带单请求超时；单源失败自动保留上次结果并标记为陈旧
 * - 输出按来源分组的 public/authority-feed.json（每源最多 12 条，去重，不造日期）
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import * as cheerio from 'cheerio';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..');

export const DEFAULT_OUTPUT_PATH = path.join(PROJECT_ROOT, 'public', 'authority-feed.json');
export const MAX_ITEMS_PER_SOURCE = 12;
export const CONCURRENCY_LIMIT = 3;
export const REQUEST_TIMEOUT_MS = 15000;

export const TIER_LABELS = Object.freeze({
  official: '官方发布',
  preprint: '预印本',
  media: '媒体',
  community: '社区线索'
});

export const SOURCE_WHITELIST = Object.freeze([
  {
    id: 'openai',
    name: 'OpenAI',
    shortName: 'OpenAI',
    tier: 'official',
    language: 'en',
    topics: ['AI 算力', '全部'],
    endpoint: 'https://openai.com/news/rss.xml',
    siteUrl: 'https://openai.com/news/',
    allowedHosts: ['openai.com'],
    parser: 'rss'
  },
  {
    id: 'deepmind',
    name: 'Google DeepMind',
    shortName: 'DeepMind',
    tier: 'official',
    language: 'en',
    topics: ['AI 算力', '全部'],
    endpoint: 'https://deepmind.google/blog/rss.xml',
    siteUrl: 'https://deepmind.google/blog/',
    allowedHosts: ['deepmind.google', 'blog.google'],
    parser: 'rss'
  },
  {
    id: 'anthropic',
    name: 'Anthropic',
    shortName: 'Anthropic',
    tier: 'official',
    language: 'en',
    topics: ['AI 算力', '全部'],
    endpoint: 'https://www.anthropic.com/news',
    siteUrl: 'https://www.anthropic.com/news',
    allowedHosts: ['www.anthropic.com', 'anthropic.com'],
    parser: 'anthropic-html'
  },
  {
    id: 'github-blog',
    name: 'GitHub Blog',
    shortName: 'GitHub Blog',
    tier: 'official',
    language: 'en',
    topics: ['AI 算力', '全部'],
    endpoint: 'https://blog.github.com/feed/',
    siteUrl: 'https://blog.github.com/',
    allowedHosts: ['github.blog', 'blog.github.com'],
    parser: 'rss'
  },
  {
    id: 'huggingface-blog',
    name: 'Hugging Face 官方',
    shortName: 'HF 官方',
    tier: 'official',
    language: 'en',
    topics: ['AI 算力', '全部'],
    endpoint: 'https://huggingface.co/blog/feed.xml',
    siteUrl: 'https://huggingface.co/blog',
    allowedHosts: ['huggingface.co'],
    parser: 'rss'
  },
  {
    id: 'miit',
    name: '工业和信息化部',
    shortName: '工信部',
    tier: 'official',
    language: 'zh',
    topics: ['AI 算力', '半导体', '新能源', '全部'],
    endpoint: 'https://www.miit.gov.cn/',
    siteUrl: 'https://www.miit.gov.cn/',
    allowedHosts: ['www.miit.gov.cn'],
    parser: 'stats-gov-html'
  },
  {
    id: 'nbs-stats',
    name: '国家统计局',
    shortName: '国家统计局',
    tier: 'official',
    language: 'zh',
    topics: ['全球宏观', '新能源', '全部'],
    endpoint: 'https://www.stats.gov.cn/sj/zxfb/',
    siteUrl: 'https://www.stats.gov.cn/sj/zxfb/',
    allowedHosts: ['www.stats.gov.cn', 'stats.gov.cn'],
    parser: 'stats-gov-html'
  },
  {
    id: 'arxiv-cs-ai',
    name: 'arXiv cs.AI',
    shortName: 'arXiv',
    tier: 'preprint',
    language: 'en',
    topics: ['AI 算力', '半导体', '全部'],
    endpoint: 'https://rss.arxiv.org/rss/cs.AI',
    siteUrl: 'https://arxiv.org/list/cs.AI/recent',
    allowedHosts: ['arxiv.org', 'rss.arxiv.org'],
    parser: 'rss'
  },
  {
    id: 'huggingface-papers',
    name: 'Hugging Face 社区荐读',
    shortName: 'HF 荐读',
    tier: 'community',
    language: 'en',
    topics: ['AI 算力', '全部'],
    endpoint: 'https://huggingface.co/api/daily_papers?limit=10',
    siteUrl: 'https://huggingface.co/papers',
    allowedHosts: ['huggingface.co', 'arxiv.org'],
    parser: 'hf-daily-papers'
  }
]);

const TRACKING_PARAMS = new Set([
  'ref',
  'source',
  'fbclid',
  'gclid',
  'mc_cid',
  'mc_eid',
  'spm',
  'from',
  'keyword',
  'igshid',
  'si'
]);

const MONTH_NAME_MAP = Object.freeze({
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12
});

function normalizeText(raw) {
  return String(raw ?? '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function isHostAllowed(hostname, allowedHosts) {
  const host = String(hostname || '').toLowerCase();
  if (!host || !Array.isArray(allowedHosts) || !allowedHosts.length) return false;
  return allowedHosts.some((allowed) => host === String(allowed).toLowerCase());
}

/**
 * 校验并规范化单条原文 HTTPS 链接；禁止未知域名或非安全协议
 */
export function resolveAllowedHttpsUrl(rawUrl, baseUrl, allowedHosts) {
  const raw = String(rawUrl || '').trim();
  if (!raw || /[\r\n\t\u0000-\u001F]/.test(raw)) return '';
  try {
    const parsed = baseUrl ? new URL(raw, baseUrl) : new URL(raw);
    if (parsed.protocol === 'http:') {
      // 仅针对已验证白名单源（如 arXiv RSS 偶尔返回 http://arxiv.org/abs/...）升级为 HTTPS
      if (!isHostAllowed(parsed.hostname, allowedHosts)) return '';
      parsed.protocol = 'https:';
    }
    if (parsed.protocol !== 'https:') return '';
    if (!isHostAllowed(parsed.hostname, allowedHosts)) return '';
    parsed.hash = '';
    return parsed.toString();
  } catch {
    return '';
  }
}

/**
 * 生成用于跨源/单源去重的规范化 URL（去追踪参数、统一大小写与尾斜杠、统一 arXiv 版本后缀）
 */
export function normalizeCanonicalUrl(rawUrl) {
  const raw = String(rawUrl || '').trim();
  if (!raw) return '';
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return '';
    parsed.protocol = 'https:';
    parsed.hash = '';

    let host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    let pathname = parsed.pathname || '/';

    // 规范化 arXiv 论文链接（abs/pdf 与 v1/v2 统一到主抽象页）
    if (host === 'arxiv.org') {
      const m = pathname.match(/^\/(?:abs|pdf)\/([0-9]{4}\.[0-9]{4,5}|[a-z-]+\/[0-9]{7})(?:v\d+)?(?:\.pdf)?$/i);
      if (m) {
        pathname = `/abs/${m[1].toLowerCase()}`;
      }
    }

    if (pathname.length > 1) {
      pathname = pathname.replace(/\/+$/, '');
    }

    const keptParams = [];
    for (const [k, v] of parsed.searchParams.entries()) {
      const low = k.toLowerCase();
      if (low.startsWith('utm_') || TRACKING_PARAMS.has(low)) continue;
      keptParams.push([k, v]);
    }
    keptParams.sort((a, b) => (a[0] === b[0] ? a[1].localeCompare(b[1]) : a[0].localeCompare(b[0])));

    const search = keptParams.length
      ? `?${keptParams.map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`).join('&')}`
      : '';

    return `https://${host}${pathname}${search}`;
  } catch {
    return '';
  }
}

function formatValidDateOnly(year, month, day) {
  const y = Number(year);
  const m = Number(month);
  const d = Number(day);
  if (!Number.isInteger(y) || !Number.isInteger(m) || !Number.isInteger(d)) return null;
  if (y < 2000 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return null;
  const check = new Date(Date.UTC(y, m - 1, d));
  if (check.getUTCFullYear() !== y || check.getUTCMonth() !== m - 1 || check.getUTCDate() !== d) {
    return null;
  }
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

/**
 * 严格解析发布时间：只返回源站明确给出的有效日期或 ISO 时间，绝不伪造日期
 */
export function parsePublishedAt(raw) {
  if (raw === null || raw === undefined) return null;
  const text = normalizeText(raw);
  if (!text) return null;

  // 1) 纯日期 YYYY-MM-DD / YYYY/MM/DD / YYYY.MM.DD
  const ymdOnly = text.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  if (ymdOnly) {
    return formatValidDateOnly(ymdOnly[1], ymdOnly[2], ymdOnly[3]);
  }

  // 2) 中文纯日期：2026年12月11日
  const zhDateOnly = text.match(/^(\d{4})年(\d{1,2})月(\d{1,2})日$/);
  if (zhDateOnly) {
    return formatValidDateOnly(zhDateOnly[1], zhDateOnly[2], zhDateOnly[3]);
  }

  // 3) 英文纯日期：Dec 11, 2026 / December 11, 2026 / 11 Dec 2026（常见于 Anthropic <time>）
  const enMdy = text.match(/^([A-Za-z]{3,9})\.?\s+(\d{1,2}),\s*(\d{4})$/);
  if (enMdy) {
    const mon = MONTH_NAME_MAP[enMdy[1].toLowerCase()];
    if (mon) return formatValidDateOnly(enMdy[3], mon, enMdy[2]);
  }
  const enDmy = text.match(/^(\d{1,2})\s+([A-Za-z]{3,9})\.?,?\s+(\d{4})$/);
  if (enDmy) {
    const mon = MONTH_NAME_MAP[enDmy[2].toLowerCase()];
    if (mon) return formatValidDateOnly(enDmy[3], mon, enDmy[1]);
  }

  // 4) 完整 ISO / RFC 2822 时间戳
  const ms = Date.parse(text);
  if (!Number.isNaN(ms)) {
    const dt = new Date(ms);
    const y = dt.getUTCFullYear();
    if (y >= 2000 && y <= 2100) {
      return dt.toISOString();
    }
  }

  return null;
}

function publishedAtSortValue(publishedAt) {
  if (!publishedAt) return 0;
  if (/^\d{4}-\d{2}-\d{2}$/.test(publishedAt)) {
    const ms = Date.parse(`${publishedAt}T00:00:00Z`);
    return Number.isNaN(ms) ? 0 : ms;
  }
  const ms = Date.parse(publishedAt);
  return Number.isNaN(ms) ? 0 : ms;
}

function makeItemId(sourceId, canonicalUrl) {
  const hash = crypto.createHash('sha256').update(`${sourceId}|${canonicalUrl}`).digest('hex').slice(0, 12);
  return `auth-${sourceId}-${hash}`;
}

function cleanExcerpt(raw, maxLen = 160) {
  if (!raw) return '';
  const plain = String(raw)
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'");
  const normalized = normalizeText(plain);
  if (!normalized) return '';
  return normalized.length > maxLen ? `${normalized.slice(0, maxLen).trimEnd()}…` : normalized;
}

function buildMinimalItem(source, { title, url, publishedAt, excerpt }) {
  const cleanTitle = normalizeText(title);
  if (!cleanTitle) return null;
  const safeUrl = resolveAllowedHttpsUrl(url, source.endpoint, source.allowedHosts);
  if (!safeUrl) return null;
  const canonicalUrl = normalizeCanonicalUrl(safeUrl);
  if (!canonicalUrl) return null;

  const item = {
    id: makeItemId(source.id, canonicalUrl),
    sourceId: source.id,
    sourceName: source.name,
    tier: source.tier,
    tierLabel: TIER_LABELS[source.tier] || '公开线索',
    title: cleanTitle,
    url: safeUrl,
    canonicalUrl,
    publishedAt: parsePublishedAt(publishedAt)
  };
  const clean = cleanExcerpt(excerpt, 160);
  if (clean && clean.toLowerCase() !== cleanTitle.toLowerCase()) {
    item.excerpt = clean;
  }
  return item;
}

function getDirectChildText($, el, tagNames) {
  const want = new Set(tagNames.map((t) => t.toLowerCase()));
  const children = $(el).children().toArray();
  for (const child of children) {
    const name = String(child.tagName || child.name || '').toLowerCase();
    if (want.has(name)) {
      const txt = normalizeText($(child).text());
      if (txt) return txt;
    }
  }
  return '';
}

function getEntryLink($, el) {
  const children = $(el).children().toArray();
  let fallbackHref = '';
  for (const child of children) {
    const name = String(child.tagName || child.name || '').toLowerCase();
    if (name === 'link') {
      const href = String($(child).attr('href') || '').trim();
      const rel = String($(child).attr('rel') || '').toLowerCase();
      if (href) {
        if (!rel || rel === 'alternate') return href;
        if (!fallbackHref) fallbackHref = href;
      }
      const textLink = normalizeText($(child).text());
      if (textLink) return textLink;
    }
  }
  if (fallbackHref) return fallbackHref;
  const guid = getDirectChildText($, el, ['guid', 'id']);
  if (/^https?:\/\//i.test(guid)) return guid;
  return '';
}

/**
 * 解析 RSS 2.0 / RDF / Atom（不抓取任何正文/摘要字段）
 */
export function parseRssXml(xmlText, source) {
  const $ = cheerio.load(xmlText, { xmlMode: true });
  const nodes = $('item').toArray();
  const entries = nodes.length ? nodes : $('entry').toArray();
  const rawItems = [];

  for (const el of entries) {
    const title = getDirectChildText($, el, ['title']);
    const link = getEntryLink($, el);
    const pubDate = getDirectChildText($, el, ['pubdate', 'published', 'dc:date', 'updated', 'date']);
    const rawDesc = getDirectChildText($, el, ['description', 'summary', 'subtitle']);
    const item = buildMinimalItem(source, { title, url: link, publishedAt: pubDate, excerpt: rawDesc });
    if (item) rawItems.push(item);
  }
  return finalizeSourceItems(rawItems);
}

/**
 * 解析 Anthropic News：/news/<slug> 下的 h3 与所在 article 的 time
 */
export function parseAnthropicHtml(htmlText, source) {
  const $ = cheerio.load(htmlText);
  const rawItems = [];

  const extractTimeFromScope = ($scope) => {
    if (!$scope || !$scope.length) return null;
    const $time = $scope.find('time').first();
    if (!$time.length) return null;
    return $time.attr('datetime') || normalizeText($time.text()) || null;
  };

  $('a[href]').each((_, anchor) => {
    const $a = $(anchor);
    const href = String($a.attr('href') || '').trim();
    if (!href) return;

    const resolved = resolveAllowedHttpsUrl(href, source.endpoint, source.allowedHosts);
    if (!resolved) return;

    let pathname = '';
    try {
      pathname = new URL(resolved).pathname;
    } catch {
      return;
    }
    if (!/^\/news\/[^/?#]+/.test(pathname)) return;

    const $article = $a.closest('article');
    let title = normalizeText($a.find('h3').first().text());
    if (!title && $article.length) {
      // 仅当 article 内没有指向其他不同 slug 的主标题时再回退取 article 的 h3
      const articleNewsHrefs = new Set();
      $article.find('a[href]').each((__, subA) => {
        const subResolved = resolveAllowedHttpsUrl($(subA).attr('href'), source.endpoint, source.allowedHosts);
        if (subResolved) {
          try {
            const p = new URL(subResolved).pathname;
            if (/^\/news\/[^/?#]+/.test(p)) articleNewsHrefs.add(p.replace(/\/+$/, ''));
          } catch {
            // ignore
          }
        }
      });
      if (articleNewsHrefs.size <= 1) {
        title = normalizeText($article.find('h3').first().text());
      }
    }
    if (!title) return;

    const rawTime = extractTimeFromScope($a) || extractTimeFromScope($article);
    const item = buildMinimalItem(source, { title, url: resolved, publishedAt: rawTime });
    if (item) rawItems.push(item);
  });

  return finalizeSourceItems(rawItems);
}

/**
 * 解析国家统计局最新发布页：a[title][href]（相对链接如 ./202612/t20261211_1966059.html）
 */
export function parseStatsGovHtml(htmlText, source) {
  const $ = cheerio.load(htmlText);
  const rawItems = [];

  $('a[title][href]').each((_, anchor) => {
    const $a = $(anchor);
    const href = String($a.attr('href') || '').trim();
    const title = normalizeText($a.attr('title') || $a.text());
    if (!href || !title) return;

    const resolved = resolveAllowedHttpsUrl(href, source.endpoint, source.allowedHosts);
    if (!resolved) return;

    let pathname = '';
    try {
      pathname = new URL(resolved).pathname;
    } catch {
      return;
    }
    if (source.id === 'miit') {
      if (!/\/art\/20\d{2}\/art_[a-f0-9]+\.html$/i.test(pathname) || pathname.includes('/szyw/')) return;
    } else if (!/^\/sj\/zxfb\/\d{6}\/t\d{8}_\d+\.html$/i.test(pathname)) {
      return;
    }

    let rawDate = null;
    const $container = $a.closest('li, tr');
    if ($container.length) {
      const containerText = normalizeText($container.text());
      const dateMatch = containerText.match(/\b(20\d{2}-\d{2}-\d{2})\b/);
      if (dateMatch) {
        rawDate = dateMatch[1];
      }
    }
    if (!rawDate) {
      const urlDateMatch = pathname.match(/\/t(20\d{2})(\d{2})(\d{2})_\d+\.html$/i);
      if (urlDateMatch) {
        rawDate = `${urlDateMatch[1]}-${urlDateMatch[2]}-${urlDateMatch[3]}`;
      }
    }

    const item = buildMinimalItem(source, { title, url: resolved, publishedAt: rawDate });
    if (item) rawItems.push(item);
  });

  return finalizeSourceItems(rawItems);
}

/**
 * 解析 Hugging Face 社区荐读（Daily Papers API，仅保留标题/链接/时间，不转载摘要）
 */
export function parseHfDailyPapers(jsonPayload, source) {
  const rows = Array.isArray(jsonPayload) ? jsonPayload : [];
  const rawItems = [];

  for (const row of rows) {
    if (!row || typeof row !== 'object') continue;
    const paper = row.paper && typeof row.paper === 'object' ? row.paper : row;
    const title = normalizeText(row.title || paper.title || '');
    if (!title) continue;

    const paperId = typeof paper.id === 'string' ? paper.id.trim() : '';
    let url = '';
    if (paperId && /^[A-Za-z0-9._-]+$/.test(paperId)) {
      url = `https://huggingface.co/papers/${encodeURIComponent(paperId)}`;
    } else if (typeof row.url === 'string') {
      url = row.url;
    } else if (typeof paper.url === 'string') {
      url = paper.url;
    }

    const rawDate = row.publishedAt || row.submittedOnDailyAt || paper.publishedAt || null;
    const item = buildMinimalItem(source, { title, url, publishedAt: rawDate });
    if (item) rawItems.push(item);
  }

  return finalizeSourceItems(rawItems);
}

/**
 * 单源内按规范化 URL 去重、时间倒序（保留原序兜底），截断为最多 MAX_ITEMS_PER_SOURCE 条
 */
function finalizeSourceItems(rawItems, limit = MAX_ITEMS_PER_SOURCE) {
  const deduped = [];
  const seen = new Set();
  for (let i = 0; i < rawItems.length; i++) {
    const item = rawItems[i];
    if (!item || !item.canonicalUrl || seen.has(item.canonicalUrl)) continue;
    seen.add(item.canonicalUrl);
    deduped.push({ item, index: i, sortTs: publishedAtSortValue(item.publishedAt) });
  }

  deduped.sort((a, b) => {
    if (a.sortTs !== b.sortTs) return b.sortTs - a.sortTs;
    return a.index - b.index;
  });

  return deduped.slice(0, limit).map((x) => x.item);
}

function sanitizeCachedItems(items, source) {
  if (!Array.isArray(items)) return [];
  const cleaned = [];
  for (const row of items) {
    if (!row || typeof row !== 'object') continue;
    const built = buildMinimalItem(source, {
      title: row.title,
      url: row.url,
      publishedAt: row.publishedAt
    });
    if (built) cleaned.push(built);
  }
  return finalizeSourceItems(cleaned);
}

async function fetchSourcePayload(source, { fetchImpl = fetch, timeoutMs = REQUEST_TIMEOUT_MS } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const accept =
      source.parser === 'hf-daily-papers'
        ? 'application/json'
        : source.parser === 'rss'
          ? 'application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.8'
          : 'text/html, application/xhtml+xml;q=0.9, */*;q=0.8';

    const res = await fetchImpl(source.endpoint, {
      method: 'GET',
      redirect: 'error',
      signal: controller.signal,
      headers: {
        Accept: accept,
        'User-Agent': 'GudaIntelBot/1.0 (+https://506456704.github.io/guda-intel/)'
      }
    });

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }

    // 校验重定向后的最终域名，防止跳离固定白名单
    if (res.url) {
      const finalSafe = resolveAllowedHttpsUrl(res.url, source.endpoint, source.allowedHosts);
      if (!finalSafe) {
        throw new Error(`重定向至未知域名: ${res.url}`);
      }
    }

    if (source.parser === 'hf-daily-papers') {
      const json = await res.json();
      return parseHfDailyPapers(json, source);
    }

    const text = await res.text();
    if (!text || !text.trim()) {
      throw new Error('响应内容为空');
    }

    if (source.parser === 'rss') {
      return parseRssXml(text, source);
    }
    if (source.parser === 'anthropic-html') {
      return parseAnthropicHtml(text, source);
    }
    if (source.parser === 'stats-gov-html') {
      return parseStatsGovHtml(text, source);
    }
    throw new Error(`未知解析器: ${source.parser}`);
  } finally {
    clearTimeout(timer);
  }
}

async function runWithConcurrency(items, concurrency, worker) {
  const results = new Array(items.length);
  let cursor = 0;

  async function next() {
    while (cursor < items.length) {
      const current = cursor;
      cursor += 1;
      results[current] = await worker(items[current], current);
    }
  }

  const runners = Array.from({ length: Math.min(concurrency, items.length) }, () => next());
  await Promise.all(runners);
  return results;
}

async function readPreviousSnapshot(outputPath) {
  try {
    const raw = await fs.readFile(outputPath, 'utf8');
    const parsed = JSON.parse(raw);
    const map = new Map();
    if (parsed && Array.isArray(parsed.sources)) {
      for (const s of parsed.sources) {
        if (s && typeof s.id === 'string') {
          map.set(s.id, s);
        }
      }
    }
    return map;
  } catch {
    return new Map();
  }
}

export async function refreshSources({
  outputPath = DEFAULT_OUTPUT_PATH,
  fetchImpl = fetch,
  concurrency = CONCURRENCY_LIMIT,
  timeoutMs = REQUEST_TIMEOUT_MS,
  writeOutput = true
} = {}) {
  const prevMap = await readPreviousSnapshot(outputPath);
  const runAt = new Date().toISOString();

  const sourceResults = await runWithConcurrency(SOURCE_WHITELIST, concurrency, async (source) => {
    const prev = prevMap.get(source.id);
    const prevItems = sanitizeCachedItems(prev?.items, source);
    const attemptAt = new Date().toISOString();

    try {
      const items = await fetchSourcePayload(source, { fetchImpl, timeoutMs });
      if (!items.length) {
        throw new Error('未解析到有效条目');
      }
      return {
        id: source.id,
        name: source.name,
        shortName: source.shortName,
        tier: source.tier,
        tierLabel: TIER_LABELS[source.tier] || '公开线索',
        language: source.language,
        topics: source.topics,
        endpoint: source.endpoint,
        siteUrl: source.siteUrl,
        status: 'ok',
        stale: false,
        error: null,
        fetchedAt: attemptAt,
        lastSuccessAt: attemptAt,
        itemCount: items.length,
        items
      };
    } catch (err) {
      const errMsg = err?.name === 'AbortError' ? `请求超时 (${timeoutMs}ms)` : String(err?.message || '采集失败');
      const hasFallback = prevItems.length > 0;
      return {
        id: source.id,
        name: source.name,
        shortName: source.shortName,
        tier: source.tier,
        tierLabel: TIER_LABELS[source.tier] || '公开线索',
        language: source.language,
        topics: source.topics,
        endpoint: source.endpoint,
        siteUrl: source.siteUrl,
        status: hasFallback ? 'stale' : 'error',
        stale: hasFallback,
        error: errMsg,
        fetchedAt: attemptAt,
        lastSuccessAt: prev?.lastSuccessAt || null,
        itemCount: prevItems.length,
        items: prevItems
      };
    }
  });

  const okSources = sourceResults.filter((s) => s.status === 'ok').length;
  const staleSources = sourceResults.filter((s) => s.status === 'stale').length;
  const failedSources = sourceResults.filter((s) => s.status === 'error').length;
  const totalItems = sourceResults.reduce((sum, s) => sum + s.items.length, 0);

  const payload = {
    schemaVersion: 1,
    generatedAt: runAt,
    maxPerSource: MAX_ITEMS_PER_SOURCE,
    tiers: TIER_LABELS,
    summary: {
      totalSources: sourceResults.length,
      okSources,
      staleSources,
      failedSources,
      totalItems
    },
    sources: sourceResults
  };

  if (writeOutput) {
    await fs.mkdir(path.dirname(outputPath), { recursive: true });
    await fs.writeFile(outputPath, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
  }

  return payload;
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectRun) {
  refreshSources()
    .then((result) => {
      const { okSources, staleSources, failedSources, totalItems, totalSources } = result.summary;
      console.log(
        `[refresh-sources] 完成：${okSources}/${totalSources} 成功，${staleSources} 陈旧回退，${failedSources} 失败，共 ${totalItems} 条 -> ${DEFAULT_OUTPUT_PATH}`
      );
      for (const s of result.sources) {
        const tag = s.status === 'ok' ? 'OK' : s.status === 'stale' ? 'STALE' : 'FAIL';
        const extra = s.error ? ` (${s.error})` : '';
        console.log(`  - [${tag}] ${s.name}: ${s.itemCount} 条${extra}`);
      }
      if (okSources === 0 && staleSources === 0) {
        process.exitCode = 1;
      }
    })
    .catch((err) => {
      console.error('[refresh-sources] 执行异常:', err);
      process.exitCode = 1;
    });
}
