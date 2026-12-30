import { execFile } from 'node:child_process';
import path from 'node:path';
import { SITES, buildArgs, checkUrl } from './lib.js';
import { SEARCH_SITES, search as searchSite } from './search.js';

export { SITES, SEARCH_SITES };

export class NaughtyDLError extends Error {
  name = 'NaughtyDLError';
}

const wrap = (e) => (e instanceof NaughtyDLError ? e : new NaughtyDLError(e.message, { cause: e }));

function ytdlp(args) {
  const bin = process.env.YTDLP_PATH || 'yt-dlp';
  return new Promise((resolve, reject) => {
    execFile(bin, args, { maxBuffer: 64 * 1024 * 1024 }, (err, stdout, stderr) => {
      if (!err) return resolve(stdout);
      if (err.code === 'ENOENT') return reject(new NaughtyDLError(`"${bin}" not found. Install yt-dlp or set YTDLP_PATH.`));
      const line = stderr.split('\n').findLast((l) => l.startsWith('ERROR:'));
      reject(new NaughtyDLError(line ?? err.message, { cause: err }));
    });
  });
}

function checked(url) {
  try {
    return checkUrl(String(url));
  } catch (e) {
    throw wrap(e);
  }
}

function checkCount(name, value) {
  if (value !== undefined && !(Number.isInteger(value) && value > 0)) {
    throw new NaughtyDLError(`${name} must be a positive whole number`);
  }
}

/** Searches one site. */
export async function search(query, { site = 'pornhub', limit = 10, proxy, cookies } = {}) {
  if (typeof query !== 'string' || !query.trim()) throw new NaughtyDLError('query must be a non-empty string');
  checkCount('limit', limit);
  try {
    return await searchSite(site, query, limit, { proxy, cookies });
  } catch (e) {
    throw wrap(e);
  }
}

/** Searches every site at once. A failing site gets an `error` and no results. */
export async function searchAll(query, options = {}) {
  return Promise.all(SEARCH_SITES.map(async (site) => {
    try {
      return { site, results: await search(query, { ...options, site }) };
    } catch (e) {
      return { site, results: [], error: e.message };
    }
  }));
}

/** Gets a video's details and available qualities without downloading it. */
export async function info(url, { proxy, cookies } = {}) {
  const args = ['--ignore-config', '--no-playlist', '--dump-single-json'];
  if (cookies) args.push('--cookies', cookies);
  if (proxy) args.push('--proxy', proxy);
  const v = JSON.parse(await ytdlp([...args, '--', checked(url)]));
  const heights = (v.formats ?? []).map((f) => f.height).filter(Boolean);
  return {
    id: v.id,
    title: v.title,
    url: v.webpage_url,
    site: v.extractor_key,
    duration: v.duration ?? null,
    uploader: v.uploader ?? null,
    views: v.view_count ?? null,
    thumbnail: v.thumbnail ?? null,
    qualities: [...new Set(heights)].sort((a, b) => b - a),
  };
}

/** Downloads one video and resolves to the path of the saved file. */
export async function download(url, { dir = 'downloads', quality, proxy, cookies } = {}) {
  checkCount('quality', quality);
  const args = buildArgs(checked(url), { out: dir, quality, proxy, cookies, archive: false });
  const stdout = await ytdlp(['--quiet', '--no-simulate', '--print', 'after_move:filepath', ...args]);
  const file = stdout.trim().split('\n').at(-1);
  if (!file) throw new NaughtyDLError('yt-dlp finished without reporting a file');
  return { file: path.resolve(file) };
}
