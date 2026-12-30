import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

// Queries and results that suggest minors are never searched for or listed.
const BLOCKED = /\b(under-?age[d]?|minors?|child(ren)?|kids?|pre-?teens?|lolitas?|lolis?|jailbait|school\s?(girl|boy)s?|(girls|boys|high|middle)[\s-]school)\b/i;
export const isBlocked = (text) => BLOCKED.test(text);

/** Parses yt-dlp --dump-json output, one JSON object per line. */
export function parseFlat(stdout) {
  return stdout.split('\n').filter(Boolean).map((line) => {
    const v = JSON.parse(line);
    return { title: v.title ?? v.id, url: v.url, duration: v.duration_string ?? '' };
  });
}

async function pornhub(query, limit, { proxy, cookies }) {
  const url = `https://www.pornhub.com/video/search?${new URLSearchParams({ search: query })}`;
  const args = ['--ignore-config', '--no-warnings', '--flat-playlist', '--dump-json', '--playlist-end', String(limit)];
  if (proxy) args.push('--proxy', proxy);
  if (cookies) args.push('--cookies', cookies);
  const { stdout } = await promisify(execFile)(
    process.env.YTDLP_PATH || 'yt-dlp', [...args, '--', url], { maxBuffer: 64 * 1024 * 1024 },
  );
  return parseFlat(stdout);
}

async function get(url) {
  const res = await fetch(url, {
    headers: { 'user-agent': 'Mozilla/5.0' },
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) throw new Error(`${new URL(url).hostname} search failed: HTTP ${res.status}`);
  return res;
}

async function eporner(query, limit) {
  const params = new URLSearchParams({ query, per_page: String(limit), format: 'json' });
  const { videos } = await (await get(`https://www.eporner.com/api/v2/video/search/?${params}`)).json();
  return videos.map((v) => ({ title: v.title, url: v.url, duration: v.length_min }));
}

async function redtube(query) {
  const params = new URLSearchParams({ data: 'redtube.Videos.searchVideos', output: 'json', search: query });
  const { videos = [] } = await (await get(`https://api.redtube.com/?${params}`)).json();
  return videos.map(({ video: v }) => ({ title: v.title, url: v.url, duration: v.duration }));
}

// Sites without a search API: `link` matches a video link and captures its id.
// The HTML from one video's first link to the next video's is its block, in
// which `title` and `duration` are looked up.
const CLOCK = /\b((?:\d+:)?\d{1,2}:\d{2})\b/;
const ALT = /\balt="([^"]+)"/;
const TITLE = /\btitle="([^"]+)"/;
const MINUTES = /\b((?:\d+\s?h(?:ours?)?\s?)?\d+\s?(?:min|sec))\b/;
export const HTML_SITES = {
  xnxx: {
    url: (q) => `https://www.xnxx.com/search/${encodeURIComponent(q)}`,
    link: /href="(\/video-([a-z0-9]+)\/[^"]+)"/g, title: TITLE, duration: MINUTES,
  },
  xvideos: {
    url: (q) => `https://www.xvideos.com/?${new URLSearchParams({ k: q })}`,
    link: /href="(\/video\.([a-z0-9]+)\/[^"]+)"/g, title: TITLE, duration: MINUTES,
  },
  youporn: {
    url: (q) => `https://www.youporn.com/search/?${new URLSearchParams({ query: q })}`,
    link: /href="(\/watch\/(\d+)\/[^"]*)"/g, title: ALT, duration: CLOCK,
  },
  nuvid: {
    url: (q) => `https://www.nuvid.com/search/videos/${encodeURIComponent(q)}`,
    link: /href="(\/video\/(\d+)\/[^"]+)"/g, title: TITLE, duration: CLOCK,
  },
  sunporno: {
    url: (q) => `https://www.sunporno.com/s/${encodeURIComponent(q)}/`,
    link: /href="(https:\/\/www\.sunporno\.com\/v\/(\d+)\/[^"]+)"/g,
    title: /class="video-title">([^<]+)</, duration: CLOCK,
  },
};

const ENTITIES = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ' };
const decode = (s) => s
  .replace(/&(?:#(\d+)|#x([\da-f]+)|(\w+));/gi, (m, dec, hex, name) => {
    if (name) return ENTITIES[name] ?? m;
    const code = dec ? Number(dec) : parseInt(hex, 16);
    return code <= 0x10ffff ? String.fromCodePoint(code) : m;
  })
  .replace(/\s+/g, ' ').trim();

export function parseHtml(html, { url, link, title, duration }) {
  const starts = new Map();
  for (const m of html.matchAll(link)) {
    if (!starts.has(m[2])) starts.set(m[2], { href: m[1], at: m.index });
  }
  const items = [...starts.values()];
  return items.flatMap(({ href, at }, i) => {
    const block = html.slice(at, items[i + 1]?.at);
    const name = block.match(title)?.[1];
    if (!name) return [];
    return [{
      title: decode(name),
      url: new URL(decode(href), url('')).href,
      duration: block.replace(/<[^>]*>/g, ' ').match(duration)?.[1] ?? '',
    }];
  });
}

const clock = (sec) => [Math.floor(sec / 3600), Math.floor(sec / 60) % 60, sec % 60]
  .map((n) => String(n).padStart(2, '0')).join(':').replace(/^00:/, '');

/** Reads the video entries out of the page data xHamster embeds as JSON. */
export function parseXhamster(html) {
  const json = html.match(/window\.initials\s*=\s*(\{.*?\})\s*;?\s*<\/script>/s)?.[1];
  if (!json) throw new Error('xHamster search: page layout not recognised');
  const found = new Map();
  const walk = (node) => {
    if (!node || typeof node !== 'object') return;
    const { title, pageURL, duration } = node;
    if (typeof title === 'string' && /^https:\/\/([\w-]+\.)?xhamster\.com\/videos\//.test(pageURL)) {
      found.set(pageURL, { title: decode(title), url: pageURL, duration: Number.isInteger(duration) ? clock(duration) : '' });
    }
    Object.values(node).forEach(walk);
  };
  // Prefer the search results over recommendations elsewhere on the page.
  const data = JSON.parse(json);
  walk(data.searchResult ?? data);
  return [...found.values()];
}

async function xhamster(query) {
  const res = await get(`https://xhamster.com/search/${encodeURIComponent(query)}`);
  return parseXhamster(await res.text());
}

const ENGINES = { pornhub, eporner, redtube, xhamster };
for (const [name, site] of Object.entries(HTML_SITES)) {
  ENGINES[name] = async (query) => {
    const res = await get(site.url(query));
    return parseHtml(await res.text(), site);
  };
}
export const SEARCH_SITES = Object.keys(ENGINES);

export async function search(site, query, limit = 10, opts = {}) {
  if (!Object.hasOwn(ENGINES, site)) throw new Error(`Search supports: ${SEARCH_SITES.join(', ')}`);
  if (isBlocked(query)) throw new Error('This search is not allowed.');
  if (opts.proxy && site !== 'pornhub') {
    throw new Error('--proxy only works for Pornhub search; for other sites see "Proxy" in the README');
  }
  return (await ENGINES[site](query, limit, opts)).filter((v) => !isBlocked(v.title)).slice(0, limit);
}
