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
const DEFAULT_AUTHORITY_FEED_URL = './authority-feed.json';
const memoryCache = new Map();
const homeFeedCache = new Map();
let authorityFeedCache = null;

export const SOURCE_TIER_LABELS = Object.freeze({
  official: '官方发布',
  preprint: '预印本',
  media: '媒体',
  community: '社区线索'
});

export const TIER_PRIORITY = Object.freeze({
  official: 4,
  preprint: 3,
  media: 2,
  community: 1
});

const TRACKING_QUERY_PARAMS = new Set([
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

const HOME_CATEGORY_QUERY = {
  'AI 算力': { zh: 'AI 算力', en: 'AI GPU LLM' },
  '半导体': { zh: '半导体 芯片', en: 'semiconductor chip' },
  '新能源': { zh: '新能源 电池', en: 'EV battery solar' },
  '全球宏观': { zh: '美联储 央行', en: 'economy inflation Fed' }
};

const HOME_CATEGORY_AUTHORITY_PATTERNS = {
  'AI 算力': /\b(ai|llm|gpt|claude|gemini|openai|anthropic|deepmind|model|agent|reasoning|inference|gpu|compute|huggingface|arxiv|copilot|github)\b|人工智能|大模型|算力|智能体|模型|推理/i,
  '半导体': /\b(chip|semiconductor|gpu|tpu|npu|cuda|silicon|hardware|wafer|nvidia|tsmc|amd|intel|asic|fpga)\b|芯片|半导体|集成电路|晶圆|封装|光刻/i,
  '新能源': /\b(energy|battery|solar|wind|ev|electric|power|grid|carbon|climate|clean)\b|新能源|电池|光伏|风电|电力|能源|汽车|煤炭|原油|天然气/i,
  '全球宏观': /\b(economy|economic|macro|inflation|cpi|ppi|gdp|fed|bank|trade|tariff|export|import|policy|stats|statistics|employment)\b|统计局|国民经济|CPI|PPI|GDP|工业|消费|投资|就业|物价|宏观|央行|美联储|通胀|PMI|外贸/i
};

const ZH_TO_EN_HINT = [
  ['英伟达', 'NVIDIA'],
  ['台积电', 'TSMC'],
  ['特斯拉', 'Tesla'],
  ['苹果', 'Apple'],
  ['微软', 'Microsoft'],
  ['谷歌', 'Google'],
  ['亚马逊', 'Amazon'],
  ['华为', 'Huawei'],
  ['阿里', 'Alibaba'],
  ['腾讯', 'Tencent'],
  ['字节', 'ByteDance'],
  ['美联储', 'Fed'],
  ['央行', 'PBOC'],
  ['人工智能', 'AI'],
  ['大模型', 'LLM'],
  ['半导体', 'semiconductor'],
  ['算力', 'AI GPU'],
  ['芯片', 'chip'],
  ['液冷', 'liquid cooling'],
  ['光模块', 'optical transceiver'],
  ['新能源', 'EV'],
  ['降息', 'rate cut'],
  ['关税', 'tariff'],
  ['开源', 'open source'],
  ['论文', 'paper'],
  ['智能体', 'agent'],
  ['推理', 'reasoning'],
  ['安全', 'safety'],
  ['编程', 'code'],
  ['模型', 'model'],
  ['统计局', '国家统计局']
];

const ZH_QUESTION_PHRASES = [
  '请帮我分析一下',
  '帮我分析一下',
  '帮我总结一下',
  '帮我查一下',
  '请问一下',
  '我想知道',
  '介绍一下',
  '分析一下',
  '总结一下',
  '有什么最新进展',
  '有什么新进展',
  '有什么最新消息',
  '有什么新动向',
  '有什么影响',
  '是什么原因',
  '怎么看待',
  '怎么样',
  '为什么',
  '会不会',
  '能不能',
  '有没有',
  '是不是',
  '有哪些',
  '有什么',
  '是什么',
  '怎么看',
  '如何看',
  '请问',
  '帮我',
  '告诉我',
  '最新进展',
  '最新消息',
  '最新动态',
  '近期动态',
  '什么情况',
  '是否',
  '如何',
  '怎么',
  '最近',
  '近期',
  '目前',
  '现在',
  '今年',
  '明年',
  '近期',
  '关于',
  '以及',
  '还会',
  '依然',
  '已经',
  '正在',
  '可能',
  '需要',
  '影响',
  '进展',
  '消息',
  '动态',
  '情况',
  '趋势',
  '吗',
  '呢',
  '吧',
  '啊',
  '呀'
];

const EN_STOP_WORDS = new Set([
  'what', 'why', 'how', 'when', 'where', 'who', 'which', 'is', 'are', 'was', 'were',
  'will', 'would', 'should', 'could', 'can', 'do', 'does', 'did', 'has', 'have', 'had',
  'the', 'a', 'an', 'of', 'in', 'on', 'at', 'to', 'for', 'for', 'with', 'about', 'from',
  'by', 'and', 'or', 'as', 'it', 'its', 'this', 'that', 'these', 'those', 'be', 'been',
  'latest', 'recent', 'news', 'today', 'now', 'currently', 'tell', 'me', 'please', 'explain'
]);

const ZH_PARTICLE_RE = /(?:的|了|在|对|和|与|把|被|向|给|从|到|上|中|里|吗|呢|吧|啊|呀)+/g;

function detectNaturalLanguage(raw) {
  const s = String(raw || '').trim();
  if (!s) return false;
  if (/[？?！!。，,；;]/.test(s)) return true;
  if (
    /(请问|帮我|我想知道|为什么|怎么|如何|是否|会不会|能不能|有没有|是不是|有什么|有哪些|是什么|最新进展|最新消息|怎么看|影响|吗$|呢$)/.test(
      s
    )
  ) {
    return true;
  }
  if (/^(what|why|how|when|where|who|is|are|will|does|do|can|could|should|tell me|explain)\b/i.test(s)) {
    return true;
  }
  const compactLen = s.replace(/\s+/g, '').length;
  return compactLen >= 14;
}

/**
 * 为实时公开资讯检索提炼关键词，兼顾普通短词与自然语言提问
 * @param {string} rawQuery
 */
export function buildSearchQueryPlan(rawQuery) {
  const original = String(rawQuery || '').replace(/\s+/g, ' ').trim();
  if (!original) {
    return {
      original: '',
      isNaturalLanguage: false,
      zhQuery: '',
      enQuery: '',
      fallbackQuery: '',
      keywords: []
    };
  }

  const isNaturalLanguage = detectNaturalLanguage(original);
  const enHints = [];
  for (const [zh, en] of ZH_TO_EN_HINT) {
    if (original.includes(zh) && !enHints.includes(en)) {
      enHints.push(en);
    }
  }

  if (!isNaturalLanguage) {
    const hasLatin = /[A-Za-z]{2,}/.test(original);
    const enQuery = hasLatin ? original : enHints.length ? enHints.slice(0, 2).join(' ') : original;
    const rawParts = original.split(/\s+/).filter(Boolean);
    const fallbackQuery = rawParts.length > 1 ? rawParts[0] : '';
    return {
      original,
      isNaturalLanguage: false,
      zhQuery: original,
      enQuery,
      fallbackQuery,
      keywords: rawParts
    };
  }

  // 自然语言问题：先剥离标点与常见问答停用短语，保留实体与核心主题词
  let cleaned = original.replace(/[？?！!，,。、；;：“”"'`（）()【】[\]《》<>·—\-]+/g, ' ');
  for (const phrase of ZH_QUESTION_PHRASES) {
    cleaned = cleaned.split(phrase).join(' ');
  }

  const tokens = [];
  const seen = new Set();
  const pushToken = (tok) => {
    const t = String(tok || '').trim();
    if (!t) return;
    const key = t.toLowerCase();
    if (seen.has(key)) return;
    if (/^[A-Za-z]+$/.test(t) && (t.length < 2 || EN_STOP_WORDS.has(key))) return;
    if (/^[\u4e00-\u9fa5]$/.test(t)) return;
    seen.add(key);
    tokens.push(t);
  };

  // 先提取英文/数字专有词（如 AI、NVIDIA、CoWoS、HBM4、GPT-5、FSD）
  const latinMatches = original.match(/[A-Za-z][A-Za-z0-9.+_-]{1,24}/g) || [];
  const latinTokens = [];
  for (const m of latinMatches) {
    const low = m.toLowerCase();
    if (!EN_STOP_WORDS.has(low) && !latinTokens.some((x) => x.toLowerCase() === low)) {
      latinTokens.push(m);
    }
  }

  // 再从清洗后的片段中切分中英文词块
  const roughParts = cleaned.split(/\s+/).filter(Boolean);
  for (const part of roughParts) {
    // 拆分中英混排段（例如 "AI算力芯片" -> "AI", "算力芯片"）
    const subParts = part.match(/[A-Za-z][A-Za-z0-9.+_-]*|[\u4e00-\u9fa5]+|\d{4}/g) || [part];
    for (const sp of subParts) {
      if (/^[\u4e00-\u9fa5]+$/.test(sp)) {
        const stripped = sp.replace(ZH_PARTICLE_RE, ' ').trim();
        for (const piece of stripped.split(/\s+/).filter(Boolean)) {
          if (piece.length >= 2) {
            pushToken(piece.length > 8 ? piece.slice(0, 8) : piece);
          }
        }
      } else {
        pushToken(sp);
      }
    }
  }

  // 如果清洗过度导致空关键词，回退截取原句前段去标点文本
  if (!tokens.length) {
    const safeRaw = original.replace(/[？?！!，,。、；;：“”"'（）()]+/g, ' ').trim();
    pushToken(safeRaw.slice(0, 12));
  }

  const zhKeywords = tokens.slice(0, 3);
  const zhQuery = zhKeywords.join(' ').trim() || original.slice(0, 16);

  const enCombined = [...latinTokens];
  for (const hint of enHints) {
    if (!enCombined.some((x) => x.toLowerCase() === hint.toLowerCase())) {
      enCombined.push(hint);
    }
  }
  const enQuery = enCombined.length ? enCombined.slice(0, 3).join(' ') : zhQuery;
  const fallbackQuery = zhKeywords[0] && zhKeywords[0] !== zhQuery ? zhKeywords[0] : '';

  return {
    original,
    isNaturalLanguage: true,
    zhQuery,
    enQuery,
    fallbackQuery,
    keywords: zhKeywords
  };
}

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

function sanitizeHttpUrl(rawUrl, { requireHttps = false } = {}) {
  const s = String(rawUrl || '').trim();
  if (!s || /[\r\n\t\u0000-\u001F]/.test(s)) return '';
  try {
    const parsed = new URL(s);
    if (requireHttps) {
      if (parsed.protocol !== 'https:') return '';
    } else if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return '';
    }
    // 清理华尔街见闻自带的高亮 query 参数，保持链接简洁
    if (parsed.hostname.endsWith('wallstreetcn.com') && parsed.searchParams.has('keyword')) {
      parsed.searchParams.delete('keyword');
    }
    return parsed.toString();
  } catch {
    return '';
  }
}

/**
 * 规范化原文 URL，用于跨平台/多源严格去重（相同原文链接只算一个原件）
 */
export function normalizeCanonicalUrl(rawUrl) {
  const s = String(rawUrl || '').trim();
  if (!s) return '';
  try {
    const parsed = new URL(s);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '';
    parsed.protocol = 'https:';
    parsed.hash = '';

    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    let pathname = parsed.pathname || '/';
    if (host === 'arxiv.org') {
      const m = pathname.match(/^\/(?:abs|pdf)\/([0-9]{4}\.[0-9]{4,5}|[a-z-]+\/[0-9]{7})(?:v\d+)?(?:\.pdf)?$/i);
      if (m) pathname = `/abs/${m[1].toLowerCase()}`;
    }
    if (pathname.length > 1) {
      pathname = pathname.replace(/\/+$/, '');
    }

    const kept = [];
    for (const [k, v] of parsed.searchParams.entries()) {
      const low = k.toLowerCase();
      if (low.startsWith('utm_') || TRACKING_QUERY_PARAMS.has(low)) continue;
      kept.push([k, v]);
    }
    kept.sort((a, b) => (a[0] === b[0] ? a[1].localeCompare(b[1]) : a[0].localeCompare(b[0])));
    const search = kept.length
      ? `?${kept.map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`).join('&')}`
      : '';
    return `https://${host}${pathname}${search}`;
  } catch {
    return '';
  }
}

export function normalizeStrictTitle(rawTitle) {
  return String(rawTitle || '')
    .normalize('NFKC')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function resolveTier(rawTier) {
  const key = String(rawTier || '').trim().toLowerCase();
  if (key in SOURCE_TIER_LABELS) return key;
  return 'community';
}

export function getTierPriority(tier) {
  return TIER_PRIORITY[resolveTier(tier)] || 1;
}

function extractHost(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

function parsePublishedMeta(rawVal) {
  if (rawVal === null || rawVal === undefined || rawVal === '') {
    return { publishedAt: null, publishedAtRaw: null, isDateOnly: false };
  }
  if (typeof rawVal === 'number') {
    if (!Number.isFinite(rawVal) || rawVal <= 0) {
      return { publishedAt: null, publishedAtRaw: null, isDateOnly: false };
    }
    return { publishedAt: rawVal, publishedAtRaw: new Date(rawVal).toISOString(), isDateOnly: false };
  }
  const text = String(rawVal).trim();
  if (!text) return { publishedAt: null, publishedAtRaw: null, isDateOnly: false };
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    const ms = Date.parse(`${text}T00:00:00Z`);
    if (Number.isNaN(ms)) return { publishedAt: null, publishedAtRaw: null, isDateOnly: false };
    return { publishedAt: ms, publishedAtRaw: text, isDateOnly: true };
  }
  const ms = Date.parse(text);
  if (Number.isNaN(ms)) return { publishedAt: null, publishedAtRaw: null, isDateOnly: false };
  return { publishedAt: ms, publishedAtRaw: text, isDateOnly: false };
}

export function formatRelativeTime(timestampMs, { rawDate = null, isDateOnly = false } = {}) {
  if (isDateOnly && rawDate) return String(rawDate);
  const ts = Number(timestampMs);
  if (!ts || Number.isNaN(ts)) return '未标明发布时间';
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

export function formatCollectedTime(isoOrMs) {
  if (!isoOrMs) return '尚未采集';
  const ts = typeof isoOrMs === 'number' ? isoOrMs : Date.parse(isoOrMs);
  if (!ts || Number.isNaN(ts)) return '尚未采集';
  const d = new Date(ts);
  const pad = (n) => String(n).padStart(2, '0');
  const now = new Date();
  const mdhm = `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  return d.getFullYear() === now.getFullYear() ? mdhm : `${d.getFullYear()}-${mdhm}`;
}

async function fetchJsonWithTimeout(url, timeoutMs = REQUEST_TIMEOUT_MS, fetchImpl = fetch) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchImpl(url, {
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

export function buildReportRecord(base) {
  const host = extractHost(base.sourceUrl);
  const tier = resolveTier(base.sourceTier || base.tier);
  const tierLabel = SOURCE_TIER_LABELS[tier];
  const isAuthority = Boolean(base.isAuthorityFeed);
  const pub = parsePublishedMeta(base.publishedAtRaw ?? base.publishedAt);
  const timeLabel = formatRelativeTime(pub.publishedAt, {
    rawDate: pub.publishedAtRaw,
    isDateOnly: pub.isDateOnly
  });
  const canonicalUrl = base.canonicalUrl || normalizeCanonicalUrl(base.sourceUrl);
  const sourceName = String(base.sourceName || host || '公开信源').trim();
  const shortSource = String(base.shortSource || sourceName).trim();
  const rawExcerpt = typeof base.excerpt === 'string' ? stripHtml(base.excerpt).trim() : '';
  const summaryText = rawExcerpt
    ? rawExcerpt
    : isAuthority
      ? `${sourceName}（${tierLabel}）公开发布条目，不转载正文，请点击直达原文查看完整内容。${base.stale ? '（当前展示上次采集缓存）' : ''}`
      : base.summary || base.title;
  const collectedLabel = base.fetchedAt ? formatCollectedTime(base.fetchedAt) : '';

  return {
    id: base.id,
    isLive: true,
    isAuthorityFeed: isAuthority,
    liveProvider: base.provider,
    sourceId: base.sourceId || '',
    sourceTier: tier,
    sourceTierLabel: tierLabel,
    liveTag: base.liveTag || tierLabel,
    sourceUrl: base.sourceUrl,
    canonicalUrl,
    sourceHost: host,
    publishedAt: pub.publishedAt,
    publishedAtRaw: pub.publishedAtRaw,
    isDateOnly: pub.isDateOnly,
    fetchedAt: base.fetchedAt || null,
    lastSuccessAt: base.lastSuccessAt || null,
    stale: Boolean(base.stale),
    sameTopicSources: Array.isArray(base.sameTopicSources) ? base.sameTopicSources : [],
    title: base.title,
    shortTitle: base.title.length > 34 ? `${base.title.slice(0, 34)}…` : base.title,
    summary: summaryText,
    excerpt: rawExcerpt,
    category: base.category || base.liveTag || tierLabel,
    subCategories: [isAuthority ? '权威信源库' : '在线检索', tierLabel],
    tagLabel: tierLabel,
    badgeTop: base.badgeTop || (isAuthority ? shortSource : base.liveTag || tierLabel),
    badgeBottom: tierLabel,
    source: sourceName,
    shortSource,
    sourceCount: 1,
    timeLabel,
    rankTag: isAuthority
      ? `${tierLabel} · ${shortSource}${base.stale ? ' · 缓存' : ''}`
      : `${tierLabel} · ${base.liveTag || '公开源'}`,
    verified: false,
    isBrief: base.provider === 'wscn-live',
    isSourceDoc: true,
    isReport: base.provider === 'wscn-article',
    folderId: isAuthority ? 'authority-feed' : 'live-search',
    folderName: isAuthority ? '权威信源目录' : '公开检索归档',
    thumb: base.thumb || '',
    sourceAvatar: '',
    sourceDots: [],
    likes: base.points || 0,
    liked: false,
    favorite: false,
    readTime: '点击原文阅读全文',
    wordCount: host ? `来源 ${host}` : '公开网页原文',
    bullets: isAuthority
      ? [
          `来源站点：${sourceName}（信源分级：${tierLabel}）`,
          `发布时间：${timeLabel}${collectedLabel ? ` · 采集于 ${collectedLabel}` : ''}${base.stale ? '（上次采集缓存）' : ''}`,
          `目录仅收录标题和链接，内容未经独立核验。点击“打开原文”查看全文。`
        ]
      : [
          summaryText,
          `信源渠道：${sourceName}（${tierLabel} · 发布于 ${timeLabel}）`,
          `本条为公开检索获取的一手链接，未经 AI 二次改写，信源分级不代表事实已核验，请直达原文查证。`
        ],
    metrics: [
      { value: tierLabel, label: '信源分级' },
      { value: timeLabel, label: '发布时间' },
      { value: host || '外部原文', label: '原文站点' }
    ],
    bodySections: isAuthority
      ? [
          {
            heading: '一、原文目录信息',
            text: `标题：${base.title}。本平台仅收录公开来源标题、发布时间与原文 HTTPS 链接，不转载正文内容。`
          },
          {
            heading: '二、来源与采集说明',
            text: `该条目收录自「${sourceName}」（分级：${tierLabel}${collectedLabel ? `，采集时间：${collectedLabel}` : ''}${base.stale ? '，目录待更新' : ''}），原始地址为 ${base.sourceUrl}。官方发布或多源同题对照均不构成事实已核验结论，请点击「打开原文」阅读完整原件。`
          }
        ]
      : [
          {
            heading: '一、公开资讯原文摘录',
            text: summaryText
          },
          {
            heading: '二、溯源说明',
            text: `该情报检索自公开信源「${sourceName}」（分级：${tierLabel}），原始地址为 ${base.sourceUrl}。请点击「打开原文」查看完整内容。`
          }
        ]
  };
}

function getIndependentOriginKey(item) {
  if (!item) return '';
  const host = extractHost(item.sourceUrl);
  if (host === 'blog.github.com') return 'github.blog';
  if (host === 'wallstreetcn.com' || host.endsWith('.wallstreetcn.com')) return 'wallstreetcn.com';
  return host || item.sourceId || item.source;
}

/**
 * 1. 按规范化原文 URL 去重（跨不同平台相同链接只算一个原件，保留高优先级信源）
 * 2. 对严格同标题且来自不同独立来源的原件附加 sameTopicSources（提示“同题对照”并附对应链接，绝不标为事实已核验）
 */
export function dedupeAndAnnotateCrossCheck(items = []) {
  const byUrl = new Map();
  const orderKeys = [];

  for (const raw of items) {
    if (!raw || !raw.sourceUrl) continue;
    const key = raw.canonicalUrl || normalizeCanonicalUrl(raw.sourceUrl);
    if (!key) continue;

    const existing = byUrl.get(key);
    if (!existing) {
      byUrl.set(key, raw);
      orderKeys.push(key);
    } else {
      const curPri = getTierPriority(raw.sourceTier);
      const prevPri = getTierPriority(existing.sourceTier);
      const preferNew =
        curPri > prevPri ||
        (curPri === prevPri && raw.isAuthorityFeed && !existing.isAuthorityFeed) ||
        (curPri === prevPri && Boolean(raw.publishedAt) && !existing.publishedAt);
      if (preferNew) {
        byUrl.set(key, raw);
      }
    }
  }

  const deduped = orderKeys.map((k) => ({ ...byUrl.get(k), sourceCount: 1, sameTopicSources: [] }));

  // 严格同标题分组（仅针对规范化后长度 >= 6 的标题，避免短词误合并）
  const titleGroups = new Map();
  for (const item of deduped) {
    const tKey = normalizeStrictTitle(item.title);
    if (tKey.length < 6) continue;
    if (!titleGroups.has(tKey)) titleGroups.set(tKey, []);
    titleGroups.get(tKey).push(item);
  }

  for (const group of titleGroups.values()) {
    if (group.length < 2) continue;
    const distinctOrigins = new Set(group.map(getIndependentOriginKey).filter(Boolean));
    if (distinctOrigins.size < 2) continue;

    for (const item of group) {
      const selfOrigin = getIndependentOriginKey(item);
      const selfUrl = item.canonicalUrl || normalizeCanonicalUrl(item.sourceUrl);
      const seenPeers = new Set();
      const peers = [];
      for (const other of group) {
        const otherOrigin = getIndependentOriginKey(other);
        const otherUrl = other.canonicalUrl || normalizeCanonicalUrl(other.sourceUrl);
        if (!otherOrigin || otherOrigin === selfOrigin || otherUrl === selfUrl) continue;
        if (seenPeers.has(otherOrigin)) continue;
        seenPeers.add(otherOrigin);
        peers.push({
          sourceName: other.shortSource || other.source,
          fullSourceName: other.source,
          tier: other.sourceTier,
          tierLabel: other.sourceTierLabel,
          url: other.sourceUrl,
          host: other.sourceHost,
          title: other.title
        });
      }
      peers.sort((a, b) => getTierPriority(b.tier) - getTierPriority(a.tier));
      item.sameTopicSources = peers;
    }
  }

  return deduped;
}

/**
 * 读取本地静态收录的权威信源库 public/authority-feed.json（零费用、无后端）
 */
export async function fetchAuthorityFeed({
  force = false,
  fetchImpl = fetch,
  url = DEFAULT_AUTHORITY_FEED_URL
} = {}) {
  const isDefault = fetchImpl === fetch && url === DEFAULT_AUTHORITY_FEED_URL;
  if (!force && isDefault && authorityFeedCache && Date.now() - authorityFeedCache.loadedAt < CACHE_TTL_MS) {
    return { ...authorityFeedCache, fromCache: true };
  }

  try {
    const data = await fetchJsonWithTimeout(url, REQUEST_TIMEOUT_MS, fetchImpl);
    if (!data || !Array.isArray(data.sources)) {
      return {
        available: false,
        generatedAt: null,
        summary: { totalSources: 0, okSources: 0, staleSources: 0, failedSources: 0, totalItems: 0 },
        sources: [],
        items: [],
        loadedAt: Date.now(),
        fromCache: false,
        error: '权威信源目录格式不可用'
      };
    }

    const normalizedSources = [];
    const allItems = [];

    for (const src of data.sources) {
      if (!src || typeof src !== 'object' || !src.id) continue;
      const tier = resolveTier(src.tier);
      const tierLabel = SOURCE_TIER_LABELS[tier];
      const sourceName = String(src.name || src.shortName || src.id).trim();
      const shortName = String(src.shortName || sourceName).trim();
      const topics = Array.isArray(src.topics) ? src.topics : [];
      const lastUpdate = Date.parse(src.lastSuccessAt || src.fetchedAt || data.generatedAt);
      const stale = Boolean(src.stale) || src.status === 'stale' ||
        (src.status === 'ok' && Date.now() - lastUpdate > 36 * 3600_000);
      const siteUrl = sanitizeHttpUrl(src.siteUrl || '', { requireHttps: true });

      const builtItems = [];
      for (const rawItem of Array.isArray(src.items) ? src.items : []) {
        if (!rawItem || typeof rawItem !== 'object') continue;
        const title = stripHtml(rawItem.title || '');
        const safeUrl = sanitizeHttpUrl(rawItem.url || '', { requireHttps: true });
        if (!title || !safeUrl) continue;
        const record = buildReportRecord({
          id: rawItem.id || `auth-${src.id}-${builtItems.length + 1}`,
          provider: `authority-${src.id}`,
          isAuthorityFeed: true,
          sourceId: src.id,
          sourceTier: tier,
          liveTag: tierLabel,
          badgeTop: shortName,
          category: topics[0] || tierLabel,
          title,
          excerpt: typeof rawItem.excerpt === 'string' ? rawItem.excerpt : '',
          sourceUrl: safeUrl,
          canonicalUrl: rawItem.canonicalUrl || normalizeCanonicalUrl(safeUrl),
          sourceName,
          shortSource: shortName,
          publishedAtRaw: rawItem.publishedAt ?? null,
          fetchedAt: src.fetchedAt || data.generatedAt || null,
          lastSuccessAt: src.lastSuccessAt || null,
          stale
        });
        record.sourceTopics = topics;
        record.sourceLanguage = src.language || 'en';
        builtItems.push(record);
        allItems.push(record);
      }

      normalizedSources.push({
        id: src.id,
        name: sourceName,
        shortName,
        tier,
        tierLabel,
        language: src.language || 'en',
        topics,
        siteUrl,
        status: stale ? 'stale' : src.status || (builtItems.length ? 'ok' : 'error'),
        stale,
        error: src.error || null,
        fetchedAt: src.fetchedAt || data.generatedAt || null,
        lastSuccessAt: src.lastSuccessAt || null,
        itemCount: builtItems.length,
        items: builtItems
      });
    }

    normalizedSources.sort((a, b) => getTierPriority(b.tier) - getTierPriority(a.tier));

    const payload = {
      available: true,
      generatedAt: data.generatedAt || null,
      summary: {
        totalSources: normalizedSources.length,
        okSources: normalizedSources.filter((s) => s.status === 'ok').length,
        staleSources: normalizedSources.filter((s) => s.status === 'stale').length,
        failedSources: normalizedSources.filter((s) => s.status === 'error').length,
        totalItems: allItems.length
      },
      sources: normalizedSources,
      items: allItems,
      loadedAt: Date.now(),
      fromCache: false,
      error: null
    };

    if (isDefault) {
      authorityFeedCache = payload;
    }
    return payload;
  } catch (err) {
    return {
      available: false,
      generatedAt: null,
      summary: { totalSources: 0, okSources: 0, staleSources: 0, failedSources: 0, totalItems: 0 },
      sources: [],
      items: [],
      loadedAt: Date.now(),
      fromCache: false,
      error: err?.message || '权威信源目录暂未生成或读取失败'
    };
  }
}

function scoreAuthorityMatch(item, queryTokens, rawLower) {
  const titleLow = String(item.title || '').toLowerCase();
  const srcLow = `${item.source || ''} ${item.shortSource || ''} ${item.sourceHost || ''}`.toLowerCase();
  // 站点所属行业不代表每篇文章的主题。短缩写只匹配完整单词。
  const includes = (text, term) => /^[a-z]{1,3}$/.test(term)
    ? text.split(/[^a-z0-9]+/).includes(term)
    : text.includes(term);

  let score = 0;
  if (rawLower && rawLower.length >= 2) {
    if (titleLow.includes(rawLower)) score += 12;
    else if (srcLow.includes(rawLower)) score += 9;
  }

  let matchedCount = 0;
  for (const tok of queryTokens) {
    if (!tok || tok.length < 2) continue;
    const low = tok.toLowerCase();
    if (includes(titleLow, low)) {
      score += 6;
      matchedCount += 1;
    } else if (includes(srcLow, low)) {
      score += 5;
      matchedCount += 1;
    } else {
      const alias = ZH_TO_EN_HINT.find(([zh]) => zh === tok)?.[1]?.toLowerCase();
      if (!alias || !includes(titleLow, alias)) return 0;
      score += 4;
      matchedCount += 1;
    }
  }

  if (score <= 0) return 0;
  return score + matchedCount * 2;
}

function searchAuthorityItems(authorityItems, plan, rawQuery) {
  if (!Array.isArray(authorityItems) || !authorityItems.length) return [];
  const rawLower = String(rawQuery || '').trim().toLowerCase();
  const tokenSet = new Set();

  const addTokens = (str) => {
    for (const part of String(str || '').split(/[\s,，、；;？?！!]+/)) {
      const clean = part.trim();
      if (clean.length >= 2) tokenSet.add(clean);
    }
  };

  addTokens(plan.zhQuery);
  if (!tokenSet.size) addTokens(rawQuery);

  const tokens = Array.from(tokenSet);
  const scored = [];
  for (const item of authorityItems) {
    const score = scoreAuthorityMatch(item, tokens, rawLower);
    if (score > 0) {
      scored.push({ ...item, _matchScore: score });
    }
  }

  scored.sort((a, b) => {
    const tierDiff = getTierPriority(b.sourceTier) - getTierPriority(a.sourceTier);
    if (tierDiff !== 0) return tierDiff;
    if (b._matchScore !== a._matchScore) return b._matchScore - a._matchScore;
    return (b.publishedAt || 0) - (a.publishedAt || 0);
  });
  return scored;
}

async function queryWscnArticles(query, fetchImpl = fetch) {
  const url = `https://api-one-wscn.awtmt.com/apiv1/search/article?query=${encodeURIComponent(query)}&limit=8`;
  const data = await fetchJsonWithTimeout(url, REQUEST_TIMEOUT_MS, fetchImpl);
  const rawItems = data?.data?.items || [];
  const items = [];
  for (const row of rawItems) {
    const title = stripHtml(row.title);
    const sourceUrl = sanitizeHttpUrl(row.uri);
    if (!title || !sourceUrl) continue;
    const summary = stripHtml(row.content_short || row.content || row.subtitle || title);
    const author = stripHtml(row.author?.display_name || row.source_name || '');
    const ts = row.display_time ? Number(row.display_time) * 1000 : null;
    items.push(
      buildReportRecord({
        id: `live-wscn-art-${row.id}`,
        provider: 'wscn-article',
        sourceTier: 'media',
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

async function queryWscnLives(query, fetchImpl = fetch) {
  const url = `https://api-one-wscn.awtmt.com/apiv1/search/live?query=${encodeURIComponent(query)}&limit=6`;
  const data = await fetchJsonWithTimeout(url, REQUEST_TIMEOUT_MS, fetchImpl);
  const rawItems = data?.data?.items || [];
  const items = [];
  for (const row of rawItems) {
    const body = stripHtml(row.content_text || row.content || '');
    const rawTitle = stripHtml(row.title || '');
    const title = rawTitle || (body.length > 46 ? `${body.slice(0, 46)}…` : body);
    const sourceUrl = sanitizeHttpUrl(row.uri);
    if (!title || !sourceUrl) continue;
    const ts = row.display_time ? Number(row.display_time) * 1000 : null;
    items.push(
      buildReportRecord({
        id: `live-wscn-live-${row.id}`,
        provider: 'wscn-live',
        sourceTier: 'media',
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

async function queryHackerNews(query, fetchImpl = fetch) {
  const url = `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(query)}&tags=story&hitsPerPage=6`;
  const data = await fetchJsonWithTimeout(url, REQUEST_TIMEOUT_MS, fetchImpl);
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
        : null;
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
        sourceTier: 'community',
        liveTag: '社区线索',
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
 * 执行多源并行实时检索（支持普通短词与自然语言提问关键词提炼）
 * @param {string} rawQuery 用户搜索关键词或自然语言问题
 * @param {{ force?: boolean, fetchImpl?: typeof fetch }} options
 */
export async function searchLiveNews(rawQuery, options = {}) {
  const query = String(rawQuery || '').trim();
  if (!query) {
    return {
      query: '',
      effectiveQuery: '',
      searchKeywords: [],
      isNaturalLanguage: false,
      items: [],
      sources: [],
      fetchedAt: Date.now(),
      fromCache: false,
      allFailed: false
    };
  }

  const fetchImpl = typeof options.fetchImpl === 'function' ? options.fetchImpl : fetch;
  const cacheKey = query.toLowerCase();
  const cached = memoryCache.get(cacheKey);
  if (!options.force && !options.fetchImpl && cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    return { ...cached, fromCache: true };
  }

  const plan = buildSearchQueryPlan(query);

  const runRound = async (zhQ, enQ) => {
    const tasks = [
      { id: 'wscn-article', label: '见闻文章', fn: () => queryWscnArticles(zhQ, fetchImpl) },
      { id: 'wscn-live', label: '见闻快讯', fn: () => queryWscnLives(zhQ, fetchImpl) },
      { id: 'hacker-news', label: 'Hacker News', fn: () => queryHackerNews(enQ, fetchImpl) }
    ];
    const settled = await Promise.allSettled(tasks.map((t) => t.fn()));
    const roundSources = [];
    const roundItems = [];
    settled.forEach((res, idx) => {
      const task = tasks[idx];
      if (res.status === 'fulfilled') {
        roundSources.push({ id: task.id, label: task.label, status: 'ok', count: res.value.length });
        roundItems.push(...res.value);
      } else {
        roundSources.push({
          id: task.id,
          label: task.label,
          status: 'error',
          count: 0,
          error: res.reason?.message || '请求失败'
        });
      }
    });
    return { sources: roundSources, items: roundItems };
  };

  let effectiveQuery = plan.zhQuery;
  const [firstRound, authorityFeed] = await Promise.all([
    runRound(plan.zhQuery, plan.enQuery),
    fetchAuthorityFeed({
      force: Boolean(options.force),
      fetchImpl,
      url: options.authorityFeedUrl || DEFAULT_AUTHORITY_FEED_URL
    })
  ]);
  const sources = firstRound.sources.map((s) => ({ ...s }));
  const rawCollected = [...firstRound.items];
  const onlineAllFailed = sources.every((s) => s.status === 'error');

  let authorityMatched = [];
  if (authorityFeed.available && authorityFeed.items.length > 0) {
    authorityMatched = searchAuthorityItems(authorityFeed.items, plan, query);
    sources.unshift({
      id: 'authority-feed',
      label: '权威信源库',
      status: 'ok',
      kind: 'static',
      count: authorityMatched.length,
      generatedAt: authorityFeed.generatedAt,
      staleSources: authorityFeed.summary?.staleSources || 0
    });
    rawCollected.push(...authorityMatched);
  }

  let allFailed = onlineAllFailed && authorityMatched.length === 0;

  // 自然语言问题或长短语第一轮在线源命中较少时，自动用核心主实体词补查一次
  if (!onlineAllFailed && firstRound.items.length < 2 && plan.fallbackQuery && plan.fallbackQuery !== plan.zhQuery) {
    const fallbackPlan = buildSearchQueryPlan(plan.fallbackQuery);
    const secondRound = await runRound(plan.fallbackQuery, fallbackPlan.enQuery || plan.fallbackQuery);
    if (secondRound.items.length > 0) {
      effectiveQuery = plan.fallbackQuery;
      rawCollected.push(...secondRound.items);
      const offset = authorityFeed.available && authorityFeed.items.length > 0 ? 1 : 0;
      secondRound.sources.forEach((s2, idx) => {
        if (s2.status === 'ok' && sources[idx + offset]) {
          sources[idx + offset].status = 'ok';
          sources[idx + offset].count = (sources[idx + offset].count || 0) + s2.count;
        }
      });
    }
  }

  // 按规范化原文 URL 去重（跨平台相同链接只算一个原件）+ 严格同标题不同独立来源标注“同题对照”
  const deduped = dedupeAndAnnotateCrossCheck(rawCollected);

  // 排序：官方发布 > 预印本 > 媒体 > 社区线索；同分级内中文搜索优先中文源，再按匹配度与发布时间倒序
  const hasChinese = /[\u4e00-\u9fa5]/.test(query);
  deduped.sort((a, b) => {
    const tierDiff = getTierPriority(b.sourceTier) - getTierPriority(a.sourceTier);
    if (tierDiff !== 0) return tierDiff;
    if (hasChinese) {
      const aZh = a.sourceLanguage === 'zh' || /[\u4e00-\u9fa5]/.test(a.title) ? 1 : 0;
      const bZh = b.sourceLanguage === 'zh' || /[\u4e00-\u9fa5]/.test(b.title) ? 1 : 0;
      if (aZh !== bZh) return bZh - aZh;
    }
    const scoreDiff = (b._matchScore || 0) - (a._matchScore || 0);
    if (scoreDiff !== 0) return scoreDiff;
    return (b.publishedAt || 0) - (a.publishedAt || 0);
  });

  const payload = {
    query,
    effectiveQuery,
    searchKeywords: plan.keywords,
    isNaturalLanguage: plan.isNaturalLanguage,
    items: deduped,
    sources,
    authorityMeta: authorityFeed.available
      ? {
          generatedAt: authorityFeed.generatedAt,
          summary: authorityFeed.summary
        }
      : null,
    fetchedAt: Date.now(),
    fromCache: false,
    allFailed
  };

  if (!payload.allFailed && !options.fetchImpl) {
    memoryCache.set(cacheKey, payload);
  }
  return payload;
}

async function fetchWscnFlowArticles(limit = 12, fetchImpl = fetch) {
  const url = `https://api-one-wscn.awtmt.com/apiv1/content/information-flow?channel=global-channel&accept=article&limit=${limit}`;
  const data = await fetchJsonWithTimeout(url, REQUEST_TIMEOUT_MS, fetchImpl);
  const rawItems = data?.data?.items || [];
  const items = [];
  for (const entry of rawItems) {
    if (entry.resource_type !== 'article') continue;
    const row = entry.resource || {};
    const title = stripHtml(row.title);
    const sourceUrl = sanitizeHttpUrl(row.uri);
    if (!title || !sourceUrl) continue;
    const summary = stripHtml(row.content_short || row.content || row.subtitle || title);
    const author = stripHtml(row.author?.display_name || row.source_name || '');
    const ts = row.display_time ? Number(row.display_time) * 1000 : null;
    items.push(
      buildReportRecord({
        id: `live-wscn-art-${row.id}`,
        provider: 'wscn-article',
        sourceTier: 'media',
        liveTag: '中文要闻',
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

async function fetchWscnLatestLives(limit = 10, fetchImpl = fetch) {
  const url = `https://api-one-wscn.awtmt.com/apiv1/content/lives?channel=global-channel&limit=${limit}`;
  const data = await fetchJsonWithTimeout(url, REQUEST_TIMEOUT_MS, fetchImpl);
  const rawItems = data?.data?.items || [];
  const items = [];
  for (const row of rawItems) {
    const body = stripHtml(row.content_text || row.content || '');
    const rawTitle = stripHtml(row.title || '');
    const title = rawTitle || (body.length > 44 ? `${body.slice(0, 44)}…` : body);
    const sourceUrl = sanitizeHttpUrl(row.uri);
    if (!title || !sourceUrl) continue;
    const ts = row.display_time ? Number(row.display_time) * 1000 : null;
    items.push(
      buildReportRecord({
        id: `live-wscn-live-${row.id}`,
        provider: 'wscn-live',
        sourceTier: 'media',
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

async function fetchHackerNewsFrontPage(limit = 10, fetchImpl = fetch) {
  const url = `https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=${limit}`;
  const data = await fetchJsonWithTimeout(url, REQUEST_TIMEOUT_MS, fetchImpl);
  const hits = data?.hits || [];
  const items = [];
  for (const hit of hits) {
    const title = stripHtml(hit.title || '');
    const fallbackUrl = hit.objectID ? `https://news.ycombinator.com/item?id=${hit.objectID}` : '';
    const sourceUrl = sanitizeHttpUrl(hit.url || fallbackUrl);
    if (!title || !sourceUrl) continue;
    const host = extractHost(sourceUrl);
    const ts = hit.created_at_i ? Number(hit.created_at_i) * 1000 : null;
    const metaParts = [];
    if (typeof hit.points === 'number') metaParts.push(`${hit.points} 热度`);
    if (typeof hit.num_comments === 'number') metaParts.push(`${hit.num_comments} 条讨论`);
    items.push(
      buildReportRecord({
        id: `live-hn-${hit.objectID}`,
        provider: 'hacker-news',
        sourceTier: 'community',
        liveTag: '社区线索',
        title,
        summary: metaParts.length
          ? `Hacker News 首页热榜（${metaParts.join(' · ')}），原始来源 ${host || '外部站点'}。`
          : `Hacker News 首页热榜，原始来源 ${host || '外部站点'}。`,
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

function filterAuthorityByHomeCategory(items, category) {
  if (!category || category === '全部') return items;
  const matcher = HOME_CATEGORY_AUTHORITY_PATTERNS[category];
  return items.filter((item) => {
    const text = item.title || '';
    return matcher ? matcher.test(text) : text.toLowerCase().includes(category.toLowerCase());
  });
}

/**
 * 首页右侧一手信源库：官方优先 + 各来源首屏轮询均衡，随后交错混入在线源
 */
export function balanceRightTabItems(dedupedItems) {
  const authorityBuckets = new Map();
  const onlineBuckets = new Map();

  for (const item of dedupedItems) {
    if (item.isAuthorityFeed) {
      const key = item.sourceId || item.source;
      if (!authorityBuckets.has(key)) authorityBuckets.set(key, []);
      authorityBuckets.get(key).push(item);
    } else {
      const key = item.liveProvider || 'online';
      if (!onlineBuckets.has(key)) onlineBuckets.set(key, []);
      onlineBuckets.get(key).push(item);
    }
  }

  const sortBucketItems = (list) =>
    list.sort((a, b) => (b.publishedAt || 0) - (a.publishedAt || 0));

  const orderedAuthBuckets = Array.from(authorityBuckets.values())
    .map(sortBucketItems)
    .sort((a, b) => {
      const priDiff = getTierPriority(b[0]?.sourceTier) - getTierPriority(a[0]?.sourceTier);
      if (priDiff !== 0) return priDiff;
      return (b[0]?.publishedAt || 0) - (a[0]?.publishedAt || 0);
    });

  const orderedOnlineBuckets = Array.from(onlineBuckets.values())
    .map(sortBucketItems)
    .sort((a, b) => getTierPriority(b[0]?.sourceTier) - getTierPriority(a[0]?.sourceTier));

  const balanced = [];
  // 第 1 轮：每个权威源各取 1 条（官方发布排最前），确保首屏多源均衡且官方优先
  for (const bucket of orderedAuthBuckets) {
    if (bucket.length) balanced.push(bucket.shift());
  }

  // 后续轮次：其余权威源条目与在线源按轮次交错补充
  const remainingBuckets = [...orderedAuthBuckets, ...orderedOnlineBuckets].filter((b) => b.length > 0);
  let hasMore = true;
  while (hasMore) {
    hasMore = false;
    for (const bucket of remainingBuckets) {
      if (bucket.length > 0) {
        balanced.push(bucket.shift());
        hasMore = true;
      }
    }
  }
  return balanced;
}

/**
 * 拉取首页「今日简报 / 一手信源库」公开信息流
 * @param {{ tab?: 'left'|'right', category?: string, force?: boolean, fetchImpl?: typeof fetch, authorityFeedUrl?: string }} opts
 */
export async function fetchHomeFeed({
  tab = 'left',
  category = '全部',
  force = false,
  fetchImpl = fetch,
  authorityFeedUrl = DEFAULT_AUTHORITY_FEED_URL
} = {}) {
  const cat = String(category || '全部').trim();
  const side = tab === 'right' ? 'right' : 'left';
  const cacheKey = `${side}:${cat}`;
  const isDefaultFetch = fetchImpl === fetch && authorityFeedUrl === DEFAULT_AUTHORITY_FEED_URL;
  const cached = homeFeedCache.get(cacheKey);
  if (!force && isDefaultFetch && cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    return { ...cached, fromCache: true };
  }

  let tasks = [];
  if (cat === '全部') {
    if (side === 'right') {
      // 一手信源库：权威静态信源库（官方/预印本/社区）+ 原有在线公开源
      tasks = [
        { id: 'hacker-news', label: 'HN 社区', fn: () => fetchHackerNewsFrontPage(8, fetchImpl) },
        { id: 'wscn-article', label: '见闻深度', fn: () => fetchWscnFlowArticles(8, fetchImpl) }
      ];
    } else {
      // 今日简报：中文实时要闻 + 7x24 快讯
      tasks = [
        { id: 'wscn-article', label: '见闻要闻', fn: () => fetchWscnFlowArticles(14, fetchImpl) },
        { id: 'wscn-live', label: '7×24快讯', fn: () => fetchWscnLatestLives(8, fetchImpl) }
      ];
    }
  } else {
    const mapped = HOME_CATEGORY_QUERY[cat] || { zh: cat, en: cat };
    if (side === 'right') {
      tasks = [
        { id: 'hacker-news', label: 'HN 社区', fn: () => queryHackerNews(mapped.en, fetchImpl) },
        { id: 'wscn-article', label: '见闻深度', fn: () => queryWscnArticles(mapped.zh, fetchImpl) }
      ];
    } else {
      tasks = [
        { id: 'wscn-article', label: '见闻要闻', fn: () => queryWscnArticles(mapped.zh, fetchImpl) },
        { id: 'wscn-live', label: '7×24快讯', fn: () => queryWscnLives(mapped.zh, fetchImpl) }
      ];
    }
  }

  const authorityPromise =
    side === 'right'
      ? fetchAuthorityFeed({ force, fetchImpl, url: authorityFeedUrl })
      : Promise.resolve(null);

  const [settled, authorityFeed] = await Promise.all([
    Promise.allSettled(tasks.map((t) => t.fn())),
    authorityPromise
  ]);

  const sources = [];
  const collected = [];

  if (side === 'right' && authorityFeed?.available) {
    const authFiltered = filterAuthorityByHomeCategory(authorityFeed.items, cat);
    sources.push({
      id: 'authority-feed',
      label: '权威信源库',
      kind: 'static',
      status: authFiltered.length > 0 || authorityFeed.items.length > 0 ? 'ok' : 'error',
      count: authFiltered.length,
      generatedAt: authorityFeed.generatedAt,
      staleSources: authorityFeed.summary?.staleSources || 0
    });
    collected.push(...authFiltered);
  }

  settled.forEach((res, idx) => {
    const t = tasks[idx];
    if (res.status === 'fulfilled') {
      sources.push({ id: t.id, label: t.label, kind: 'online', status: 'ok', count: res.value.length });
      collected.push(...res.value);
    } else {
      sources.push({ id: t.id, label: t.label, kind: 'online', status: 'error', count: 0 });
    }
  });

  // 按规范化原文 URL 去重（跨平台同链只算 1 个原件，官方优先）+ 严格同标题同题对照
  const deduped = dedupeAndAnnotateCrossCheck(collected);

  // 分类视图下保留原站短名于 badgeTop（静态库），仅更新 category 便于关联
  if (cat !== '全部') {
    for (const item of deduped) {
      item.category = cat;
      if (!item.isAuthorityFeed) {
        item.badgeTop = cat;
      }
    }
  }

  let items = deduped;
  if (side === 'right') {
    items = balanceRightTabItems(deduped);
  } else {
    items.sort((a, b) => {
      const aArt = a.liveProvider === 'wscn-article' ? 1 : 0;
      const bArt = b.liveProvider === 'wscn-article' ? 1 : 0;
      if (aArt !== bArt) return bArt - aArt;
      return (b.publishedAt || 0) - (a.publishedAt || 0);
    });
  }

  const payload = {
    tab: side,
    category: cat,
    items,
    sources,
    authorityMeta: authorityFeed?.available
      ? {
          generatedAt: authorityFeed.generatedAt,
          summary: authorityFeed.summary
        }
      : null,
    fetchedAt: Date.now(),
    fromCache: false,
    allFailed: sources.length === 0 || sources.every((s) => s.status === 'error')
  };

  if (!payload.allFailed && items.length > 0 && isDefaultFetch) {
    homeFeedCache.set(cacheKey, payload);
  }
  return payload;
}

/**
 * 在新标签页或安卓系统浏览器打开真实原文链接
 */
export function openExternalUrl(rawUrl) {
  const safeUrl = sanitizeHttpUrl(rawUrl);
  if (!safeUrl) return false;
  const a = document.createElement('a');
  a.href = safeUrl;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  document.body.appendChild(a);
  a.click();
  a.remove();
  return true;
}
