import assert from 'node:assert/strict';
import test from 'node:test';
import { buildArgs, checkUrl, parseList, run } from '../src/lib.js';

test('accepts supported sites and subdomains', () => {
  assert.equal(checkUrl('www.xvideos.com/video1/a'), 'https://www.xvideos.com/video1/a');
  assert.ok(checkUrl('https://de.pornhub.com/view_video.php?viewkey=1'));
});

test('rejects other and lookalike hosts', () => {
  for (const u of ['https://example.com', 'https://notxnxx.com/a', 'https://xnxx.com.evil.io/a', '--exec']) {
    assert.throws(() => checkUrl(u));
  }
});

test('parses URL lists', () => {
  assert.deepEqual(parseList('# hi\r\n\r\n a \nb'), ['a', 'b']);
});

test('builds yt-dlp arguments', () => {
  const dl = buildArgs('u', { quality: '720', playlist: true, limit: '3' });
  assert.ok(dl.includes('res:720') && dl.includes('--yes-playlist') && dl.includes('--download-archive'));
  assert.deepEqual(dl.slice(-2), ['--', 'u']);
  const info = buildArgs('u', { info: true });
  assert.ok(info.includes('--simulate') && !info.includes('--download-archive'));
});

test('run reports exit codes and a missing binary', async () => {
  assert.equal(await run(['-e', 'process.exit(3)'], process.execPath), 3);
  await assert.rejects(run([], 'no-such-binary-xyz'), /not found/);
});
