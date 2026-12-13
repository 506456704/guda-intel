import { existsSync } from 'node:fs';
import { writeFile, rename, rm } from 'node:fs/promises';
import { resolve } from 'node:path';
import { DEFAULT_OUTPUT_PATH, refreshSources } from './refresh-sources.mjs';

// Write complete snapshots so a page reload never reads a half-written index.
async function publish(path, json) {
  const tmp = path + '.' + process.pid + '.tmp';
  try {
    await writeFile(tmp, json, 'utf8');
    await rename(tmp, path);
  } finally {
    await rm(tmp, { force: true });
  }
}

const feed = await refreshSources({ writeOutput: false });
if (!feed.summary.okSources) {
  throw new Error('All sources unavailable. Keeping previous snapshots for retry.');
}
const json = JSON.stringify(feed, null, 2) + '\n';
await publish(DEFAULT_OUTPUT_PATH, json);
const dist = resolve(DEFAULT_OUTPUT_PATH, '../../dist');
if (existsSync(resolve(dist, 'index.html'))) {
  await publish(resolve(dist, 'authority-feed.json'), json);
}
console.log(feed.generatedAt, feed.summary);
