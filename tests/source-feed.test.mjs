import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { dedupeAndAnnotateCrossCheck } from '../src/services/liveSearch.js';

test('same-title links only count distinct publishers and do not confer verification', () => {
  const item = { title: 'New AI benchmark results', sourceUrl: 'https://example.org/one', sourceTier: 'official' };
  const second = { ...item, sourceUrl: 'https://example.org/two' };
  const third = { ...item, sourceUrl: 'https://example.net/three' };
  const same = dedupeAndAnnotateCrossCheck([item, item, second]);
  assert.deepEqual(same.map(x => x.sameTopicSources.length), [0, 0]);
  const mixed = dedupeAndAnnotateCrossCheck([item, second, third]);
  assert.deepEqual(mixed.map(x => x.sameTopicSources.length), [1, 1, 1]);
  assert.ok(mixed.every(x => !x.verified));
});
import {
  SOURCE_WHITELIST, MAX_ITEMS_PER_SOURCE, DEFAULT_OUTPUT_PATH,
  resolveAllowedHttpsUrl, normalizeCanonicalUrl, refreshSources
} from '../scripts/refresh-sources.mjs';

test('公开索引只包含对应白名单内的 HTTPS 链接，不保存正文', async () => {
  const snapshot = JSON.parse(await readFile(DEFAULT_OUTPUT_PATH, 'utf8'));
  assert.deepEqual(snapshot.sources.map(s => s.id).sort(), SOURCE_WHITELIST.map(s => s.id).sort());
  for (const source of snapshot.sources) {
    const config = SOURCE_WHITELIST.find(c => c.id === source.id);
    assert.ok(source.items.length <= MAX_ITEMS_PER_SOURCE);
    assert.equal(new Set(source.items.map(i => i.canonicalUrl)).size, source.items.length);
    for (const item of source.items) {
      assert.equal(item.sourceId, config.id);
      assert.equal(item.tier, config.tier);
      assert.ok(item.title.trim());
      assert.equal(resolveAllowedHttpsUrl(item.url, config.endpoint, config.allowedHosts), item.url);
      assert.ok(!('content' in item || 'body' in item));
      if (item.publishedAt) assert.ok(Number.isFinite(Date.parse(item.publishedAt)));
    }
  }
});

test('采集失败保留旧索引及上次成功时间，且不覆盖本地文件', async () => {
  const original = JSON.parse(await readFile(DEFAULT_OUTPUT_PATH, 'utf8'));
  const fallback = await refreshSources({ writeOutput: false, fetchImpl: async () => { throw Error('offline'); } });
  assert.equal(fallback.summary.okSources, 0);
  for (const previous of original.sources) {
    const source = fallback.sources.find(s => s.id === previous.id);
    assert.equal(source.status, previous.items.length ? 'stale' : 'failed');
    assert.equal(source.lastSuccessAt, previous.lastSuccessAt);
    assert.deepEqual(source.items.map(i => i.url), previous.items.map(i => i.url));
  }
});

test('拒绝未知域名，忽略跟踪参数和同一论文的版本差异', () => {
  const base = 'https://openai.com/';
  for (const url of ['https://openai.com.example.org/', 'javascript:void(0)', '//example.org']) {
    assert.equal(resolveAllowedHttpsUrl(url, base, ['openai.com']), '');
  }
  assert.equal(normalizeCanonicalUrl('https://arxiv.org/pdf/2612.12345v2.pdf?utm_source=abc'),
    normalizeCanonicalUrl('https://arxiv.org/abs/2612.12345'));
});
