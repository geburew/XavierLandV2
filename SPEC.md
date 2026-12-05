# SPEC.md — XavierLand Product & Feature Specification

## 1. Ringkasan produk
**XavierLand** adalah web tools hub dengan satu halaman khusus untuk setiap tool scraper yang ada dalam arsip `scrape(1).zip`. UI mengambil identitas visual dari `assets/xavierland-hero.webp`: maskot bebek ninja berarmor, topi lebar dengan neon merah, latar gelap, dan nuansa cyber.

Tujuan utama: mengubah 25 script yang disediakan menjadi pengalaman web yang konsisten, mudah dipakai, dan transparan terhadap keterbatasan provider. Jangan menganggap seluruh script siap dipanggil dari browser: proses harus berjalan di server.

## 2. Inventaris sumber — pemetaan satu-ke-satu

**Ketentuan:** kolom “File sumber” adalah satu-satunya scraper yang boleh menjalankan fitur tersebut. Jangan menggunakan file lain sebagai engine/fallback untuk fitur yang sama. Nama dan deskripsi berikut bersumber dari komentar/konstanta pada file; detail input-output harus dikonfirmasi dengan membaca implementasi lengkap.

| ID | Nama tampilan | Slug/route | File sumber tunggal | Fungsi yang terlihat dari sumber |
|---|---|---|---|---|
| XL-01 | Web to Prompt | `/tools/web-to-prompt` | `scrape-WebToPrompt.js` | Mengubah URL website publik menjadi prompt dan sistem desain. |
| XL-02 | Link Bypass | `/tools/link-bypass` | `scrape-bypass.js` | Menyelesaikan tautan Linkvertise, Work.ink, Lootlabs, LockR, dan AdMaven melalui RIP.LINKVERTISE.LOL. |
| XL-03 | Website Cloner | `/tools/website-cloner` | `scrape-clonewebsite.js` | Mengambil source website publik (HTML, CSS, JS, asset, source map, dan resource terkait), lalu mengemas hasil ke ZIP dan manifest. |
| XL-04 | AI Image Editor | `/tools/ai-image-editor` | `scrape-editImg.js` | Mengambil/menggunakan katalog model AI photo editor; mendukung mode single dan fusion, input URL/file/base64 melalui mekanisme source. |
| XL-05 | Facebook Downloader | `/tools/facebook-downloader` | `scrape-facebookDownloader.js` | Mengekstrak opsi video MP4 HD/SD dan tautan audio MP3 dari URL video Facebook publik. |
| XL-06 | AI Upscaler | `/tools/ai-upscaler` | `scrape-freeupscaler.js` | Meningkatkan resolusi/kualitas gambar maupun video; source memuat beberapa model/network. |
| XL-07 | GitHub Downloader | `/tools/github-downloader` | `scrape-githubdl.js` | Mengunduh source repository GitHub menjadi ZIP. |
| XL-08 | GitHub Profile Lookup | `/tools/github-profile` | `scrape-githubstalk.js` | Melihat/mencari profil akun GitHub dan informasi profil publik. |
| XL-09 | Instagram Downloader | `/tools/instagram-downloader` | `scrape-igdl.js` | Mengambil media dari URL Instagram, termasuk post, Reels, Story publik, Highlight, foto/video, dan carousel sesuai dukungan aktual provider. |
| XL-10 | MediaFire Downloader | `/tools/mediafire-downloader` | `scrape-mediafiredl.js` | Mengunduh file dari tautan MediaFire. |
| XL-11 | Remini Video HD | `/tools/remini-video-hd` | `scrape-remini-video-hd.js` | Meningkatkan/memperbaiki kualitas video; source menyebut native `ffmpeg`/`ffprobe`. |
| XL-12 | Remini Photo Enhancer | `/tools/remini-photo-enhancer` | `scrape-remini.js` | Meningkatkan/memperbaiki kualitas foto menggunakan AI. |
| XL-13 | Background Remover | `/tools/background-remover` | `scrape-removebg.js` | Menghapus background gambar; source memuat model U2-Net full/lite dan batas input 25 MB. |
| XL-14 | AI Image Detector | `/tools/ai-image-detector` | `scrape-scan-ai-slop.js` | Menganalisis apakah gambar terindikasi AI-generated/AI slop menggunakan model yang tersedia. Hasil bukan kepastian forensik. |
| XL-15 | Spotify Downloader | `/tools/spotify-downloader` | `scrape-spotifydownloader.js` | Mengambil tautan unduh musik dari Spotify melalui SpotiDown; source menyebut link MP3 dapat kedaluwarsa sekitar 1 jam. |
| XL-16 | MLBB Account Lookup | `/tools/mlbb-account-lookup` | `scrape-stalkml.js` | Lookup akun Mobile Legends berdasarkan data input seperti ID/zone/nickname sesuai parser source. |
| XL-17 | TikTok Profile Lookup | `/tools/tiktok-profile` | `scrape-tikip.js` | Mencari informasi akun TikTok dari username: ID, nickname, followers, following, likes, jumlah video, region/tanggal jika tersedia, engagement bila ada. |
| XL-18 | TikTok Downloader | `/tools/tiktok-downloader` | `scrape-tikosaApp.js` | Mengambil media TikTok: video, HD, watermark, audio, cover, atau foto sesuai response provider. |
| XL-19 | TikTok Sticker Extractor | `/tools/tiktok-sticker-extractor` | `scrape-tiktokstiker.js` | Membaca komentar pada video TikTok dan mengambil sticker asset yang ditemukan; source menyebut dukungan animasi. |
| XL-20 | Catbox File Uploader | `/tools/catbox-uploader` | `scrape-toUrl.js` | Mengunggah file yang didukung ke Catbox dan menghasilkan URL langsung; source memuat batas 200 MB dan blokir ekstensi `.exe`, `.scr`, `.cpl`, `.jar`. |
| XL-21 | Perchance Text to Image | `/tools/perchance-image-generator` | `scrape-txt2img.js` | Membuat gambar dari prompt teks dengan pilihan style, rasio/bentuk, dan jumlah hasil sesuai metadata source. |
| XL-22 | Pollinations Image Generator | `/tools/pollinations-image-generator` | `scrape-txtimg.js` | Membuat gambar dari prompt teks melalui image.pollinations.ai; source mengambil daftar model dan parameter. |
| XL-23 | Unblur AI | `/tools/unblur-image` | `scrape-unblurimg.js` | Memperjelas gambar buram; source menyebut kuota anonim utama 3 gambar/hari/IP dan fallback service internal pada file yang sama. |
| XL-24 | Wink AI Enhancer | `/tools/wink-ai-enhancer` | `scrape-wink.js` | Metadata mode HD/Ultra HD/AI UHD dan proses enhance. **Proses enhance membutuhkan cookie/sesi login Wink valid**; tanpa itu tidak boleh ditampilkan seolah siap digunakan. |
| XL-25 | YouTube Converter | `/tools/youtube-converter` | `scrape-y2mate.js` | Mengonversi URL video/Shorts YouTube ke MP3 atau MP4 sesuai format yang didukung. |

## 3. Detail spesifikasi tiap halaman tool

Semua halaman tool harus menggunakan layout konsisten:
1. Breadcrumb `Home / Projects / [Nama tool]`.
2. Header: nama tool, deskripsi satu kalimat, label kategori, label `SOURCE: [filename]`.
3. Panel input sesuai source; jangan menampilkan input generik yang tidak relevan.
4. Panel opsi hanya untuk parameter yang benar-benar didukung source.
5. Tombol aksi utama dengan loading state dan disabled state ketika input invalid.
6. Panel hasil yang menampilkan data aktual dari scraper, preview media bila aman, metadata, dan download/copy action jika hasil menyediakan URL/file.
7. Panel “Cara menggunakan”, “Catatan & batasan”, dan error yang umum.
8. Tampilkan atribusi/provider seperlunya, tetapi jangan mengklaim XavierLand memiliki provider eksternal.
9. Jangan pernah menampilkan endpoint internal, cookie, token, atau konfigurasi rahasia.

### XL-01 — Web to Prompt
- Input utama: URL website publik.
- Output: prompt dan sistem desain yang dikembalikan file sumber.
- UI: URL field, tombol Analyze website, status analisis, output prompt dalam code/text panel, tombol copy.
- Jangan menjanjikan seluruh halaman website bisa diproses jika source hanya menghasilkan data dari target URL.
- Validasi URL publik dan cegah SSRF.

### XL-02 — Link Bypass
- Input: satu URL atau daftar URL jika fungsi batch dalam source benar-benar digunakan.
- Platform yang disebut source: Linkvertise, Work.ink, Lootlabs, LockR, AdMaven (dukungan AdMaven parsial).
- Output: status/platform dan destination URL jika resolver mengembalikannya.
- Jangan bypass autentikasi, pembayaran, atau proteksi akses privat. Gunakan hanya tautan yang pengguna berhak akses.
- Batch mode hanya ditampilkan bila integrasi `bypassBatch` terbukti kompatibel.

### XL-03 — Website Cloner
- Input: URL website publik.
- Output: ZIP hasil crawl dan manifest JSON jika file menghasilkan keduanya.
- Jelaskan batasan same-origin, asset eksternal, source map, ukuran, robots/izin, dan halaman yang gagal.
- Jangan menjadikan hasil clone sebagai sarana menyalin situs privat/berhak cipta tanpa izin. Minta pengguna memastikan hak penggunaan.
- Preview manifest dan ukuran/daftar file jika tersedia; jangan mengekstrak ZIP di browser tanpa pembatasan.

### XL-04 — AI Image Editor
- Input: satu gambar untuk mode single; 2–5 gambar untuk fusion sesuai validasi source.
- Pilihan model harus berasal dari katalog aktual source, yang terlihat memuat antara lain Flux Kontext, Nano Banana, Seedream, Flux 2 Pro, Nano Banana Pro, P Image Edit.
- Mode GET/POST dan URL/file/base64 hanya ditampilkan jika didukung source.
- Tampilkan syarat login/credits per model jika `free`/token logic source menyatakan demikian.
- Output: hasil edit/job/status yang benar-benar dikembalikan.
- Jangan mengirim file gambar ke log.

### XL-05 — Facebook Downloader
- Input: URL video Facebook publik.
- Output: pilihan MP4 HD/SD dan MP3 jika response menyediakan.
- Render pilihan format sebagai tombol download terpisah.
- Hanya konten publik dan konten yang pengguna berhak unduh.

### XL-06 — AI Upscaler
- Input: gambar atau video sesuai jalur input yang didukung file.
- Opsi model/network harus diambil dari daftar source (mis. small/medium/large, detail-small/detail-medium, xl/xs); jangan hardcode daftar baru.
- Tampilkan ringkasan file, tipe media, ukuran, format, model yang dipakai, serta output metadata jika dikembalikan.
- Source berisi pemrosesan WebSR/model weights; pastikan runtime server memenuhi kebutuhan sebelum mengaktifkan tombol.
- Jangan mengklaim GPU/hardware acceleration bila source melaporkan runtime CLI tanpa dukungan tersebut.

### XL-07 — GitHub Downloader
- Input: URL repository GitHub.
- Output: file ZIP source repository, nama repository, ukuran/metadata jika ada.
- Validasi URL repository dan jangan menerima URL sembarang sebagai mirror downloader.
- Beri catatan batasan repository privat/auth jika source tidak mendukung token.

### XL-08 — GitHub Profile Lookup
- Input: username atau query pencarian yang diterima parser source.
- Output: profil publik (username, nama, bio, statistik yang tersedia).
- Jangan tampilkan data yang tidak ada; gunakan “Tidak tersedia” untuk null.
- Tidak boleh menyebutnya sebagai akses ke data privat.

### XL-09 — Instagram Downloader
- Input: URL Instagram.
- Output: media item satu atau lebih, jenis media, nama file/tautan sesuai response.
- Story/Highlight hanya jika provider berhasil mengembalikan dan kontennya publik/diizinkan.
- Source mencatat kemungkinan CAPTCHA/Cloudflare dan fallback Chromium headless. Jangan mencoba mengakali akses privat; tangani CAPTCHA/blocked dengan error aman.
- Tampilkan pesan provider sedang membatasi akses jika relevan, bukan retry tanpa batas.

### XL-10 — MediaFire Downloader
- Input: URL share MediaFire.
- Output: nama file, ukuran dan direct download URL jika source menemukannya.
- Jangan mem-proxy file besar melalui memory tanpa streaming dan batas ukuran.

### XL-11 — Remini Video HD
- Input: file video yang sesuai validasi source.
- Output: video yang diproses dan metadata.
- Runtime memerlukan `ffmpeg` dan `ffprobe` menurut komentar source. Periksa binary saat startup dan nonaktifkan fitur dengan pesan jelas jika tidak ada.
- Terapkan batas durasi/ukuran dan cleanup file sementara.

### XL-12 — Remini Photo Enhancer
- Input: satu file foto.
- Output: foto hasil enhance dan metadata.
- Source menggunakan Jimp serta dependency lain yang harus diverifikasi dari seluruh file.
- Jangan tampilkan slider before/after jika hasil asli dan hasil output tidak tersedia.

### XL-13 — Background Remover
- Input: satu gambar.
- Output: PNG transparan/hasil file sesuai source.
- Batas source: maksimum input 25 MB. Model full sekitar 176 MB atau lite sekitar 4.5 MB; jelaskan bahwa model bisa perlu diunduh oleh runtime.
- Tampilkan preview original dan hasil hanya jika keduanya tersedia. Berikan pilihan engine hanya jika source mengeksposnya.

### XL-14 — AI Image Detector
- Input: satu gambar.
- Output: hasil analisis dan model/score/indikator jika source mengembalikannya.
- Beri disclaimer: deteksi AI probabilistik, dapat salah positif/negatif, bukan bukti pasti.
- Jangan membuat persentase confidence jika source tidak menyediakannya.

### XL-15 — Spotify Downloader
- Input: URL Spotify track/album/playlist sesuai parser source.
- Output: track metadata dan download URL jika tersedia.
- Source menyebut link MP3 kira-kira berlaku 1 jam; tampilkan peringatan link sementara.
- Jangan menyimpan atau mendistribusikan katalog musik tanpa izin; jelaskan penggunaan yang sah.

### XL-16 — MLBB Account Lookup
- Input: User ID dan Zone ID atau format gabungan yang didukung parser; nickname bila source meminta/menyediakan.
- Output: identitas/validasi akun yang dikembalikan API.
- Jangan meminta password, OTP, atau kredensial akun.
- Jelaskan hasil lookup bukan akses akun dan bukan jaminan kepemilikan.

### XL-17 — TikTok Profile Lookup
- Input: username TikTok (dengan atau tanpa `@` jika parser menerima).
- Output: user ID, nickname, followers, following, total likes, jumlah video, region, tanggal pembuatan, engagement jika tersedia.
- Semua field opsional harus mengikuti response; jangan mengarang.
- Hormati privasi dan hanya data publik.

### XL-18 — TikTok Downloader
- Input: URL video TikTok.
- Opsi/output: video tanpa watermark/HD, video watermark, audio, cover, foto/slideshow jika benar-benar ada di response source.
- Render media sesuai tipe; jangan paksa seluruh output sebagai MP4.
- Hanya konten yang pengguna berhak unduh.

### XL-19 — TikTok Sticker Extractor
- Input: URL video TikTok.
- Output: sticker yang terdeteksi dari komentar yang tersedia; mungkin gambar atau animasi.
- Tampilkan daftar sticker, preview aman, dan download masing-masing jika URL tersedia.
- Komentar/sticker mungkin tidak tersedia karena batas API, video privat, atau perubahan TikTok.

### XL-20 — Catbox File Uploader
- Input: file upload.
- Format: file yang diizinkan Catbox/source; blokir ekstensi `.exe`, `.scr`, `.cpl`, `.jar`.
- Batas source: 200 MB.
- Opsional userhash hanya jika source memang menyediakan dan konfigurasi server aman.
- Output: URL langsung, tombol copy, metadata file.
- Jangan mengunggah file berbahaya/ilegal atau file tanpa hak.

### XL-21 — Perchance Text to Image
- Input: prompt teks.
- Opsi: art style, shape/aspect, jumlah output, hanya berdasarkan metadata/argumen yang ada di source.
- Output: gambar yang berhasil dibuat.
- Source menggunakan `playwright-core`/Chromium, Xvfb dan state browser; verifikasi kebutuhan runtime, versi Chromium, dan biaya resource.
- Challenge/anti-bot bukan alasan untuk mengakali akses; jika provider menolak, tampilkan error.
- Jangan mengasumsikan browser tersedia di serverless environment.

### XL-22 — Pollinations Image Generator
- Input: prompt teks.
- Opsi: model, width, height, seed, enhance/private/nologo/format hanya jika source mendukung dan aman.
- Model list harus dimuat dari source/API, bukan daftar statis yang tidak diverifikasi.
- Output: image bytes/URL dan metadata sesuai hasil.
- Terapkan moderasi prompt dan kebijakan konten.

### XL-23 — Unblur AI
- Input: satu gambar.
- Output: gambar lebih jelas dan status provider.
- Source menyebut kuota anonim 3 gambar per hari per IP dan mekanisme fallback tiga tahap dalam file yang sama. Jangan menambah fallback dari scraper lain.
- Tampilkan kegagalan kuota/limit dengan jujur; jangan menjanjikan kuota pasti tersedia.

### XL-24 — Wink AI Enhancer
- Input: metadata dapat dibaca tanpa sesi; proses enhance memerlukan gambar, mode, dan sesi login Wink yang valid.
- Mode yang disebut: HD, Ultra HD, AI UHD.
- **Kondisi penting:** tanpa cookie/token sah dari pemilik, halaman hanya menampilkan informasi mode dan status “Enhance memerlukan sesi login Wink”; jangan membuat tombol palsu yang gagal.
- Credential disimpan hanya di secret server-side, bukan input publik atau browser.
- Jangan meminta pengguna memasukkan cookie ke form web publik.

### XL-25 — YouTube Converter
- Input: URL YouTube video/Shorts.
- Opsi: MP3 atau MP4 dan kualitas hanya jika daftar format tersedia dari source.
- Output: file/tautan konversi dan metadata.
- Tampilkan error provider, format tidak tersedia, dan expiry jika diketahui.
- Hanya gunakan untuk konten yang pengguna miliki atau yang diizinkan pemegang hak.

## 4. Landing page `/`
- Brand: XavierLand.
- Hero menggunakan `assets/xavierland-hero.webp` sebagai gambar utama. Pertahankan rasio dan crop yang menjaga maskot terlihat.
- Headline bertipe typewriter: teks muncul per karakter, cursor neon berkedip. Buat animasi berbeda dari card katalog.
- Copy singkat: “XavierLand brings practical web tools for creators and developers — download, enhance, inspect, and generate from one focused workspace.”
- Dua tombol hero:
  1. `Explore Project` → `/projects`
  2. `Developer Portfolio` → `/portfolio`
- Latar charcoal, glow merah, elemen glass gelap, garis/border brutalist.
- Tambahkan ringkasan fungsi dan kategori tools; angka kategori harus dihitung dari inventory, bukan ditulis manual jika mudah.
- Animasi ambient loop lembut; hormati `prefers-reduced-motion`.

## 5. Projects page `/projects`
- Grid responsif berisi 25 project cards, satu card per inventory ID.
- Setiap card: nama tool, deskripsi singkat spesifik, kategori, ikon konsisten, CTA `Open Tool`, watermark kecil `XavierLand`.
- Card memiliki animasi loop yang terus berulang ketika halaman aktif: glow/scanline/float sangat halus. Hover state memperjelas interaksi.
- Tambahkan search/filter kategori jika berguna; jangan menyembunyikan tools dari katalog.
- Jangan memberi status “Online/Working” kecuali status health check benar-benar diuji.

Kategori yang disarankan (boleh disesuaikan tanpa mengubah pemetaan scraper):
- Downloader & Link: XL-02, XL-05, XL-07, XL-09, XL-10, XL-15, XL-18, XL-20, XL-25.
- Image & Video AI: XL-04, XL-06, XL-11, XL-12, XL-13, XL-14, XL-21, XL-22, XL-23, XL-24.
- Profile & Lookup: XL-08, XL-16, XL-17.
- Web Utilities: XL-01, XL-03, XL-19.

## 6. Portfolio `/portfolio`
- Heading: `Azka Athafariz Xavier`.
- Intro sesuai brief: developer yang menyukai bidang IT, vibe coding, dan pengembangan full-stack.
- Buat section “Full-stack toolkit” dengan cards minimal untuk:
  - HTML — struktur halaman web.
  - CSS — visual, layout, responsive design, animation.
  - JavaScript — interaktivitas dan logic web.
  - TypeScript — JavaScript dengan type safety.
  - React — komponen UI.
  - Next.js — framework React untuk web full-stack.
  - Node.js — runtime backend JavaScript.
  - Python — automation, scripting, backend/data tasks.
  - PHP — backend web.
  - SQL — query dan pengelolaan database relasional.
  - Database — penyimpanan dan pengambilan data.
- Tampilkan sebagai teknologi/stack, bukan klaim sertifikasi atau bukti pengalaman. Tingkat kemampuan jangan dibuat-buat.
- Tampilkan XavierLand sebagai featured project. Tambahkan kontak hanya bila diberikan.

## 7. UI state dan komponen bersama
- `AppShell`, `Header`, `Footer`, `Breadcrumbs`, `ToolLayout`, `ToolInput`, `UploadDropzone`, `UrlInput`, `ResultPanel`, `ProgressStatus`, `ErrorNotice`, `ProjectCard`, `PortfolioSkillCard`.
- Tool-specific form components harus tetap spesifik; shared component hanya untuk presentasi/validasi generik.
- Status proses: idle, validating, submitting, processing, retrieving, success, error. Hanya tampilkan state yang bisa diketahui.
- Hasil harus tahan terhadap URL/file tidak valid, response kosong, response tidak dikenal, dan provider error.

## 8. Acceptance criteria
1. Landing, projects, portfolio, dan seluruh 25 route tool dapat dibuka.
2. Ada tepat 25 mapping tool-to-source, masing-masing unik dan satu file.
3. Tidak ada satu route tool pun yang memanggil scraper lain.
4. Setiap tool memiliki deskripsi, input, output, batasan, dan error state yang spesifik.
5. Fitur yang memerlukan cookie/Chromium/FFmpeg/model weights ditandai dan tidak pura-pura aktif bila dependency belum tersedia.
6. Hero image yang disediakan dipakai pada landing.
7. Dua CTA landing menuju route benar.
8. Portfolio menyebut Azka Athafariz Xavier dan memiliki kartu penjelasan teknologi.
9. Card projects memiliki watermark XavierLand kecil dan animasi loop yang aksesibel.
10. Build, lint, typecheck, dan test lulus; README menjelaskan konfigurasi.
