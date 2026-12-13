import test from 'node:test';
import assert from 'node:assert/strict';

test('刷新后只恢复对应的公开资讯，未知 ID 不会打开演示研报', async () => {
  const cache = new Map();
  const original = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage');
  Object.defineProperty(globalThis, 'sessionStorage', {
    configurable: true,
    value: { getItem: k => cache.get(k), setItem: (k, v) => cache.set(k, v) }
  });
  try {
    const store = await import('../src/data/gudaStore.js?first');
    const report = { id: 'live-test', title: 'Test report', isLive: true };
    store.registerLiveIntelItems([report]);
    assert.deepEqual(store.resolveReportDetail(report.id), report);
    const reopened = await import('../src/data/gudaStore.js?reloaded');
    assert.deepEqual(reopened.resolveReportDetail(report.id), report);
    assert.equal(reopened.resolveReportDetail('live-missing'), null);
    assert.equal(reopened.getReportById(report.id).title, report.title);
    assert.equal(reopened.resolveReportDetail('intel-nvda-next').id, 'intel-nvda-next');
  } finally {
    if (original) Object.defineProperty(globalThis, 'sessionStorage', original);
    else delete globalThis.sessionStorage;
  }
});
