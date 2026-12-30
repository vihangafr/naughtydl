import assert from 'node:assert/strict';
import test from 'node:test';
import { HTML_SITES, isBlocked, parseFlat, parseHtml, parseXhamster, search } from '../src/search.js';

test('parses flat yt-dlp output', () => {
  assert.deepEqual(parseFlat('{"id":"1","title":"A","url":"u"}\n'), [{ title: 'A', url: 'u', duration: '' }]);
});

test('rejects blocked queries and unknown sites', async () => {
  assert.ok(isBlocked('underage') && !isBlocked('massage'));
  await assert.rejects(search('pornhub', 'underage'), /not allowed/);
  await assert.rejects(search('nope', 'massage'), /Search supports/);
});

test('parses HTML results, merging repeated links to one video', () => {
  const html = `<a href="/video-ab1/one"><img></a><p><a href="/video-ab1/one" title="A &amp; B&#39;s">x</a></p> 12min
    <a href="/video-cd2/two" title="Two">y</a> <a href="/video-ef3/ad">no title</a>`;
  assert.deepEqual(parseHtml(html, HTML_SITES.xnxx), [
    { title: "A & B's", url: 'https://www.xnxx.com/video-ab1/one', duration: '12min' },
    { title: 'Two', url: 'https://www.xnxx.com/video-cd2/two', duration: '' },
  ]);
});

test('parses xHamster embedded page data', () => {
  const url = 'https://xhamster.com/videos/a-xh1';
  const data = {
    searchResult: { videoThumbProps: [{ title: 'A', pageURL: url, duration: 754 }, { title: 'Ad', pageURL: 'https://ads.example/x' }] },
    recommended: [{ title: 'Other', pageURL: 'https://xhamster.com/videos/b-xh2', duration: 5 }],
  };
  const html = `<script>window.initials=${JSON.stringify(data)};</script>`;
  assert.deepEqual(parseXhamster(html), [{ title: 'A', url, duration: '12:34' }]);
  assert.throws(() => parseXhamster('<html></html>'), /not recognised/);
});
