import test from 'node:test';
import assert from 'node:assert/strict';
import {
  pickNewsCover,
  NEWS_COVER_ASSETS,
  GENERAL_NEWS_COVERS
} from '../src/services/newsCover.js';

const LOCAL_COVER_PATTERN = /^assets\/(?:media|extracted)\/[a-z0-9_.-]+\.(?:jpg|png|svg)$/i;
import { existsSync } from 'node:fs';
test('配图在本地可用', () => {
  for (const asset of Object.values(NEWS_COVER_ASSETS)) assert.ok(existsSync(new URL('../public/' + asset, import.meta.url)), asset);
});
const ALL_LOCAL_COVERS = new Set(Object.values(NEWS_COVER_ASSETS));

test('真实中英文标题关键词匹配覆盖全部本地封面素材', () => {
  const cases = [
    ['北美云厂加速部署浸没式液冷数据中心', NEWS_COVER_ASSETS.datacenter],
    ['Hyperscaler data center capacity doubles in 2026', NEWS_COVER_ASSETS.datacenter],
    ['台积电 2nm 晶圆良率提升推动旗舰芯片量产', NEWS_COVER_ASSETS.chip],
    ['TSMC expands CoWoS packaging for next-gen GPU chips', NEWS_COVER_ASSETS.chip],
    ['高速光模块与 800G 交换机拉动服务器出货增长', NEWS_COVER_ASSETS.server],
    ['Dell ships high-density server racks with optical transceivers', NEWS_COVER_ASSETS.server],
    ['美联储释放降息信号，美股三大指数集体收涨', NEWS_COVER_ASSETS.markets],
    ['Wall Street rallies as Fed rate cut bets grow after CPI cools', NEWS_COVER_ASSETS.markets],
    ['固态电池装车提速，光伏与储能装机再创新高', NEWS_COVER_ASSETS.energy],
    ['Utility firms invest in solar and grid storage for peak electricity', NEWS_COVER_ASSETS.energy],
    ['新论文提出长上下文稀疏注意力机制并在基准测试刷榜', NEWS_COVER_ASSETS.research],
    ['New arXiv preprint introduces a novel biotech clinical trial method', NEWS_COVER_ASSETS.research],
    ['欧盟敲定跨境贸易关税与反垄断监管法案细节', NEWS_COVER_ASSETS.world],
    ['European Union updates export controls and bilateral trade tariffs', NEWS_COVER_ASSETS.world],
    ['OpenAI 发布新一代大模型与开发者智能体工具', NEWS_COVER_ASSETS.technology],
    ['Anthropic launches Claude coding assistant for enterprise developers', NEWS_COVER_ASSETS.technology]
  ];

  for (const [title, expected] of cases) {
    const cover = pickNewsCover({ title });
    assert.equal(cover, expected, `标题「${title}」应匹配 ${expected}`);
    assert.match(cover, LOCAL_COVER_PATTERN);
  }
});

test('明确主题优先于宽泛 AI', () => {
  const cases = [
    ['AI 芯片需求爆发，HBM 显存供应持续偏紧', NEWS_COVER_ASSETS.chip],
    ['AI data center liquid cooling adoption accelerates', NEWS_COVER_ASSETS.datacenter],
    ['AI infrastructure drives server rack and InfiniBand upgrades', NEWS_COVER_ASSETS.server],
    ['AI 巨头估值飙升并启动新一轮 IPO 辅导', NEWS_COVER_ASSETS.markets],
    ['AI electricity demand spurs nuclear power revival', NEWS_COVER_ASSETS.energy],
    ['OpenAI publishes reasoning benchmark paper on arXiv', NEWS_COVER_ASSETS.research],
    ['US weighs new AI export controls and antitrust scrutiny', NEWS_COVER_ASSETS.world]
  ];

  for (const [title, expected] of cases) {
    assert.equal(
      pickNewsCover({ title, category: 'AI 算力' }),
      expected,
      `明确主题标题「${title}」应优先于宽泛 AI`
    );
  }
});

test('标题未命中关键词时按分类兜底', () => {
  const cases = [
    ['半导体', NEWS_COVER_ASSETS.chip],
    ['数据中心', NEWS_COVER_ASSETS.datacenter],
    ['服务器', NEWS_COVER_ASSETS.server],
    ['新能源', NEWS_COVER_ASSETS.energy],
    ['全球宏观', NEWS_COVER_ASSETS.markets],
    ['生物医药', NEWS_COVER_ASSETS.research],
    ['国际政策', NEWS_COVER_ASSETS.world],
    ['AI 算力', NEWS_COVER_ASSETS.technology]
  ];

  for (const [category, expected] of cases) {
    assert.equal(
      pickNewsCover({ title: '季度产业链观察纪要', category }),
      expected,
      `分类「${category}」应兜底到 ${expected}`
    );
  }
});

test('未命中标题与分类时按标题稳定散列选择通用图，且仅返回本地路径', () => {
  const sampleTitles = [
    '本周例会纪要',
    '城市漫步随笔',
    '年度阅读清单',
    '春季活动日程',
    '项目复盘备忘录',
    '周末美食指南',
    'Daily Note One',
    'Morning Brief Two',
    'Autumn Field Notes',
    'Weekly Digest Four',
    'Editorial Memo Five',
    'Reader Letter Six'
  ];

  const picked = new Set();
  for (const title of sampleTitles) {
    const first = pickNewsCover({ title, category: '综合' });
    const second = pickNewsCover({ title: `  ${title.toLowerCase()}  `, category: '综合' });
    assert.equal(first, second, `标题「${title}」应保持散列结果稳定`);
    assert.ok(GENERAL_NEWS_COVERS.includes(first), `应从通用图集合中选择，实际返回 ${first}`);
    assert.match(first, LOCAL_COVER_PATTERN);
    assert.ok(!/^https?:\/\//i.test(first));
    picked.add(first);
  }

  assert.ok(picked.size > 1, '不同未命中标题应散列分布到多张通用图');
});

test('兼容字符串入参与空值，始终返回允许列表内的本地路径', () => {
  assert.equal(pickNewsCover('台积电 3nm 芯片产能满载'), NEWS_COVER_ASSETS.chip);

  for (const input of [null, undefined, '', {}, { title: '', category: '' }]) {
    const cover = pickNewsCover(input);
    assert.ok(ALL_LOCAL_COVERS.has(cover));
    assert.match(cover, LOCAL_COVER_PATTERN);
  }
});
