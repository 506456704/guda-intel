/**
 * 资讯本地封面匹配服务（纯本地静态资源，不依赖任何外部图片服务）
 *
 * 匹配顺序：
 * 1. 标题明确主题关键词（明确主题优先于宽泛 AI / 通用科技）
 * 2. 标题宽泛 AI / 通用科技关键词
 * 3. 分类兜底
 * 4. 未命中时按标题稳定散列选择通用图
 */

const MEDIA_PREFIX = 'assets/media/';

export const NEWS_COVER_ASSETS = Object.freeze({
  chip: `${MEDIA_PREFIX}chip-photo.jpg`,
  server: `${MEDIA_PREFIX}server-thumb.jpg`,
  datacenter: `${MEDIA_PREFIX}topic_cover_datacenter.png`,
  markets: 'assets/extracted/img_d4c2b9735901.jpg',
  energy: 'assets/media/energy.svg',
  vehicles: 'assets/extracted/img_82b2f0f2ce64.jpg',
  policy: 'assets/extracted/img_57af751788d4.jpg',
  research: 'assets/extracted/img_f2dbafff3d4c.jpg',
  world: 'assets/extracted/img_c42c43f2570d.jpg',
  technology: 'assets/extracted/img_1adcfece5872.jpg'
});

export const GENERAL_NEWS_COVERS = Object.freeze([
  NEWS_COVER_ASSETS.technology,
  NEWS_COVER_ASSETS.world,
  NEWS_COVER_ASSETS.markets,
  NEWS_COVER_ASSETS.research
]);

const SPECIFIC_TITLE_RULES = Object.freeze([
  { cover: NEWS_COVER_ASSETS.vehicles, pattern: /汽车|新车|车企|乘用车|electric vehicles?|automotive/i },
  { cover: NEWS_COVER_ASSETS.policy, pattern: /工信部|工业和信息化部|党组|国务院|部委|会议精神/ },
  {
    cover: NEWS_COVER_ASSETS.datacenter,
    pattern:
      /\b(?:data\s*cent(?:er|re)s?|hyperscal(?:er|e)s?|liquid\s*cool(?:ing|ed)|immersion\s*cool(?:ing|ed)|colocation|supercomput(?:er|ing)|ai\s*factor(?:y|ies)|compute\s*clusters?|server\s*farms?)\b|数据中心|智算中心|算力中心|超算中心|超算|液冷|浸没式冷却|机房|算力集群/i
  },
  {
    cover: NEWS_COVER_ASSETS.research,
    pattern:
      /\b(?:arxiv|preprints?|benchmarks?|peer[\s-]reviewed|research\s+papers?|scientific\s+stud(?:y|ies)|clinical\s*trials?|biotech|pharma(?:ceuticals?)?|genomics?|genome|crispr|vaccines?|therap(?:y|ies)|therapeutics|drug\s*discovery|quantum\s*comput(?:ing|er)|astronom(?:y|ical)|telescopes?|research\s+labs?|national\s+labs?|laborator(?:y|ies))\b|论文|预印本|科研|学术|实验室|基准测试|评测集|临床试验|生物医药|创新药|基因编辑|靶向药|疗法|疫苗|抗癌|量子计算|科学发现|研究成果|研报/i
  },
  {
    cover: NEWS_COVER_ASSETS.energy,
    pattern:
      /\b(?:energy|renewables?|solar|photovoltaic|wind\s*(?:power|farms?|turbines?)|nuclear\s*(?:power|plants?|reactors?|energy)|smrs?|batter(?:y|ies)|lithium|solid[\s-]state\s*batter(?:y|ies)|evs?|electric\s*vehicles?|charging\s*(?:stations?|networks?)|power\s*grids?|grid\s*storage|electricity|oil\s*prices?|crude\s*oil|opec|natural\s*gas|lng|hydrogen|carbon\s*emissions?|decarbonization|climate\s*change|clean\s*tech)\b|新能源|电池|锂电|固态电池|储能|光伏|风电|核电|水电|电网|电力|特高压|充电桩|电动车|新能源汽车|氢能|原油|石油|天然气|煤炭|碳中和|碳排放|减排|气候变化|太阳能/i
  },
  {
    cover: NEWS_COVER_ASSETS.chip,
    pattern:
      /\b(?:semiconductors?|microchips?|chips?|chipsets?|chipmakers?|wafers?|lithography|euv|foundr(?:y|ies)|fabless|cowos|hbm\d*|dram|nand|gddr\d*|gpus?|tpus?|npus?|asics?|fpgas?|socs?|cpus?|silicon|transistors?|tsmc|asml|blackwell|hopper|rubin|gb200|gb300|h100|h200|b200)\b|半导体|芯片|晶圆|光刻|代工|流片|封装|集成电路|显存|处理器|微电子|台积电|阿斯麦|中芯国际/i
  },
  {
    cover: NEWS_COVER_ASSETS.server,
    pattern:
      /\b(?:servers?|server\s*racks?|gpu\s*racks?|compute\s*racks?|rack[\s-]scale|network\s*switch(?:es)?|ethernet\s*switch(?:es)?|data\s*center\s*switch(?:es)?|optical\s*transceivers?|interconnects?|infiniband|networking\s*hardware|storage\s*arrays?|nvme|mainframes?|bare[\s-]metal|cloud\s*infrastructure|edge\s*nodes?)\b|服务器|机柜|机架|交换机|光模块|高速互联|存储阵列|网络设备|云基础设施|算力节点/i
  },
  {
    cover: NEWS_COVER_ASSETS.markets,
    pattern:
      /\b(?:stocks|stock\s*(?:market|prices?|exchange|index|rally|surge|jumps?|falls?|drops?|slumps?|gains?)|equit(?:y|ies)|wall\s*street|nasdaq|s&p\s*500|dow\s*jones|nikkei|hang\s*seng|bonds?|treasur(?:y|ies)|yields?|forex|currencies?|ipos?|earnings|revenues?|profits?|valuations?|market\s*cap|m&a|acquisitions?|mergers?|fundraising|raises?\s+\$\d+[\w.]*|venture\s*capital|series\s*[a-f]|federal\s*reserve|the\s+fed|fed\s+(?:chair|rates?|cuts?|hikes?|policy|meeting)|ecb|boj|pboc|central\s*banks?|interest\s*rates?|rate\s*(?:cut|hike)s?|inflation|cpi|ppi|gdp|pmi|payrolls?|unemployment|recession|macroeconom(?:y|ic)|commodit(?:y|ies)|gold\s*prices?|etfs?|bitcoin|crypto(?:currency|currencies)?)\b|股市|美股|A股|港股|股价|市值|财报|营收|净利润|估值|融资|并购|上市|IPO|债券|美债|收益率|汇率|人民币|美元|美联储|央行|降息|加息|利率|通胀|通缩|物价|统计局|国民经济|宏观经济|消费数据|社零|期货|黄金|大宗商品|ETF|基金|华尔街|纳斯达克|标普/i
  },
  {
    cover: NEWS_COVER_ASSETS.world,
    pattern:
      /\b(?:geopolitics?|geopolitical|diplomacy|diplomatic|summits?|treat(?:y|ies)|tariffs?|sanctions?|export\s*controls?|trade\s*wars?|embarg(?:o|oes)|elections?|parliament|congress|senate|white\s*house|european\s*union|eu\s+(?:commission|regulation|act|law|rules?)|united\s*nations|nato|g7|g20|brics|foreign\s*policy|antitrust|regulations?|regulatory|legislation|bilateral|shipping\s*lanes?|red\s*sea|global\s*trade|customs\s*duties)\b|地缘|外交|峰会|关税|制裁|出口管制|贸易战|贸易摩擦|大选|议会|国会|白宫|欧盟|联合国|北约|反垄断|监管法案|政策法规|外交政策|全球贸易|跨境监管|国际局势|出海合规|航运/i
  }
]);

const BROAD_TITLE_RULES = Object.freeze([
  {
    cover: NEWS_COVER_ASSETS.technology,
    pattern:
      /\b(?:ai|artificial\s*intelligence|llms?|gpt(?:-\d[\w.-]*)?|claude|gemini|openai|anthropic|deepmind|deepseek|mistral|llama|copilot|ai\s*agents?|agentic|ai\s*models?|foundation\s*models?|language\s*models?|multimodal|generative\s*ai|aigc|robotics?|humanoids?|autonomous\s*driving|self[\s-]driving|software|saas|open[\s-]source|github|developers?|programming|coding|cybersecurity|smartphones?|wearables?|tech|technology|cloud\s*computing)\b|人工智能|大模型|生成式|智能体|多模态|算力|推理|算法|机器人|具身智能|自动驾驶|软件|开源|开发者|编程|网络安全|消费电子|智能手机|互联网|科技/i
  }
]);

const CATEGORY_RULES = Object.freeze([
  {
    cover: NEWS_COVER_ASSETS.datacenter,
    pattern: /数据中心|智算中心|算力中心|超算|液冷|data\s*cent(?:er|re)|datacenter/i
  },
  {
    cover: NEWS_COVER_ASSETS.chip,
    pattern: /半导体|芯片|晶圆|硬件|semiconductor|chip|hardware/i
  },
  {
    cover: NEWS_COVER_ASSETS.server,
    pattern: /服务器|机柜|网络设备|云基础设施|server|infra/i
  },
  {
    cover: NEWS_COVER_ASSETS.energy,
    pattern: /新能源|能源|电力|电池|光伏|碳|汽车|energy|\bev\b|battery|power|climate/i
  },
  {
    cover: NEWS_COVER_ASSETS.research,
    pattern: /科研|科学|学术|论文|预印本|生物医药|医药|医疗|研报|research|science|biotech|health|preprint/i
  },
  {
    cover: NEWS_COVER_ASSETS.world,
    pattern: /国际|地缘|外交|政策|监管|时政|全球局势|world|geopolitics|policy|politics/i
  },
  {
    cover: NEWS_COVER_ASSETS.markets,
    pattern: /全球宏观|宏观|财经|金融|市场|股市|商业|投资|消费|出海|economy|macro|finance|markets?|business/i
  },
  {
    cover: NEWS_COVER_ASSETS.technology,
    pattern: /\bai\b|人工智能|科技|大模型|算力|软件|互联网|开发|tech|technology|software/i
  }
]);

function normalizeText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function matchRules(text, rules) {
  if (!text) return '';
  for (const rule of rules) {
    if (rule.pattern.test(text)) return rule.cover;
  }
  return '';
}

function hashTitle(title) {
  const normalized = title.trim().toLowerCase();
  let hash = 0x811c9dc5;
  for (let i = 0; i < normalized.length; i += 1) {
    hash ^= normalized.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

/**
 * 根据资讯条目返回对应的本地封面路径（assets/…）
 * @param {object|string|null|undefined} item
 * @returns {string}
 */
export function pickNewsCover(item) {
  const record = typeof item === 'string' ? { title: item } : item && typeof item === 'object' ? item : {};
  const title = normalizeText(record.title || record.headline || record.shortTitle || record.name);

  const specificCover = matchRules(title, SPECIFIC_TITLE_RULES);
  if (specificCover) return specificCover;

  if (record.sourceTier === 'preprint' || /hugging face|HF 官方/i.test(record.shortSource)) return NEWS_COVER_ASSETS.research;
  if (/github/i.test(record.shortSource)) return NEWS_COVER_ASSETS.server;
  if (/deepmind/i.test(record.shortSource)) return NEWS_COVER_ASSETS.datacenter;

  const broadCover = matchRules(title, BROAD_TITLE_RULES);
  if (broadCover) return broadCover;

  const categoryCandidates = [record.category, record.topic, record.section, record.sector]
    .map(normalizeText)
    .filter(Boolean);

  for (const category of categoryCandidates) {
    const categoryCover = matchRules(category, CATEGORY_RULES);
    if (categoryCover) return categoryCover;
  }

  const index = hashTitle(title) % GENERAL_NEWS_COVERS.length;
  return GENERAL_NEWS_COVERS[index];
}
