# AGENTS.md — XavierLand

## 1. Peran dan tujuan
Kamu adalah AI software engineer yang membangun **XavierLand**, sebuah web tools hub dari 25 scraper yang disediakan di arsip `scrape(1).zip`. Implementasikan aplikasi nyata yang bisa dijalankan, bukan mockup statis. Pemilik/developer yang ditampilkan pada portfolio: **Azka Athafariz Xavier**.

Sumber implementasi fitur adalah file JavaScript di arsip. Baca file yang bersangkutan sebelum mengubah atau mengintegrasikannya. Jangan menebak endpoint, parameter, response shape, batas ukuran, dependency, maupun kemampuan yang tidak tertulis/terbukti di source.

## 2. Aturan mutlak: satu fitur = satu file scraper
- Setiap fitur hanya boleh menggunakan **satu** file scraper asli yang tercantum pada tabel `SPEC.md`.
- Jangan menggabungkan dua scraper untuk membuat satu fitur. Jangan memakai scraper lain sebagai fallback tersembunyi.
- Jangan menduplikasi atau menyalin isi scraper ke file engine baru. Integrasikan file aslinya secara langsung melalui import jika kompatibel, atau jalankan file aslinya sebagai child process jika file hanya menyediakan CLI.
- Adapter HTTP, validasi input, autentikasi web, penyimpanan sementara, dan komponen UI boleh dibuat, tetapi adapter hanya menjadi jembatan ke **satu file scraper yang ditetapkan**. Adapter tidak boleh mengimplementasikan ulang scraping.
- Jika satu file memiliki dua mode yang memang sudah ada (misalnya metadata dan proses), keduanya tetap bagian dari satu fitur/file tersebut.
- Jangan mengklaim fitur bekerja sebelum jalur integrasi file aslinya benar-benar diuji.
- Jika fungsi ekspor tidak tersedia, periksa entry point/CLI file. Jangan mengarang nama fungsi. Jika CLI pun tidak dapat dipakai sebagai server, dokumentasikan kendala dan lakukan perubahan minimal pada file yang sama agar bisa dipanggil programatis; jangan membuat scraper kedua.

## 3. Baca sumber sebelum coding
1. Ekstrak `scrape(1).zip` ke direktori sumber, pertahankan nama file asli.
2. Baca seluruh 25 file, termasuk bagian akhir, export, argumen CLI, dependency, dan batasan.
3. Cocokkan implementasi dengan inventaris di `SPEC.md`.
4. Buat catatan untuk tiap file: module system (CJS/ESM), entry point, input, output, dependency native, timeout, kebutuhan browser/cookie, dan risiko provider.
5. Jangan menimpa file sumber asli tanpa backup dan alasan teknis yang jelas.

## 4. Produk dan navigasi
- Nama produk: **XavierLand**.
- Route publik: `/` landing page, `/projects` katalog tools, `/portfolio` profil developer.
- Setiap tool mempunyai halaman sendiri dengan URL stabil dan nama sendiri, misalnya `/tools/instagram-downloader`, `/tools/remove-background`, dan seterusnya. Gunakan slug konsisten dari `SPEC.md`.
- Semua halaman tool harus punya judul, deskripsi, input, kontrol sesuai kemampuan file, tombol proses, status/progress, hasil, aksi unduh/salin bila relevan, validasi, error state, dan penjelasan fungsi.
- Jangan tampilkan tombol atau kontrol yang tidak didukung file.
- Katalog project menampilkan satu card untuk setiap tool. Card mengarah ke halaman tool yang tepat.
- Sediakan navigasi kembali, breadcrumb, halaman 404, loading, empty state, dan error boundary.

## 5. Desain visual wajib
Gunakan **neo-brutalism + red cyber aesthetic + glassmorphism terukur**, terinspirasi dari gambar `assets/xavierland-hero.webp`.
- Palet dasar: charcoal/near-black, merah neon/coral sebagai aksen utama, putih hangat untuk teks, abu-abu metalik, dan sedikit warna pendamping yang kontras. Tentukan token warna konsisten; jangan memakai gradien berlebihan.
- Panel/card: border tegas 1–2 px, shadow keras/brutalist, sudut tidak terlalu bulat; lapisan glass gelap dengan blur halus hanya untuk panel overlay.
- Visual hero: gambar maskot bebek ninja cyber dengan topi lebar bercahaya merah menjadi focal point. Gunakan file gambar yang disertakan; jangan mengganti dengan gambar generik. Pastikan teks tetap terbaca dan gambar tidak tertutup secara buruk.
- Tipografi: display futuristik/geometrik untuk headline, sans-serif jelas untuk isi, monospace untuk label teknis.
- Desktop dan mobile wajib responsif; desain mobile-first, tidak ada overflow horizontal.
- Animasi harus halus dan performant, `prefers-reduced-motion` dihormati. “Terus bergerak” berarti loop berulang saat halaman terbuka, bukan animasi yang mengabaikan pengaturan aksesibilitas.
- Landing: headline/typewriter yang memunculkan teks satu per satu, cursor berkedip, animasi berbeda dari katalog; hero ambience/particle/glow bergerak perlahan.
- Project cards: animasi loop berkelanjutan yang lembut (misalnya scanline/glow/float ringan), hover tilt terbatas, watermark kecil bertuliskan `XavierLand` pada setiap card. Jangan membuat animasi mengganggu keterbacaan.
- Jangan menggunakan autoplay audio.

## 6. Landing page
- Menampilkan logo/wordmark XavierLand dan hero image yang diberikan.
- Dua CTA utama saja pada hero: **Explore Project** menuju `/projects`, dan **Developer Portfolio** menuju `/portfolio`.
- Tambahkan penjelasan ringkas yang ditulis untuk produk: XavierLand adalah kumpulan web tools untuk mengunduh, memproses, menganalisis, dan membuat konten digital menggunakan scraper yang tersedia di project.
- Sertakan ringkasan kategori/jumlah tools berdasarkan inventaris, serta footer.
- Typewriter copy harus dapat dibaca sebagai teks biasa oleh screen reader (hindari mengumumkan tiap karakter).

## 7. Portfolio
- Nama: **Azka Athafariz Xavier**.
- Tampilkan bio sesuai brief pemilik: developer dengan fokus IT, vibe coding, dan pengembangan full-stack. Jangan menciptakan perusahaan, pengalaman kerja, sertifikasi, penghargaan, klien, atau angka pencapaian yang tidak diberikan.
- Buat kartu penjelasan singkat untuk teknologi/bahasa yang relevan, misalnya HTML, CSS, JavaScript/TypeScript, Python, PHP, SQL, Node.js, React, Next.js, dan database. Labeli sebagai skill/stack yang ditampilkan; jangan menyatakan tingkat ahli pada semua teknologi kecuali dikonfirmasi.
- Setiap card menjelaskan kegunaan ringkas dan contoh peran dalam full-stack. Daftar dapat diedit pemilik.
- Tautan sosial/kontak hanya jika alamat/URL diberikan. Jangan membuat link palsu.

## 8. Integrasi dan keamanan
- Scraper adalah kode pihak ketiga/hasil scraping yang berinteraksi dengan layanan eksternal. Validasi URL dan file di server, bukan hanya browser.
- Cegah SSRF: hanya izinkan host/protokol yang memang diperlukan oleh fitur; blok localhost, private IP, metadata IP, skema selain HTTP(S), redirect ke jaringan internal, dan URL credential. Validasi ulang setiap redirect.
- Batasi ukuran upload, tipe MIME berdasarkan signature, ukuran hasil, waktu proses, jumlah proses bersamaan, dan rate limit. Gunakan batas source bila diketahui; jika tidak diketahui, tetapkan batas konservatif yang dapat dikonfigurasi dan tampilkan.
- Nama file hasil harus disanitasi. Simpan file sementara di lokasi terisolasi, hapus otomatis setelah TTL, jangan menyimpan file pengguna permanen tanpa persetujuan.
- Jangan log API key, cookie, access token, isi file, atau URL privat yang sensitif.
- Cookie Wink hanya boleh disediakan pemilik melalui secret/env server-side. Jangan pernah meminta atau menampilkan cookie provider di browser. Fitur Wink harus menunjukkan status “memerlukan sesi login” jika secret tidak ada.
- Jangan melakukan bypass login, paywall, CAPTCHA, atau akses privat. Hormati batas layanan, hak cipta, privasi, dan izin pengguna. Scrape hanya konten yang pengguna berhak akses.
- Jangan mengaktifkan atau mempromosikan dukungan konten seksual eksplisit hanya karena source Pollinations menyebut 18+; terapkan kebijakan produk yang aman dan sesuai hukum.
- Musik/video downloader: tampilkan pengingat untuk mengunduh hanya konten milik pengguna atau yang diizinkan pemilik hak.
- Jangan menyimpan token/cookie di localStorage, query string, source map, atau client bundle.

## 9. Error dan pengalaman pengguna
Gunakan pesan yang jelas untuk invalid input, unsupported URL, provider down, timeout, rate limit, file terlalu besar, format tidak didukung, autentikasi dibutuhkan, dan kesalahan internal. Jangan tampilkan stack trace atau detail secret kepada pengguna. Log server harus memiliki request ID.
Tampilkan status proses yang benar-benar diketahui; jangan memalsukan persentase progress. Bila scraper tidak memberi progress, gunakan status tahap seperti “Mengirim”, “Memproses”, “Mengambil hasil”, bukan angka palsu.

## 10. Kualitas dan pengujian
- TypeScript strict untuk aplikasi baru jika stack mendukung; validasi runtime dengan schema.
- Test unit untuk validasi dan mapping response; integration test per scraper dengan mock jaringan; smoke test halaman.
- Pastikan setiap route tool memanggil hanya file sumber yang ditetapkan.
- Buat test yang gagal bila adapter fitur mengimpor scraper lain.
- Test file upload, ukuran maksimum, tipe salah, URL berbahaya, timeout, provider 4xx/5xx, hasil kosong, dan cleanup.
- Aksesibilitas: keyboard, focus ring, kontras, label input, alt text, reduced motion.
- Jalankan lint, typecheck, test, dan build; perbaiki error sebelum menyatakan selesai.

## 11. Dokumentasi akhir
Buat README instalasi/deploy, `.env.example` tanpa secret, daftar dependency/native binary, batasan tiap fitur, dan instruksi menjalankan lokal. Jangan memasukkan credential sungguhan. Jika layanan membutuhkan browser/FFmpeg/cookie, tulis langkah setup yang tepat.
