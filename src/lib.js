import { spawn } from 'node:child_process';
import path from 'node:path';

export const SITES = [
  'pornhub.com', 'xvideos.com', 'xnxx.com', 'xhamster.com',
  'redtube.com', 'youporn.com', 'spankbang.com', 'eporner.com',
  'nuvid.com', 'sunporno.com',
];

/** Returns a normalized URL, or throws if it is not on a supported site. */
export function checkUrl(input) {
  let url;
  try {
    url = new URL(/^https?:\/\//i.test(input) ? input : `https://${input}`);
  } catch {
    throw new Error(`Not a valid URL: ${input}`);
  }
  if (!SITES.some((s) => url.hostname === s || url.hostname.endsWith(`.${s}`))) {
    throw new Error(`Unsupported site: ${url.hostname}`);
  }
  return url.href;
}

/** One URL per line; blank lines and # comments are ignored. */
export function parseList(text) {
  return text.split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
}

export function buildArgs(url, { out = 'downloads', quality, info, playlist, limit, cookies, proxy, archive = true } = {}) {
  const args = ['--ignore-config', playlist ? '--yes-playlist' : '--no-playlist'];
  if (limit) args.push('--playlist-end', String(limit));
  if (cookies) args.push('--cookies', cookies);
  if (proxy) args.push('--proxy', proxy);
  // -S prefers the best quality up to this height, falling back if unavailable.
  if (quality) args.push('-S', `res:${quality}`);
  if (info) {
    args.push('--simulate', '--print', '%(title)s | %(duration_string)s | %(resolution)s | %(webpage_url)s');
  } else {
    args.push(
      '--newline', '--continue', '--retries', '5', '--sleep-interval', '1',
      '--merge-output-format', 'mp4',
      '-o', path.join(out, '%(extractor_key)s', '%(title).150B [%(id)s].%(ext)s'),
    );
    if (archive) args.push('--download-archive', path.join(out, '.archive.txt'));
  }
  return [...args, '--', url];
}

/** Runs yt-dlp, resolving with its exit code. */
export function run(args, bin = process.env.YTDLP_PATH || 'yt-dlp') {
  return new Promise((resolve, reject) => {
    const child = spawn(bin, args, { stdio: 'inherit' });
    child.on('error', (e) => reject(e.code === 'ENOENT'
      ? new Error(`"${bin}" not found. Install yt-dlp (see README) or set YTDLP_PATH.`)
      : e));
    child.on('close', (code) => resolve(code ?? 1));
  });
}
