# Kuramanime Scraper + Web Player

Modular JSON scraper, interactive CLI, and a Next.js web app for
`v20.kuramanime.ing`.

## Requirements

- Node.js 20+

## Usage

```bash
npm install
node src/index.js              # interactive CLI
node src/index.js episode 5276/daxia-shou-mu-ren 1
npm run web:dev                # Next.js app (player + API)
```

## Outbound proxy

If the host IP is blocked by Cloudflare, configure an outbound HTTP/HTTPS
proxy. Credentials are read from environment variables or a local file and are
never hardcoded in the repository.

```bash
# One proxy
export SCRAPER_PROXY_URL='http://user:pass@host:3129'

# Or a comma/newline-separated rotation pool
export SCRAPER_PROXY_URLS='http://user:pass@host1:3129,http://user:pass@host2:3129'

# Or a file containing one proxy URL per line
export SCRAPER_PROXY_LIST_FILE='/absolute/path/to/proxies.txt'
chmod 600 /absolute/path/to/proxies.txt
```

Supported formats are `http://user:pass@host:port` and
`https://user:pass@host:port`. Lines without a scheme are treated as HTTP.
The scraper rotates through the pool on each request and retries transient
network errors and Cloudflare 403/429 responses with the next proxy.

Kuramanime uses the proxy pool automatically when configured. Anichin stays
direct by default because it is reachable without a proxy; set
`SCRAPER_PROXY_ANICHIN=1` if it should use the same pool too.

For the Next.js app, set the same variables in `web/.env.local` or in the
process manager environment before running `npm run web:start`.

## Stream playback

Episode streams are gated behind a client-side handshake on the source site.
`src/stream.js` reproduces that handshake over plain HTTP (dynamic env keys,
auth token, and the player fragment POST) and extracts the direct MP4 sources
for 720p/480p/360p. No browser is required; results are cached for 8 minutes.

The web app exposes two routes:

- `/api/stream/[id]/[slug]/episode/[ep]?server=<server>` — resolved stream
  metadata and available qualities.
- `/api/stream/[id]/[slug]/episode/[ep]/video?server=<server>&quality=<quality>`
  — the actual MP4 bytes, proxied with full HTTP Range passthrough.

Proxying is required: Kuramanime's CDN detects browser media requests
(`Sec-Fetch-Mode: no-cors`) and serves a 10-second intro file instead of the
full episode. Node-side requests receive the real file. The player
(`web/src/components/StreamPlayer.jsx`) uses a normal `<video>` element with
server and quality selectors.

## Deploy to Vercel

1. Push this repository to GitHub.
2. Import the repository in Vercel and set **Root Directory** to `web`.
3. Under **Project Settings > Build & Development Settings**, keep **Include source files outside of the Root Directory** enabled (required so `web/` can import `../src/`).
4. Optional: add `KURAMANIME_BEARER` in **Environment Variables** if the upstream token rotates (see `web/.env.example`).
5. Deploy. `web/vercel.json` pins serverless functions to Singapore (`sin1`), and stream API routes set `maxDuration = 60`.
