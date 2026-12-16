# AR Motherboard (berbasis web)

Aplikasi Augmented Reality untuk belajar komponen motherboard. Pengguna membuka website, mengarahkan kamera ke **marker**, lalu model 3D motherboard muncul. Titik bernomor pada model (CPU, RAM, VGA, port, dll.) bisa diketuk untuk membaca penjelasannya.

Teknologi: **A-Frame** (3D), **AR.js** (pelacakan marker), **Three.js** (di dalam A-Frame), format model **glTF/GLB**. Semua library sudah disertakan di folder `libs/`, jadi tidak bergantung CDN.

## Isi folder

```
index.html     Beranda: petunjuk + gambar marker
ar.html        Mode AR (memakai kamera)
viewer.html    Mode 3D tanpa kamera (untuk uji coba di laptop & kalibrasi)
js/config.js   Pengaturan model + isi informasi tiap komponen   <- file yang paling sering diubah
js/app.js      Logika aplikasi
css/style.css  Tampilan
models/        Taruh motherboard.glb di sini
marker/        Gambar marker (hiro.png)
libs/          A-Frame, AR.js, data kamera & pola marker
```

## Langkah 1: masukkan model

Salin file model Anda ke `models/` dengan nama **`motherboard.glb`** (atau ubah `model.url` di `js/config.js`).
Ukuran dan posisi model dinormalkan otomatis. Jika model tampil berdiri atau miring, ubah `model.rotation` (mis. `[-90, 0, 0]`).

Jika file tidak ditemukan, aplikasi menampilkan papan hijau sementara dan pesan peringatan. Ini berguna untuk memastikan kamera dan marker sudah bekerja.

## Langkah 2: jalankan

Website harus dibuka lewat server (bukan klik dua kali file HTML).

**Di komputer (uji coba dan kalibrasi):**
```
cd ar-motherboard
python -m http.server 8000
```
Buka `http://localhost:8000/viewer.html`. Kamera boleh dipakai di `localhost`.

**Di HP (wajib HTTPS):** browser hanya mengizinkan kamera pada alamat `https://`. Pilih salah satu:
- Unggah folder ke **Netlify** (drag & drop di app.netlify.com/drop), **GitHub Pages**, atau **Vercel**. Ini cara terbaik, karena hasilnya berupa link yang bisa dibagikan ke dosen dan teman.
- Untuk uji cepat dari laptop: jalankan server lokal lalu `npx localtunnel --port 8000` (atau ngrok) dan buka link https yang diberikan di HP.

## Langkah 3: kalibrasi titik hotspot (penting)

Posisi titik di `config.js` hanyalah perkiraan awal. Setiap model memiliki tata letak berbeda, jadi atur sekali dengan cara berikut:

1. Buka `viewer.html?calibrate` di laptop.
2. Putar model dengan menggeser mouse. Gulir untuk zoom.
3. Klik nama komponen di bagian bawah (mis. **CPU**), lalu klik lokasi CPU pada model. Titik langsung berpindah.
4. Ulangi untuk semua komponen.
5. Tekan **Salin posisi**, lalu tempel nilai `position: [...]` ke tiap hotspot di `js/config.js`.

Mode kalibrasi juga jalan di `ar.html?calibrate` (di HP).

## Mengubah isi informasi

Edit `js/config.js`. Tiap komponen adalah satu blok: `name`, `short` (label chip), `color`, `position`, `summary`, dan daftar `facts`. Menambah komponen = menambah satu blok baru.

## Marker

Bawaan: marker **Hiro** (`marker/hiro.png`). Cetak minimal 8 x 8 cm, di kertas non-glossy, atau tampilkan di layar lain.

Ingin marker sendiri (mis. berisi logo kampus)? Buat di *AR.js Marker Training* (cari "AR.js marker training generator"), unduh file `.patt` dan gambarnya, taruh di `marker/`, lalu ubah atribut `url` pada `<a-marker>` di `ar.html`. Gambar marker harus punya bingkai hitam tebal dan pola yang tidak simetris.

Catatan: **QR code asli tidak cocok sebagai marker pelacak**. Namun QR code bisa dipakai di poster/laporan sebagai *pintu masuk* yang mengarah ke link `ar.html`; objek AR tetap muncul saat kamera diarahkan ke marker.

## Cara pakai (untuk pengguna)

- Geser satu jari: putar model. Cubit dua jari: perbesar atau perkecil.
- Ketuk titik bernomor atau nama di daftar bawah: tampilkan penjelasan.
- Tombol Sebelumnya/Berikutnya di panel: belajar berurutan.
- Reset: kembalikan ukuran dan arah model.

## Pemecahan masalah

| Masalah | Solusi |
|---|---|
| Kamera tidak menyala | Pastikan alamat `https://` (atau `localhost`) dan izin kamera diberikan. |
| Model tidak muncul saat marker terlihat | Cek tulisan status di atas. Pastikan seluruh bingkai hitam marker terlihat, cahaya cukup, tidak ada silau. |
| Muncul papan hijau | File `models/motherboard.glb` tidak ditemukan. Cek nama dan lokasinya. |
| Model terlalu besar/kecil | Ubah `model.size` di `config.js`. |
| Model berdiri/terbalik | Ubah `model.rotation`, mis. `[-90, 0, 0]`. |
| Model gelap/hitam | Beberapa model butuh pencahayaan lebih. Naikkan `intensity` pada elemen `light` di `ar.html`. |
| Model lambat/patah-patah | Kecilkan file GLB (ideal di bawah 10 MB, kompres tekstur). Model dengan kompresi Draco didukung; kompresi Meshopt tidak. |
| Titik tidak pas di komponen | Lakukan kalibrasi (Langkah 3). |

## Catatan untuk laporan

Jenis AR: *marker-based AR*. Alur: kamera menangkap marker, AR.js menghitung posisi dan orientasi marker, A-Frame/Three.js menggambar model GLB di atas marker, lalu titik informasi (hotspot) diproyeksikan dari koordinat 3D ke layar sehingga selalu menempel pada komponen yang dituju.
