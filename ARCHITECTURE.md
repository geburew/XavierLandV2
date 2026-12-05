# ARCHITECTURE.md — XavierLand

## 1. Prinsip arsitektur
XavierLand adalah aplikasi web dengan frontend responsif dan backend server-side. File scraper dari arsip adalah engine yang sudah disediakan. Browser tidak boleh mengimpor atau menjalankan scraper secara langsung karena scraper memakai Node.js, filesystem, network client, Chromium, dan/atau binary native.

**Invariant utama:** satu route tool → satu adapter → satu file scraper asli. Tidak ada shared scraper engine dan tidak ada fallback silang antar-file.

## 2. Struktur direktori yang disarankan

```text
xavierland/
├─ public/
│  └─ images/
│     └─ xavierland-hero.webp
├─ src/
│  ├─ app/
│  │  ├─ page.tsx                    # landing
│  │  ├─ projects/page.tsx
│  │  ├─ portfolio/page.tsx
│  │  ├─ tools/[slug]/page.tsx       # server-rendered tool shell
│  │  └─ api/tools/[slug]/route.ts   # API dispatcher
│  ├─ components/
│  │  ├─ layout/
│  │  ├─ landing/
│  │  ├─ projects/
│  │  ├─ portfolio/
│  │  └─ tools/
│  ├─ features/
│  │  └─ tools/
│  │     ├─ registry.ts              # metadata/slug/source mapping only
│  │     ├─ schemas/                  # input validation only
│  │     └─ adapters/                 # 25 thin adapters, one source each
│  ├─ server/
│  │  ├─ execution/
│  │  ├─ security/
│  │  ├─ storage/
│  │  └─ rate-limit/
│  └─ styles/
│     └─ tokens.css
├─ scrapers/
│  ├─ scrape-WebToPrompt.js
│  ├─ ... (25 file asli, nama tidak diubah)
│  └─ scrape-y2mate.js
├─ assets-original/
│  └─ README.md                      # provenance/catatan source
├─ tests/
├─ .env.example
├─ README.md
├─ AGENTS.md
├─ SPEC.md
└─ ARCHITECTURE.md
```

Folder ini adalah rekomendasi struktur, bukan klaim bahwa semua file sudah kompatibel dengan Next.js. Simpan file sumber asli tanpa mengubah nama. Gambar referensi yang disertakan dalam paket ini harus disalin ke `public/images/xavierland-hero.webp` saat implementasi.

## 3. Alur request

```mermaid
flowchart TD
  U[Browser] --> P[Next.js Page]
  P --> R[Tool Registry]
  U --> API[POST /api/tools/:slug]
  API --> AUTH[Rate Limit + Input Validation]
  AUTH --> AD[Adapter spesifik tool]
  AD --> SRC[Exactly one original scraper file]
  SRC --> EXT[External provider]
  EXT --> SRC
  SRC --> AD
  AD --> SAFE[Normalize result + sanitize output]
  SAFE --> TEMP[Temporary result storage if needed]
  TEMP --> API
  API --> U
```

1. Browser mengirim input ke API route tool.
2. Server mengenali slug dari registry allowlist.
3. Server melakukan rate limit, validasi schema, validasi file/URL, dan pemeriksaan dependency.
4. Adapter khusus memanggil tepat satu file scraper.
5. Hasil dinormalisasi tanpa mengubah makna source.
6. File hasil disimpan sementara/streaming sesuai tipe; response hanya mengirim data yang diperlukan.
7. Cleanup menghapus file sementara setelah TTL.

## 4. Tool registry
Registry hanya menyimpan metadata, bukan logika scraping. Setiap record minimal:
- `id`, `name`, `slug`, `description`, `category`.
- `sourceFile` (nama file tunggal dari inventory).
- `inputKind` (url, text, image, video, file, atau kombinasi yang sudah diverifikasi).
- `availability` (ready, requires-auth, requires-browser, requires-native-binary, unverified).
- `limits` (hanya batas yang benar-benar ditemukan atau dikonfigurasi).
- `adapterKey`.

Validasi startup/test:
- Setiap `sourceFile` harus ada.
- Tidak boleh ada dua record dengan source file yang sama jika requirement satu fitur-satu file berarti satu-to-one.
- Semua 25 ID inventory harus terdaftar tepat satu kali.
- Adapter hanya boleh mengimpor satu file scraper.
- Registry tidak boleh menerima nama file atau module path dari user.

## 5. Adapter dan eksekusi
### Import langsung
Gunakan hanya bila file mengekspor fungsi yang stabil, tidak mengeksekusi CLI saat import, tidak menulis ke shared path, dan module format kompatibel. Verifikasi semua kondisi lewat source.

### Child process
Untuk file CLI-only atau yang punya side effect saat import:
- Jalankan `process.execPath` dengan path file yang sudah di-hardcode/allowlist.
- Argumen harus berupa array terpisah, bukan shell string.
- `shell: false`, timeout, maxBuffer/stream limit, concurrency limit.
- Gunakan working directory sementara per request.
- Parse output berdasarkan format yang benar-benar dikeluarkan file (JSON/stdout/file output); jangan menebak.
- Hentikan process tree ketika timeout atau client membatalkan request.
- Jangan mengizinkan user mengirim command, path, atau nama file.
- Jika CLI tidak memberi output yang bisa diintegrasikan, lakukan perubahan minimal pada file scraper yang sama dan tambahkan exported function; jangan menambah scraper kedua.

### Normalisasi
Buat response envelope aplikasi yang konsisten tanpa mengarang data:
- `ok`: boolean.
- `toolId`: inventory ID.
- `data`: nilai aktual dari source.
- `files`: file result metadata/temporary download route jika ada.
- `message`: pesan aman untuk UI.
- `requestId`: korelasi log.
Field di dalam `data` harus mengikuti output aktual. Jangan memaksa semua hasil menjadi `downloadUrl`.

## 6. Pemetaan adapter satu-ke-satu

| Adapter key | Source file tunggal |
|---|---|
| `webToPrompt` | `scrape-WebToPrompt.js` |
| `linkBypass` | `scrape-bypass.js` |
| `websiteCloner` | `scrape-clonewebsite.js` |
| `aiImageEditor` | `scrape-editImg.js` |
| `facebookDownloader` | `scrape-facebookDownloader.js` |
| `aiUpscaler` | `scrape-freeupscaler.js` |
| `githubDownloader` | `scrape-githubdl.js` |
| `githubProfile` | `scrape-githubstalk.js` |
| `instagramDownloader` | `scrape-igdl.js` |
| `mediafireDownloader` | `scrape-mediafiredl.js` |
| `reminiVideoHd` | `scrape-remini-video-hd.js` |
| `reminiPhotoEnhancer` | `scrape-remini.js` |
| `backgroundRemover` | `scrape-removebg.js` |
| `aiImageDetector` | `scrape-scan-ai-slop.js` |
| `spotifyDownloader` | `scrape-spotifydownloader.js` |
| `mlbbLookup` | `scrape-stalkml.js` |
| `tiktokProfile` | `scrape-tikip.js` |
| `tiktokDownloader` | `scrape-tikosaApp.js` |
| `tiktokStickerExtractor` | `scrape-tiktokstiker.js` |
| `catboxUploader` | `scrape-toUrl.js` |
| `perchanceImageGenerator` | `scrape-txt2img.js` |
| `pollinationsImageGenerator` | `scrape-txtimg.js` |
| `unblurImage` | `scrape-unblurimg.js` |
| `winkAiEnhancer` | `scrape-wink.js` |
| `youtubeConverter` | `scrape-y2mate.js` |

Tidak boleh ada adapter generik yang memilih scraper berdasarkan input user. Slug menentukan adapter dan file sumber secara statis.

## 7. File upload & temporary storage
- Gunakan streaming multipart; jangan memuat file besar ke RAM tanpa kebutuhan source.
- Validasi ekstensi, MIME, magic bytes, dan ukuran.
- Nama file acak di server; abaikan path dari nama file pengguna.
- Simpan di direktori non-public, per-request.
- Jangan mengirim path filesystem ke browser.
- Unduhan melewati route terkontrol dengan token singkat/opaque; token tidak mengungkap path.
- TTL dan cleanup terjadwal; cleanup juga berjalan setelah error.
- Jangan cache file pribadi di CDN.

Batas yang diketahui dari komentar/config:
- Catbox uploader: 200 MB; ekstensi `.exe`, `.scr`, `.cpl`, `.jar` diblokir.
- Background remover: 25 MB.
- Unblur AI: kuota anonim source menyebut 3 gambar/hari/IP.
Batas lain harus dibaca dari source dan diverifikasi, jangan menebak.

## 8. Security boundary
### SSRF
Untuk URL input:
- Hanya `https:`/`http:` jika memang source mendukung.
- Parse URL dengan parser standar; allowlist domain provider/target yang diperlukan.
- Resolve DNS dan blok IP loopback, private, link-local, multicast, reserved, cloud metadata.
- Validasi setiap redirect dan DNS resolution ulang.
- Batasi jumlah redirect, response bytes, content type, dan timeout.
- Jangan mengizinkan URL file, data, javascript, ftp, atau protocol arbitrary kecuali file source secara eksplisit membutuhkan input base64 melalui field terpisah.

### Secrets
- Wink session disimpan sebagai `WINK_COOKIE` atau mekanisme server secret yang benar-benar digunakan file, hanya server-side.
- API token provider (jika ada) tidak pernah dikirim ke browser.
- `.env.example` berisi placeholder saja.
- Mask secret di error/log.

### Abuse protection
- Rate limit per IP/user, concurrency caps per tool, upload caps, timeout, abuse monitoring.
- CAPTCHA hanya untuk proteksi XavierLand sendiri bila dibutuhkan; jangan bypass challenge provider.
- Konten dan penggunaan harus sesuai hukum, privasi, dan hak cipta.
- Jangan menyimpan profil/URL/file lebih lama dari kebutuhan.

## 9. Runtime requirements yang harus diverifikasi
| Source | Catatan runtime dari file |
|---|---|
| `scrape-txt2img.js` | `playwright-core`, Chromium, kemungkinan Xvfb/browser state; bukan target ideal untuk serverless tanpa konfigurasi browser. |
| `scrape-remini-video-hd.js` | `ffmpeg` dan `ffprobe` disebut secara eksplisit. |
| `scrape-removebg.js` | Model ONNX U2-Net full/lite dan library pendukung; model full besar. |
| `scrape-freeupscaler.js` | Pemrosesan WebSR/model weights; verifikasi kompatibilitas runtime dan resource. |
| `scrape-wink.js` | Mode enhance memerlukan cookie/sesi login Wink valid; metadata mode dapat dibaca terpisah. |
| `scrape-spotifydownloader.js` | Link MP3 dari provider disebut memiliki masa aktif sekitar satu jam. |
| `scrape-unblurimg.js` | Kuota anonim provider terbatas menurut komentar source. |
| `scrape-igdl.js` | Source menyebut kemungkinan CAPTCHA/Cloudflare dan fallback Chromium; jangan mengakali autentikasi/proteksi. |

Jangan menyimpulkan bahwa seluruh dependency sudah tersedia hanya dari daftar import awal. Audit `require` dinamis, executable, model, dan binary pada setiap file.

## 10. Rekomendasi deployment
- Frontend: Next.js pada platform web seperti Vercel dapat digunakan untuk halaman dan API ringan.
- Heavy jobs (Chromium, FFmpeg, model besar, file besar, proses panjang) sebaiknya berjalan pada worker Node.js persisten/container terpisah, bukan dipaksa ke serverless function.
- Jika menambahkan worker, worker hanya menjalankan adapter dan file scraper yang dipetakan; tidak menjadi scraper alternatif.
- Simpan metadata job di database bila proses asynchronous diperlukan; simpan file di object storage dengan lifecycle/TTL.
- Jangan menjanjikan semua fitur berjalan di Vercel tanpa uji runtime per file.
- Sediakan health check per tool untuk memeriksa dependency lokal tanpa mengeksekusi request scraping berbayar/berisiko.

## 11. Design system
### Tokens (arah visual)
- `--bg`: near-black charcoal.
- `--surface`: #17191f / dark graphite.
- `--surface-glass`: rgba(25, 27, 34, 0.72).
- `--accent-red`: vivid neon red/coral.
- `--accent-red-soft`: muted red glow.
- `--text`: warm off-white.
- `--muted`: cool gray.
- `--line`: rgba(255,255,255,0.16).
- `--hard-shadow`: dark offset shadow for brutalist edges.
Final color values boleh disesuaikan agar kontras aksesibel dan konsisten dengan hero image.

### Visual rules
- Brutalist cards: border tegas, offset shadow, layout modular.
- Glass: hanya panel tertentu, bukan seluruh halaman.
- Neon red: CTA, active state, focus, small highlights.
- Hero image harus menjadi visual utama; gunakan overlay gelap/gradient seperlunya agar teks jelas.
- Card project: watermark kecil `XavierLand`, animated glow/scanline/float loop.
- Landing: typewriter text reveal dengan timing dan cursor berbeda dari cards.
- Reduced motion: hentikan loop/transform, tampilkan state statis.
- Hindari animasi berat yang membuat scroll atau form lag.

## 12. Test architecture
- Unit: registry uniqueness, schema validation, URL security, filename sanitization, response mapping.
- Adapter contract: mock scraper return/error; pastikan satu adapter tidak import source lain.
- Integration: setiap source diuji terpisah dengan fixture/mock provider; jangan melakukan beban berulang ke layanan live.
- Runtime smoke tests: Chromium, FFmpeg, model weights, environment secrets.
- E2E: landing CTA, projects card navigation, 25 tool pages, invalid input, upload validation, result rendering, error state, responsive viewport, reduced motion.
- CI harus memverifikasi seluruh source file hadir dan 25 mapping tepat.
