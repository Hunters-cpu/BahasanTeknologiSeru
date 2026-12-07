# Bahasan Teknologi Seru - setup

## Cara kerja halaman admin (tersembunyi)
- index.html (publik) TIDAK berisi kode atau tampilan admin sama sekali.
- Setelah login, server (api/session.js) memeriksa apakah akunmu admin. Hanya jika ya, kode panel admin dikirim ke browser. Pengguna lain mendapat jawaban biasa yang sama dan tidak melihat apa pun.
- Penegakan sebenarnya tetap di firestore.rules / storage.rules: non-admin ditolak menulis data walau mencoba.
- WAJIB: repo GitHub dibuat PRIVATE. File api/_adminCode.js, private-src/ dan firestore.rules berisi logika admin; kalau repo publik, orang bisa membacanya di GitHub. .vercelignore sudah mencegah README/rules/private-src ikut terpublikasi di Vercel.

## Upload
1. Upload SEMUA isi zip ke repo GitHub private (termasuk folder api/ dan file .vercelignore). Vercel: import repo, tanpa build.
2. Firebase Console (project bisnis-portofolioku):
   - Authentication > Sign-in method: aktifkan Email/Password dan Google. Settings > Authorized domains: tambah waa-o51w.web.id dan bts-o51w.vercel.app.
   - Firestore Database > Rules: tempel firestore.rules > Publish. Email admin = waao51w@gmail.com.
   - Upload APK sendiri TANPA Firebase Storage: pakai GitHub Releases (lihat bagian "Upload APK ke GitHub" di bawah). Firebase Storage tidak diperlukan.
3. Buka website > Masuk dengan Google memakai waao51w@gmail.com. Tombol akunmu berubah jadi "Dashboard" dan panel admin muncul. Akun lain tidak melihat apa pun.
4. Isi link saluran WhatsApp lewat Dashboard > Link & Tombol.
5. Kosongkan data lama: Firestore > hapus koleksi apps, customButtons, analytics, devices.

## Fitur tambahan
- Tema terang/gelap (tombol bulan di navbar, mengikuti pengaturan HP pada kunjungan pertama).
- Detail aplikasi + bagikan (WhatsApp, Telegram, salin link). Link bagikan berbentuk /app/ID dan pratinjaunya memakai ikon aplikasi (api/app.js, api/icon.js).
- Laporan link rusak dari pengunjung (Dashboard > Laporan). Pengumuman dan Cadangan data (Dashboard > Lainnya). Hitungan unduhan per aplikasi, urutan aplikasi (panah naik/turun), dan hapus massal.
- Perbarui aturan Firestore (firestore.rules) karena ada koleksi baru: reports dan downloads.

## Mengubah kode admin
Edit private-src/admin.src.js lalu jalankan ./build-admin.sh (menghasilkan api/_adminCode.js), commit, push.

## Catatan
- Pratinjau link memakai https://waa-o51w.web.id. Jika pakai domain lain, ganti og:url, og:image, twitter:image di index.html.
- 1 perangkat = 1 pengunjung (sekali). Jika data browser dihapus, perangkat bisa terhitung lagi.


## Upload APK ke GitHub (gratis, dari panel admin)
1. Buat repo GitHub PUBLIK baru, misal `bts-apk` (isi bebas, boleh hanya README). Repo website tetap privat.
2. GitHub > Settings > Developer settings > Personal access tokens > Fine-grained tokens > Generate new token.
   - Repository access: Only select repositories > pilih `bts-apk`.
   - Permissions > Repository permissions > Contents: Read and write.
3. Vercel > project > Settings > Environment Variables, tambahkan:
   - `GH_TOKEN` = token tadi
   - `GH_REPO` = `usernameGitHub/bts-apk`
   Lalu Redeploy.
4. Di panel admin, hilangkan centang "Pakai link resmi", pilih APK, simpan. APK diunggah ke GitHub Releases dan link download terisi otomatis.
Token hanya dikirim ke admin yang lolos pengecekan, tidak pernah ada di kode publik.
