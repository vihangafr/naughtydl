# naughtydl

**Adults (18+) only.** Search adult video sites, get video details and available qualities, and download videos from Node.js or the command line.

- Search 9 sites, one at a time or all at once
- Details: title, duration, uploader, views, thumbnail and qualities
- Download in the quality you choose
- CommonJS, ESM and TypeScript
- No API key and no npm dependencies

[![npm](https://img.shields.io/npm/v/naughtydl.svg)](https://www.npmjs.com/package/naughtydl)
[![node](https://img.shields.io/node/v/naughtydl.svg)](https://nodejs.org)
[![license](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

## Contents

- [Install](#install)
- [Quick start](#quick-start)
- [Supported sites](#supported-sites)
- [API](#api)
- [Command line](#command-line)
- [Notes](#notes)
- [Links](#links)

## Install

```sh
npm i naughtydl
```

Requires Node.js 20.19 or newer. Details, downloads and Pornhub search also need [yt-dlp](https://github.com/yt-dlp/yt-dlp), and downloads need ffmpeg. npm does not install these:

```sh
pip install -U yt-dlp
```

| System | ffmpeg |
| --- | --- |
| Debian / Ubuntu | `sudo apt install ffmpeg` |
| macOS | `brew install ffmpeg` |
| Windows | `winget install ffmpeg` |

If yt-dlp is not on your PATH, set `YTDLP_PATH` to its location.

## Quick start

```js
const { search, info, download } = require('naughtydl')

async function main() {
  const results = await search('massage', { site: 'xnxx', limit: 5 })
  console.log(results)

  const video = await info(results[0].url)
  console.log(video.title, video.qualities)

  const { file } = await download(video.url, { quality: 720, dir: './videos' })
  console.log('saved to', file)
}

main()
```

ESM:

```js
import { search, info, download } from 'naughtydl'
```

## Supported sites

| Site | `site` name | Search | Details and download |
| --- | --- | --- | --- |
| Pornhub | `pornhub` | yes | yes |
| XVideos | `xvideos` | yes | yes |
| XNXX | `xnxx` | yes | yes |
| Eporner | `eporner` | yes | yes |
| RedTube | `redtube` | yes | yes |
| YouPorn | `youporn` | yes | yes |
| Nuvid | `nuvid` | yes | yes |
| SunPorno | `sunporno` | yes | yes |
| xHamster | `xhamster` | experimental | untested |
| SpankBang | | no | untested |

## API

| Function | Returns |
| --- | --- |
| `search(query, options?)` | `[{ title, url, duration }]` |
| `searchAll(query, options?)` | `[{ site, results, error? }]`, one entry per site |
| `info(url, options?)` | video details, see below |
| `download(url, options?)` | `{ file }`, the full path of the saved video |

| Option | Used by | Description |
| --- | --- | --- |
| `site` | `search` | Site to search. Default `pornhub` |
| `limit` | `search`, `searchAll` | Maximum results per site. Default `10` |
| `quality` | `download` | Preferred maximum height, such as `720`. Default best |
| `dir` | `download` | Output folder. Default `downloads` |
| `proxy` | all | Proxy URL. For search it only works with Pornhub |
| `cookies` | all | Path to a `cookies.txt` file for your own account. For search it only affects Pornhub |

`SEARCH_SITES` and `SITES` list the searchable site names and the accepted domains.

### `info(url)` result

```js
{
  id: 'abc123',
  title: 'Video title',
  url: 'https://www.xnxx.com/video-abc123/video_title',
  site: 'XNXX',
  duration: 839,                 // seconds
  uploader: 'name',              // null when the site does not give it
  views: 12345,                  // same
  thumbnail: 'https://...jpg',   // same
  qualities: [1080, 720, 480, 360]
}
```

### Errors

Functions reject with a `NaughtyDLError` for bad input, an unsupported site, a missing yt-dlp or a failed request. `searchAll` puts a site's failure in its `error` field instead.

```js
const { info, NaughtyDLError } = require('naughtydl')

try {
  await info('https://example.com')
} catch (err) {
  if (err instanceof NaughtyDLError) console.error(err.message)
}
```

## Command line

```sh
npm i -g naughtydl
```

```sh
naughtydl --search "massage" --site xnxx --limit 5   # search one site
naughtydl --search "massage" --site all --limit 3    # search every site
naughtydl --info "<url>"                             # details only
naughtydl "<url>"                                    # download, best quality
naughtydl -q 720 "<url1>" "<url2>"                   # prefer up to 720p
naughtydl -f urls.txt -o ./videos                    # URLs from a file, one per line
naughtydl --playlist --limit 10 "<playlist url>"     # first 10 videos
```

Run `naughtydl --help` for every option. Keep the quotes around URLs, since `&` and `?` are special in shells.

The command line saves to `downloads/<site>/` and records finished videos in `downloads/.archive.txt`, so they are skipped next time. Delete that file to download them again.

## Notes

- Search reads only the first page of results, so expect about 20 to 50 per site at most. Pornhub results have no duration.
- Searches and results that suggest minors are blocked.
- To use a proxy for search on other sites, set `HTTPS_PROXY` and `NODE_USE_ENV_PROXY=1` (Node.js 22.21+ or 24+).
- If a site stops working, update yt-dlp first. Sites change often.
- Unofficial: not affiliated with or endorsed by yt-dlp or any site listed here.
- Download for personal use only, where the site's terms and your local law allow it. Do not re-upload other people's videos.

## Links

- Website: [vihangayt.com](https://vihangayt.com)
- Source and issues: [github.com/vihangafr/naughtydl](https://github.com/vihangafr/naughtydl)

## License

MIT
