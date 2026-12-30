#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { SITES, buildArgs, checkUrl, parseList, run } from './lib.js';
import { SEARCH_SITES, search } from './search.js';

const HELP = `Usage: naughtydl [options] <url...>
       naughtydl --search <words> [--site <name>] [--limit <n>]

  -f, --file <path>      read URLs from a text file, one per line
  -o, --out <dir>        output folder (default: downloads)
  -q, --quality <n>      preferred maximum height, e.g. 720 (default: best)
  -i, --info             show title/duration/resolution without downloading
  -p, --playlist         download every video of a playlist/channel URL
  -s, --search <words>   list matching videos with their URLs
      --site <name>      site to search, or "all" (default: pornhub):
                         ${SEARCH_SITES.join(', ')}
  -l, --limit <n>        maximum playlist videos or search results (search default: 10)
  -c, --cookies <path>   cookies.txt file, for your own logged-in account
      --proxy <url>      HTTP/SOCKS proxy
  -v, --version          show the version
  -h, --help             show this help

Sites: ${SITES.join(', ')}`;

function positiveInt(name, value) {
  if (value !== undefined && !/^[1-9]\d*$/.test(value)) {
    throw new Error(`--${name} must be a positive whole number`);
  }
  return value;
}

async function main() {
  const { values: opts, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      file: { type: 'string', short: 'f' },
      out: { type: 'string', short: 'o' },
      quality: { type: 'string', short: 'q' },
      info: { type: 'boolean', short: 'i' },
      playlist: { type: 'boolean', short: 'p' },
      search: { type: 'string', short: 's' },
      site: { type: 'string', default: 'pornhub' },
      limit: { type: 'string', short: 'l' },
      cookies: { type: 'string', short: 'c' },
      proxy: { type: 'string' },
      version: { type: 'boolean', short: 'v' },
      help: { type: 'boolean', short: 'h' },
    },
  });
  if (opts.help) return console.log(HELP);
  if (opts.version) {
    const pkg = await readFile(new URL('../package.json', import.meta.url), 'utf8');
    return console.log(JSON.parse(pkg).version);
  }
  positiveInt('quality', opts.quality);
  positiveInt('limit', opts.limit);

  if (opts.search !== undefined) {
    if (positionals.length || opts.file) throw new Error('Use --search on its own, with the words in quotes');
    if (!opts.search.trim()) throw new Error('--search needs some words');
    const sites = opts.site === 'all' ? SEARCH_SITES : [opts.site];
    const limit = Number(opts.limit ?? 10);
    const settled = await Promise.allSettled(sites.map((site) => search(site, opts.search, limit, opts)));
    for (const [i, r] of settled.entries()) {
      console.log(`\n== ${sites[i]} ==`);
      if (r.status === 'rejected') {
        console.error(`Error: ${r.reason.message}`);
        process.exitCode = 1;
        continue;
      }
      for (const [n, v] of r.value.entries()) {
        console.log(`${n + 1}. ${v.title}${v.duration ? ` (${v.duration})` : ''}\n   ${v.url}`);
      }
      if (!r.value.length) console.log('No results.');
    }
    return;
  }

  const inputs = [...positionals];
  if (opts.file) inputs.push(...parseList(await readFile(opts.file, 'utf8')));
  if (!inputs.length) throw new Error(`No URLs given.\n\n${HELP}`);

  const urls = [...new Set(inputs.map(checkUrl))];
  const failed = [];
  for (const [i, url] of urls.entries()) {
    console.log(`\n[${i + 1}/${urls.length}] ${url}`);
    if (await run(buildArgs(url, opts)) !== 0) failed.push(url);
  }
  console.log(`\nDone: ${urls.length - failed.length} ok, ${failed.length} failed`);
  if (failed.length) {
    console.error(failed.map((u) => `  failed: ${u}`).join('\n'));
    process.exitCode = 1;
  }
}

main().catch((e) => {
  console.error(`Error: ${e.message}`);
  process.exitCode = 1;
});
