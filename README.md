# XavierLand

**XavierLand** is a web tools hub that turns the 25 original scraper files in `source/scrape-source.zip`
into a single, consistent Next.js workspace: download media and files, enhance and process images/video,
run profile lookups, and handle everyday web tasks.

Built by **Azka Athafariz Xavier**.

## Rules this project follows

- **One feature = one original scraper file.** Every tool page calls exactly one source file from
  `scrapers/`. No two scrapers are merged, no hidden fallback across files, and no scraping logic is
  re-implemented in adapters.
- **The browser never runs the scrapers.** Scrapers run server-side, isolated in a child process
  (`bridge/invoke.mjs` for importable files, or as a standalone CLI in a temporary working directory).
  The scraper filename is validated against a static allowlist — never taken from the user.
- **Security first.** Server-side URL validation with SSRF protection, signature-based upload checks,
  size/time/rate limits, opaque download tokens with TTL, and no secrets in the browser bundle.
- **Honest status.** Real process stages only (no fake percentages), clear error messages, and labels
  for missing runtime dependencies (e.g. “requires login session”, “requires browser”).

## Tech stack

- **Next.js 15** (App Router) + **React 19** + **TypeScript** (strict) + **zod**
- **Vitest** for unit/integration tests
- Global CSS design tokens (no Tailwind): `src/styles/tokens.css`, `src/styles/globals.css`
- Scrapers executed via `bridge/invoke.mjs` (ESM dynamic import) or as child-process CLI

## Requirements

- **Node.js ≥ 20** (project developed on Node v26)
- **npm ≥ 10**

### Optional native/runtime dependencies

| Tool | Dependency | If missing |
| --- | --- | --- |
| Remini Video HD (`/tools/remini-video-hd`) | `ffmpeg` + `ffprobe` on PATH | Tool disabled (“requires ffmpeg/ffprobe”) |
| Perchance Text to Image (`/tools/perchance-image-generator`) | `playwright-core` + Chromium/Chrome | Tool disabled (“requires browser”) |
| Background Remover (`/tools/background-remover`) | `onnxruntime-node`/`onnxruntime-web` for local model | Falls back to cloud engine (auto) |
| Wink AI Enhancer (`/tools/wink-ai-enhancer`) | `WINK_COOKIE`/`WINK_ACCESS_TOKEN` server secret | Enhance disabled (“requires session”) |

`playwright-core`, `onnxruntime-node`, and `onnxruntime-web` are **not** installed by default; install
them only if you intend to enable the corresponding tools. See `.env.example`.

## Installation

```bash
npm ci
```

This installs the app plus the scraper runtime dependencies (`axios`, `cheerio`, `form-data`, `jimp`).

## Configuration

Copy `.env.example` to `.env` and fill only what you need. All variables are optional; the app runs
without a single one.

| Variable | Purpose | Default |
| --- | --- | --- |
| `WINK_COOKIE` | Server-side Wink session cookie (never sent to the browser) | empty (read-only Wink) |
| `WINK_ACCESS_TOKEN` | Alternative Wink session token | empty |
| `XAVIERLAND_TMP_DIR` | Isolated temp directory for uploads/results | OS temp dir |
| `XAVIERLAND_RESULT_TTL_MINUTES` | Download token / temp file lifetime | 30 |
| `XAVIERLAND_RATE_LIMIT` | Requests per IP per window | 20 |
| `XAVIERLAND_RATE_WINDOW_MINUTES` | Rate-limit window | 5 |
| `XAVIERLAND_TOOL_TIMEOUT_MS` | Default per-tool process timeout | 120000 |
| `CHROMIUM_EXECUTABLE_PATH` | Chromium path for `scrape-txt2img.js` | auto-discover |
| `CATBOX_USERHASH` | Optional Catbox userhash (server-side only) | empty |
| `FFMPEG_PATH` / `FFPROBE_PATH` | Override ffmpeg/ffprobe binary paths | `which` lookup |

Never commit `.env`.

## Run locally

```bash
npm run dev        # http://localhost:3000
```

Production:

```bash
npm run build
npm run start
```

## Quality gates

```bash
npm run typecheck  # tsc --noEmit
npm run lint       # eslint .
npm test           # vitest run
npm run build      # next build
```

Tests cover: registry integrity (25 unique tools, one allowlisted scraper each), adapter-to-source
wiring (static check that an adapter references exactly one scraper file), SSRF/URL guard, and the
temp-file store.

## Routes

- `/` — landing page (typewriter hero, hero art from `public/images/xavierland-hero.webp`)
- `/projects` — tool catalog with category filter and search
- `/portfolio` — developer portfolio (Azka Athafariz Xavier)
- `/tools/<slug>` — one page per tool (25 total)
- API: `POST /api/tools/[slug]` (run tool), `GET /api/tools/[slug]/meta` (dynamic metadata),
  `GET /api/files/[token]` (download), `GET /api/health` (runtime facts)

## Tool inventory

| ID | Tool | Slug | Source file |
| --- | --- | --- | --- |
| XL-01 | Web to Prompt | `web-to-prompt` | `scrape-WebToPrompt.js` |
| XL-02 | Link Bypass | `link-bypass` | `scrape-bypass.js` |
| XL-03 | Website Cloner | `website-cloner` | `scrape-clonewebsite.js` |
| XL-04 | AI Image Editor | `ai-image-editor` | `scrape-editImg.js` |
| XL-05 | Facebook Downloader | `facebook-downloader` | `scrape-facebookDownloader.js` |
| XL-06 | AI Upscaler | `ai-upscaler` | `scrape-freeupscaler.js` |
| XL-07 | GitHub Downloader | `github-downloader` | `scrape-githubdl.js` |
| XL-08 | GitHub Profile Lookup | `github-profile` | `scrape-githubstalk.js` |
| XL-09 | Instagram Downloader | `instagram-downloader` | `scrape-igdl.js` |
| XL-10 | MediaFire Downloader | `mediafire-downloader` | `scrape-mediafiredl.js` |
| XL-11 | Remini Video HD | `remini-video-hd` | `scrape-remini-video-hd.js` |
| XL-12 | Remini Photo Enhancer | `remini-photo-enhancer` | `scrape-remini.js` |
| XL-13 | Background Remover | `background-remover` | `scrape-removebg.js` |
| XL-14 | AI Image Detector | `ai-image-detector` | `scrape-scan-ai-slop.js` |
| XL-15 | Spotify Downloader | `spotify-downloader` | `scrape-spotifydownloader.js` |
| XL-16 | MLBB Account Lookup | `mlbb-account-lookup` | `scrape-stalkml.js` |
| XL-17 | TikTok Profile Lookup | `tiktok-profile` | `scrape-tikip.js` |
| XL-18 | TikTok Downloader | `tiktok-downloader` | `scrape-tikosaApp.js` |
| XL-19 | TikTok Sticker Extractor | `tiktok-sticker-extractor` | `scrape-tiktokstiker.js` |
| XL-20 | Catbox File Uploader | `catbox-uploader` | `scrape-toUrl.js` |
| XL-21 | Perchance Text to Image | `perchance-image-generator` | `scrape-txt2img.js` |
| XL-22 | Pollinations Image Generator | `pollinations-image-generator` | `scrape-txtimg.js` |
| XL-23 | Unblur AI | `unblur-image` | `scrape-unblurimg.js` |
| XL-24 | Wink AI Enhancer | `wink-ai-enhancer` | `scrape-wink.js` |
| XL-25 | YouTube Converter | `youtube-converter` | `scrape-y2mate.js` |

## Per-feature limits (server-enforced)

- **Uploads**: 25 MB default; Catbox up to 200 MB; Remini Video up to 100 MB; Wink up to 30 MB.
- **AI Image Editor**: single = 1 image, fusion = 2–5 images; prompt ≤ 1000 chars.
- **TikTok Sticker**: max pages / sticker count configurable (1–10 / 1–20).
- **Background Remover**: 25 MiB; models `full` (~176 MB cache) / `lite` (~4.5 MB cache).
- **GitHub downloader**: public repos only; capped at 100 MB.
- **MediaFire**: files over 100 MB are not persisted.
- **Spotify**: up to 10 tracks per request; MP3 links expire ~1 hour.
- **Unblur**: provider quota ~3 images/day/IP (reported as-is).
- **Youtube converter**: MP3/MP4; polling up to ~75 s.
- **Timeouts**: per-tool from source; overridden by `XAVIERLAND_TOOL_TIMEOUT_MS` default 120 s.
- **Rate limit**: 20 requests / 5 min / IP per tool (configurable).

## Security notes

- URLs are validated server-side: only `http(s)`, no credentials, no `localhost`/private/metadata IPs
  (including `169.254.169.254`), DNS re-checked, and per-tool host allowlists where the provider is known.
- Uploads are checked by content signature (not just extension) and blocked extensions
  (`.exe`, `.scr`, `.cpl`, `.jar`, `.doc*`) are rejected.
- Results are served through opaque one-time-ish tokens under `/api/files/[token]` with a TTL.
- Wink/Catbox secrets live only in server env; the browser never sees them.
- No token/cookie stored in `localStorage`, query strings, source maps, or the client bundle.
- The app does not bypass logins, paywalls, CAPTCHAs, or private access. Scrape only content you are
  entitled to use. Media downloaders show a reminder to download only owned/allowed content.

## Deploy to Vercel

- Preset: **Next.js** (build `npm run build`, output `.next`). Server functions are in `src/app/api/**`.
- Add optional env vars in **Project Settings → Environment Variables**. The app runs fully without them.
- Ensure required native binaries (`ffmpeg`/`ffprobe`, Chromium) are available on the runtime if you
  want the corresponding tools enabled; otherwise they render as disabled.

## Project structure

```
src/
  app/                     # Next.js App Router pages + API routes
    api/{tools,files,health}/
    tools/[slug]/page.tsx
    layout.tsx  page.tsx  not-found.tsx  error.tsx
  components/              # layout, landing, projects, portfolio, tools
  features/tools/
    registry.ts            # metadata + form specs for all 25 tools
    adapters/              # 25 adapters (one scraper each) + index
  server/
    execution/             # child-process runner + bridge + dependency checks
    security/              # URL guard / SSRF, rate limit, input validation
    storage/               # temp store with TTL, upload signature checks
  styles/                  # design tokens + globals
bridge/invoke.mjs          # allowlisted one-file scraper runner
scrapers/                  # the 25 original scraper files (read-only source)
tests/                     # vitest unit/integration tests
```

## Disclaimer

The scraper files are third-party source. External providers can change their APIs, enforce quotas, or
block requests at any time. Results are provided as-is; the app does not guarantee availability or
accuracy, and never bypasses access controls. Download and process only content you own or are
authorized to use.
