import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';
import { NaughtyDLError, download, info, search } from '../src/index.js';

test('API rejects bad input with NaughtyDLError', async () => {
  await assert.rejects(search(''), NaughtyDLError);
  await assert.rejects(search('massage', { site: 'nope' }), NaughtyDLError);
  await assert.rejects(search('massage', { limit: 0 }), NaughtyDLError);
  await assert.rejects(info('https://example.com/a'), NaughtyDLError);
  await assert.rejects(download('https://xnxx.com/a', { quality: '720' }), NaughtyDLError);
});

test('can be loaded with require()', () => {
  const lib = createRequire(import.meta.url)('../src/index.js');
  assert.equal(typeof lib.search, 'function');
});
