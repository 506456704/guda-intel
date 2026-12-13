/**
 * AI 问情报前端服务模块
 *
 * 职责：
 * 1. 解析 VITE_ASK_URL（默认指向 Cloudflare Worker POST /ask）
 * 2. 严格筛选真实公开实时资料（剔除本地静态/演示数据）
 * 3. 处理空输入、空资料、超时、取消/过期请求、429 限流与网络错误
 * 4. 提供 XSS 安全的文本与引用编号渲染工具
 */

import {
  normalizeCanonicalUrl,
  getTierPriority,
  SOURCE_TIER_LABELS
} from './liveSearch.js';

export const DEFAULT_ASK_URL = 'https://guda-intel-ai.bigedike35.workers.dev/ask';
export const DEFAULT_ASK_TIMEOUT_MS = 20000;
const recentAnswers = new Map();
const ANSWER_TTL = 10 * 60 * 1000;

export const ASK_CLIENT_LIMITS = Object.freeze({
  maxQuestionChars: 240,
  maxSources: 6,
  maxTitleChars: 140,
  maxSourceChars: 60,
  maxPublishedAtChars: 40,
  maxUrlChars: 300,
  maxSnippetChars: 340
});

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function isSafeHttpUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return false;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > ASK_CLIENT_LIMITS.maxUrlChars || /[\r\n\t\u0000-\u001F]/.test(trimmed)) {
    return false;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function sanitizeHttpUrl(rawUrl) {
  if (!isSafeHttpUrl(rawUrl)) return '';
  try {
    return new URL(rawUrl.trim()).toString();
  } catch {
    return '';
  }
}

export function resolveAskUrl(overrideUrl) {
  const candidates = [overrideUrl];
  try {
    if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_ASK_URL) {
      candidates.push(import.meta.env.VITE_ASK_URL);
    }
  } catch {
    // 非 Vite 环境安全忽略
  }

  for (const candidate of candidates) {
    if (typeof candidate === 'string' && candidate.trim()) {
      const safe = sanitizeHttpUrl(candidate);
      if (safe) return safe;
    }
  }
  return DEFAULT_ASK_URL;
}

function truncateText(raw, maxLen) {
  const cleaned = String(raw || '').replace(/\s+/g, ' ').trim();
  if (!cleaned) return '';
  return cleaned.length > maxLen ? `${cleaned.slice(0, maxLen).trimEnd()}…` : cleaned;
}

/**
 * 仅筛选真实公开资讯条目，严格排除本地静态演示数据；
 * 官方优先排序，按规范化原文 URL 去重（跨平台同链只保留高优先级原件）。
 * @param {Array<object>} items
 * @param {number} maxCount
 */
export function selectPublicSources(items, maxCount = ASK_CLIENT_LIMITS.maxSources) {
  if (!Array.isArray(items) || !items.length) return [];
  const cap = Math.max(1, Math.min(ASK_CLIENT_LIMITS.maxSources, Number(maxCount) || ASK_CLIENT_LIMITS.maxSources));

  const dedupedByUrl = new Map();
  const orderKeys = [];

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (!item || typeof item !== 'object') continue;
    // 严格校验：必须来自真实公开源（在线源或定时采集的权威信源库），排除本地演示数据
    if (item.isLive !== true || !item.liveProvider) continue;

    const url = sanitizeHttpUrl(item.sourceUrl || item.url || '');
    const title = truncateText(item.title, ASK_CLIENT_LIMITS.maxTitleChars);
    if (!url || !title) continue;

    const canonicalKey = item.canonicalUrl || normalizeCanonicalUrl(url) || url.toLowerCase();
    const tierKey =
      typeof item.sourceTier === 'string' && item.sourceTier in SOURCE_TIER_LABELS
        ? item.sourceTier
        : item.liveProvider === 'hacker-news'
          ? 'community'
          : 'media';
    const pri = getTierPriority(tierKey);

    const existing = dedupedByUrl.get(canonicalKey);
    if (!existing) {
      dedupedByUrl.set(canonicalKey, { item, url, title, tierKey, pri, order: i });
      orderKeys.push(canonicalKey);
    } else if (pri > existing.pri || (pri === existing.pri && item.isAuthorityFeed && !existing.item.isAuthorityFeed)) {
      dedupedByUrl.set(canonicalKey, { item, url, title, tierKey, pri, order: existing.order });
    }
  }

  const candidates = orderKeys.map((k) => dedupedByUrl.get(k));
  candidates.sort((a, b) => {
    if (b.pri !== a.pri) return b.pri - a.pri;
    return a.order - b.order;
  });

  const result = [];
  // Diversify within a time window. Old community links must not displace
  // recent reports simply because they point to different domains.
  const cutoff = Date.now() - 30 * 86400_000;
  const publishers = new Set();
  const groups = [[], [], [], []];
  for (const entry of candidates) {
    const { item } = entry;
    const date = item.publishedAt ?? Date.parse(item.publishedAtRaw);
    const recent = !item.stale && Number.isFinite(date) && date >= cutoff;
    const publisher = item.liveProvider === 'hacker-news'
      ? 'hacker-news'
      : new URL(entry.url).hostname.replace(/^www\./, '');
    const key = `${recent}:${publisher}`;
    groups[(recent ? 0 : 2) + Number(publishers.has(key))].push(entry);
    publishers.add(key);
  }
  for (const entry of groups.flat().slice(0, cap)) {
    const { item, url, title, tierKey } = entry;
    const tierLabel = SOURCE_TIER_LABELS[tierKey] || '';
    const source = truncateText(
      item.source || item.shortSource || item.sourceHost || '公开信源',
      ASK_CLIENT_LIMITS.maxSourceChars
    );
    const publishedAt = truncateText(
      (item.publishedAtRaw ? String(item.publishedAtRaw) : '') ||
        item.timeLabel ||
        (item.publishedAt ? new Date(item.publishedAt).toISOString().slice(0, 16).replace('T', ' ') : ''),
      ASK_CLIENT_LIMITS.maxPublishedAtChars
    );
    const snippet = item.isAuthorityFeed
      ? `${tierLabel}，仅有标题，未读取正文${item.stale ? '，采集已过期' : ''}`
      : truncateText(item.summary || title, ASK_CLIENT_LIMITS.maxSnippetChars);

    result.push({
      id: truncateText(item.id || `pub-${result.length + 1}`, 80),
      reportId: typeof item.id === 'string' ? item.id : '',
      title,
      source: source || '公开信源',
      sourceTier: tierKey,
      sourceTierLabel: tierLabel,
      publishedAt,
      url,
      snippet
    });
  }

  return result;
}

export class AskAiError extends Error {
  constructor(code, message, options = {}) {
    super(message);
    this.name = 'AskAiError';
    this.code = code;
    this.status = options.status || 0;
    this.retryable = options.retryable !== false;
  }
}

/**
 * 将包含 [1][2] 引用编号的纯文本安全转为受控 HTML（先严格转义防 XSS，再高亮合法引用编号）
 * @param {string} text
 * @param {number} maxCitationIndex
 */
export function formatCitedTextHtml(text, maxCitationIndex = 0) {
  const escaped = escapeHtml(String(text ?? ''));
  if (!maxCitationIndex || maxCitationIndex < 1) return escaped;
  return escaped.replace(/\[(\d{1,2})\]/g, (match, numStr) => {
    const n = Number(numStr);
    if (Number.isInteger(n) && n >= 1 && n <= maxCitationIndex) {
      return `<button type="button" class="ai-inline-cite" data-cite-index="${n}" aria-label="查看引用来源 ${n}">[${n}]</button>`;
    }
    return match;
  });
}

function normalizeSections(rawSections) {
  const safeList = (arr) =>
    Array.isArray(arr)
      ? arr
          .filter((x) => typeof x === 'string' && x.trim())
          .map((x) => x.trim())
          .slice(0, 8)
      : [];

  return {
    facts: safeList(rawSections?.facts),
    inference: safeList(rawSections?.inference),
    advice: safeList(rawSections?.advice)
  };
}

/**
 * 调用 Cloudflare Worker POST /ask 生成基于真实公开资料的中文分析回答
 * @param {{
 *   question: string,
 *   liveItems: Array<object>,
 *   signal?: AbortSignal,
 *   timeoutMs?: number,
 *   askUrl?: string,
 *   fetchImpl?: typeof fetch
 * }} params
 */
export async function askIntelAi({
  question,
  liveItems,
  signal,
  timeoutMs = DEFAULT_ASK_TIMEOUT_MS,
  force = false,
  askUrl,
  fetchImpl = fetch
} = {}) {
  const cleanQuestion = String(question || '').replace(/\s+/g, ' ').trim();
  if (!cleanQuestion) {
    throw new AskAiError('EMPTY_QUESTION', '请输入想咨询的情报问题。', { retryable: false });
  }
  const boundedQuestion = cleanQuestion.slice(0, ASK_CLIENT_LIMITS.maxQuestionChars);

  const publicSources = selectPublicSources(liveItems, ASK_CLIENT_LIMITS.maxSources);
  if (!publicSources.length) {
    throw new AskAiError(
      'NO_PUBLIC_SOURCES',
      '当前未检索到可用的实时公开资料，为避免编造已暂停 AI 生成。',
      { retryable: true }
    );
  }

  if (signal?.aborted) {
    throw new AskAiError('ABORTED', '请求已取消。', { retryable: false });
  }

  const endpoint = resolveAskUrl(askUrl);
  // 仅在标签页内存中复用同问题、同证据的成功回答。
  const cacheKey = JSON.stringify([endpoint, boundedQuestion, publicSources]);
  const cached = recentAnswers.get(cacheKey);
  if (!force && fetchImpl === fetch && cached && Date.now() - cached.at < ANSWER_TTL) {
    return { ...cached.answer, fromCache: true };
  }
  const controller = new AbortController();
  let timedOut = false;

  const onExternalAbort = () => controller.abort();
  if (signal) {
    signal.addEventListener('abort', onExternalAbort, { once: true });
  }

  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, Math.max(50, Number(timeoutMs) || DEFAULT_ASK_TIMEOUT_MS));

  const payload = {
    question: boundedQuestion,
    sources: publicSources.map(({ id, title, source, publishedAt, url, snippet }) => ({
      id,
      title,
      source,
      publishedAt,
      url,
      snippet
    }))
  };

  let res;
  try {
    res = await fetchImpl(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json'
      },
      body: JSON.stringify(payload),
      signal: controller.signal
    });
  } catch (err) {
    if (timedOut) {
      throw new AskAiError('TIMEOUT', 'AI 响应超时，请稍后重试。', { retryable: true });
    }
    if (signal?.aborted || err?.name === 'AbortError') {
      throw new AskAiError('ABORTED', '请求已取消。', { retryable: false });
    }
    throw new AskAiError('NETWORK_ERROR', '网络连接异常，无法连接 AI 问情报服务，请稍后重试。', {
      retryable: true
    });
  } finally {
    clearTimeout(timer);
    if (signal) {
      signal.removeEventListener('abort', onExternalAbort);
    }
  }

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    const serverMsg = typeof data?.error?.message === 'string' && data.error.message.trim() ? data.error.message.trim() : '';
    if (res.status === 429) {
      throw new AskAiError('RATE_LIMITED', serverMsg || '请求过于频繁，请稍后再试。', {
        status: 429,
        retryable: true
      });
    }
    if (res.status === 403) {
      throw new AskAiError('FORBIDDEN', serverMsg || '当前访问来源未获接口授权。', {
        status: 403,
        retryable: false
      });
    }
    if (res.status === 400 || res.status === 413 || res.status === 422) {
      throw new AskAiError('INVALID_REQUEST', serverMsg || '提问内容或资料不符合要求，请调整后重试。', {
        status: res.status,
        retryable: false
      });
    }
    throw new AskAiError('UPSTREAM_ERROR', serverMsg || 'AI 服务暂时不可用，请稍后重试。', {
      status: res.status,
      retryable: true
    });
  }

  if (!data || data.ok !== true || typeof data.answer !== 'string' || !data.answer.trim()) {
    throw new AskAiError('INVALID_RESPONSE', 'AI 返回内容格式异常，请稍后重试。', { retryable: true });
  }

  const sections = normalizeSections(data.sections);
  const citedSet = new Set(
    Array.isArray(data.citedIndices)
      ? data.citedIndices
          .map((n) => Number(n))
          .filter((n) => Number.isInteger(n) && n >= 1 && n <= publicSources.length)
      : []
  );

  // 来源列表始终以本地校验过的真实公开资料为准，防止不可信链接注入
  const citations = publicSources.map((src, idx) => ({
    index: idx + 1,
    id: src.id,
    reportId: src.reportId,
    title: src.title,
    source: src.source,
    sourceTier: src.sourceTier,
    sourceTierLabel: src.sourceTierLabel,
    publishedAt: src.publishedAt,
    url: src.url,
    cited: citedSet.has(idx + 1)
  }));

  const answer = {
    question: boundedQuestion,
    model: typeof data.model === 'string' ? data.model : '',
    answer: data.answer.trim(),
    sections,
    citations,
    citedIndices: Array.from(citedSet).sort((a, b) => a - b),
    disclaimer:
      typeof data.disclaimer === 'string' && data.disclaimer.trim()
        ? data.disclaimer.trim()
        : '回答仅基于本次实时公开资料生成，已区分事实、推断与建议，请点击来源核验原文。'
  };
  if (fetchImpl === fetch && !signal?.aborted) {
    recentAnswers.delete(cacheKey);
    recentAnswers.set(cacheKey, { answer, at: Date.now() });
    if (recentAnswers.size > 8) recentAnswers.delete(recentAnswers.keys().next().value);
  }
  return answer;
}
