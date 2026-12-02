# Assets Directory

Folder ini disiapkan untuk menyimpan seluruh aset visual dan audio asli:

- `public/assets/background/` — Wallpaper bermotif klasik warna krem
- `public/assets/ornaments/` — Ornamen dekoratif emas kecokelatan (4 sudut & bagian bawah)
- `public/assets/logos/` — Logo organisasi
- `public/assets/fonts/` — File font lokal (`.woff2`, `.ttf`, `.otf`) untuk angka countdown
- `public/assets/sounds/` — File audio bawaan opsional (`.mp3`, `.wav`)

Setelah menempatkan file aset asli ke folder di atas, daftarkan path relatifnya di `src/config/assets.js`.
Selama belum ada file di folder ini, aplikasi otomatis menggunakan placeholder visual sementara.
