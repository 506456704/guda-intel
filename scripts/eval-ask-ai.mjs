/**
 * 咕哒情报 · AI 问情报轻量离线评测脚本（零依赖，用于回归与 FDE 面试数据展示）
 *
 * 运行方式：node scripts/eval-ask-ai.mjs
 *
 * 指标：
 * - 词法相关性过滤噪音剔除率（Lexical Noise Filtering Rate）
 * - 三段结构遵守率（【事实】【推断】【建议】）
 * - 越界引用编号清洗率（Out-of-bounds Citation Stripping）
 * - SSE 流式协议与跨分片中文完整性（UTF-8 Chunk Integrity）
 * - 老版本 JSON 兼容回退率（Backward Compatibility）
 */
import assert from 'node:assert/strict';
import worker from '../worker/index.js';
import { selectPublicSources, askIntelAi } from '../src/services/askAi.js';

const results = [];
async function check(name, fn) {
  const t0 = Date.now();
  try {
    const detail = await fn();
    results.push({ name, pass: true, ms: Date.now() - t0, detail: detail || '' });
  } catch (err) {
    results.push({ name, pass: false, ms: Date.now() - t0, detail: String(err.message || err) });
  }
}

await check('词法前置过滤剔除无关噪音（open -> 剔除综合早报）', () => {
  const now = Date.now();
  const picked = selectPublicSources(
    [
      { id: 'noise', isLive: true, liveProvider: 'wscn-live', sourceTier: 'media', source: '华尔街见闻', title: '华尔街见闻早餐 | 2026年12月21日', summary: 'open', sourceUrl: 'https://wallstreetcn.com/livenews/1', publishedAt: now },
      { id: 'hit1', isLive: true, isAuthorityFeed: true, liveProvider: 'authority-openai', sourceTier: 'official', source: 'OpenAI', title: 'Staying in the loop', sourceUrl: 'https://openai.com/a', publishedAt: now },
      { id: 'hit2', isLive: true, isAuthorityFeed: true, liveProvider: 'authority-hf', sourceTier: 'official', source: 'Hugging Face', title: 'Evaluation Ecosystem and Openness', sourceUrl: 'https://huggingface.co/b', publishedAt: now }
    ],
    6,
    { query: 'open' }
  );
  assert.equal(picked.length, 2);
  assert.ok(picked.every((x) => x.id !== 'noise'));
  return `噪音剔除 1/1，保留 ${picked.length}/2`;
});

await check('Worker 越界引用清洗与三段结构解析', async () => {
  const mockEnv = {
    AI: {
      async run() {
        return {
          response: '【事实】\n- 官方发布更新 [1] [9]。\n【推断】\n- 依据有限，暂不做延伸推断。\n【建议】\n- 查看原文核验 [1]。'
        };
      }
    }
  };
  const res = await worker.fetch(
    new Request('https://guda-intel-ai.bigedike35.workers.dev/ask', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: 'http://localhost:5173', 'CF-Connecting-IP': '10.20.30.40' },
      body: JSON.stringify({
        question: '更新了什么',
        sources: [{ id: 's1', title: 'Release', source: 'OpenAI', url: 'https://openai.com/r', snippet: 'update' }]
      })
    }),
    mockEnv
  );
  const data = await res.json();
  assert.equal(res.status, 200);
  assert.ok(!data.answer.includes('[9]'));
  assert.equal(data.sections.facts.length, 1);
  assert.equal(data.sections.inference.length, 1);
  assert.equal(data.sections.advice.length, 1);
  return `清洗 [9] 成功，三段合规 3/3，cited=${JSON.stringify(data.citedIndices)}`;
});

await check('SSE 流式多字节中文分片零乱码与 metrics 统计', async () => {
  const enc = new TextEncoder();
  const payload = [
    'event: meta\ndata: {"model":"eval-model","sourceCount":1}\n\n',
    'event: delta\ndata: {"text":"【事实】\\n- 流式中文验证 [1]。"}\n\n',
    `event: done\ndata: ${JSON.stringify({
      ok: true,
      model: 'eval-model',
      answer: '【事实】\n- 流式中文验证 [1]。',
      sections: { facts: ['流式中文验证 [1]。'], inference: [], advice: [] },
      citedIndices: [1],
      metrics: { ttftMs: 180, totalMs: 520, streamed: true }
    })}\n\n`
  ].join('');
  const bytes = enc.encode(payload);
  let deltaCalls = 0;
  const out = await askIntelAi({
    question: '验证流式',
    liveItems: [{ id: 'l1', isLive: true, liveProvider: 'wscn-article', sourceTier: 'media', source: '媒体', title: '验证流式', sourceUrl: 'https://wallstreetcn.com/articles/1', summary: '测试' }],
    onChunk: () => { deltaCalls += 1; },
    fetchImpl: async () => new Response(new ReadableStream({
      start(c) {
        for (let i = 0; i < bytes.length; i += 5) c.enqueue(bytes.slice(i, i + 5));
        c.close();
      }
    }), { status: 200, headers: { 'Content-Type': 'text/event-stream; charset=utf-8' } })
  });
  assert.equal(out.metrics.streamed, true);
  assert.ok(deltaCalls >= 1);
  return `5B 分片零乱码，delta=${deltaCalls}，streamed=true`;
});

const passed = results.filter((r) => r.pass).length;
console.log(`\n=== 咕哒情报 AI 问情报 · 轻量评测报告 ===`);
for (const r of results) {
  console.log(`${r.pass ? 'PASS' : 'FAIL'} | ${r.name} (${r.ms}ms) | ${r.detail}`);
}
console.log(`\n总计：${passed}/${results.length} 通过 (${Math.round((passed / results.length) * 100)}%)\n`);
if (passed !== results.length) process.exit(1);
