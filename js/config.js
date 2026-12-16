/* ==========================================================================
   KONFIGURASI PROYEK
   Semua yang biasanya perlu Anda ubah ada di file ini.
   ========================================================================== */
window.APP_CONFIG = {

  /* ---- Model 3D ------------------------------------------------------------
     url      : lokasi file .glb (taruh di folder models/)
     size     : ukuran sisi terpanjang model. 1 = selebar marker.
                Perbesar (mis. 1.3) bila model terlalu kecil, perkecil bila terlalu besar.
     rotation : koreksi arah [x, y, z] dalam derajat. Jika motherboard tampil
                berdiri/miring, coba [-90, 0, 0] atau [90, 0, 0].
     lift     : mengangkat model sedikit dari permukaan marker.
     Model otomatis diposisikan di tengah dan menempel di atas marker.
  ------------------------------------------------------------------------ */
  model: {
    url: 'models/motherboard.glb',
    size: 1,
    rotation: [0, 0, 0],
    lift: 0.01
  },

  /* ---- Hotspot (titik informasi) --------------------------------------------
     position : koordinat [x, y, z] pada model yang sudah dinormalkan.
                x = kiri(-)/kanan(+), y = atas, z = jauh(-)/dekat(+).
     PENTING  : posisi di bawah hanya perkiraan awal. Setiap model berbeda,
                jadi atur ulang lewat Mode Kalibrasi (lihat README.md):
                buka  viewer.html?calibrate  lalu ketuk bagian yang benar.
     Tambah/hapus hotspot dengan menambah/menghapus satu blok { ... }.
  ------------------------------------------------------------------------ */
  hotspots: [
    {
      id: 'cpu',
      name: 'Soket CPU',
      short: 'CPU',
      color: '#ff6b6b',
      position: [-0.12, 0.04, -0.12],
      summary: 'Tempat memasang prosesor (CPU), otak komputer yang menjalankan instruksi program dan mengolah data.',
      facts: [
        ['Jenis soket', 'Intel memakai LGA (mis. LGA 1700), AMD memakai AM4 atau AM5'],
        ['Pendinginan', 'CPU wajib dipasangi heatsink dan kipas (atau liquid cooler) dengan pasta termal'],
        ['Catatan', 'Soket harus cocok dengan generasi prosesor yang dipakai']
      ]
    },
    {
      id: 'ram',
      name: 'Slot RAM (DIMM)',
      short: 'RAM',
      color: '#4dd0e1',
      position: [0.18, 0.04, -0.12],
      summary: 'Tempat memasang modul RAM, memori sementara yang menyimpan data yang sedang dipakai agar CPU dapat mengaksesnya dengan cepat.',
      facts: [
        ['Tipe', 'DDR4 atau DDR5 (tidak saling kompatibel)'],
        ['Jumlah slot', 'Umumnya 2 atau 4 slot'],
        ['Tips', 'Pasang berpasangan (dual channel) agar lebih cepat'],
        ['Sifat', 'Data hilang saat komputer dimatikan (volatile)']
      ]
    },
    {
      id: 'vga',
      name: 'Slot VGA (PCIe x16)',
      short: 'VGA',
      color: '#ffd166',
      position: [-0.1, 0.03, 0.2],
      summary: 'Slot untuk kartu grafis (VGA/GPU) yang mengolah tampilan, game, dan render 3D.',
      facts: [
        ['Antarmuka', 'PCI Express x16'],
        ['Kecepatan', 'PCIe 4.0 x16 sekitar 32 GB/s, PCIe 5.0 x16 sekitar 64 GB/s'],
        ['Catatan', 'Kartu grafis besar biasanya butuh kabel daya tambahan dari PSU']
      ]
    },
    {
      id: 'm2',
      name: 'Slot M.2 (SSD)',
      short: 'M.2',
      color: '#b388ff',
      position: [-0.12, 0.03, 0.05],
      summary: 'Slot untuk SSD berbentuk kecil memanjang yang dipasang langsung di motherboard tanpa kabel.',
      facts: [
        ['Protokol', 'NVMe (lewat jalur PCIe) atau SATA'],
        ['Kecepatan', 'NVMe PCIe 4.0 bisa mencapai sekitar 7.000 MB/s'],
        ['Keunggulan', 'Ringkas, tanpa kabel, jauh lebih cepat dari hard disk']
      ]
    },
    {
      id: 'chipset',
      name: 'Chipset',
      short: 'Chipset',
      color: '#6ee7a8',
      position: [0.12, 0.03, 0.2],
      summary: 'Pengatur lalu lintas data antara CPU, penyimpanan, USB, dan slot ekspansi. Chipset menentukan fitur apa saja yang tersedia di motherboard.',
      facts: [
        ['Contoh Intel', 'B760, Z790'],
        ['Contoh AMD', 'B650, X670'],
        ['Ciri fisik', 'Sering tertutup heatsink logam kecil']
      ]
    },
    {
      id: 'sata',
      name: 'Port SATA',
      short: 'SATA',
      color: '#ff9f5a',
      position: [0.35, 0.03, 0.3],
      summary: 'Konektor untuk hard disk, SSD SATA, atau drive optik melalui kabel data.',
      facts: [
        ['Standar', 'SATA III, kecepatan hingga 6 Gbps (sekitar 600 MB/s)'],
        ['Kabel', 'Butuh kabel data SATA dan kabel daya dari PSU']
      ]
    },
    {
      id: 'atx24',
      name: 'Konektor Daya 24-pin',
      short: '24-pin',
      color: '#5aa9ff',
      position: [0.46, 0.04, 0.0],
      summary: 'Konektor utama yang menyalurkan daya dari power supply (PSU) ke seluruh motherboard.',
      facts: [
        ['Jumlah pin', '24 pin (20+4)'],
        ['Tegangan', '3,3 V, 5 V, dan 12 V'],
        ['Catatan', 'Pada PSU, kabel ini biasanya berlabel ATX atau MB']
      ]
    },
    {
      id: 'eps',
      name: 'Konektor Daya CPU',
      short: 'CPU 8-pin',
      color: '#f78fb3',
      position: [-0.12, 0.04, -0.37],
      summary: 'Konektor 12 V khusus yang memberi daya langsung ke prosesor.',
      facts: [
        ['Konektor', '4+4 pin (EPS12V)'],
        ['Letak', 'Biasanya dekat tepi atas soket CPU'],
        ['Catatan', 'Jangan tertukar dengan kabel PCIe untuk kartu grafis']
      ]
    },
    {
      id: 'io',
      name: 'Panel I/O Belakang',
      short: 'Port I/O',
      color: '#c6e65a',
      position: [-0.42, 0.05, -0.2],
      summary: 'Kumpulan port di sisi belakang untuk menghubungkan perangkat eksternal.',
      facts: [
        ['Port umum', 'USB-A, USB-C, HDMI atau DisplayPort, LAN (RJ45), jack audio'],
        ['LAN', 'Untuk koneksi internet lewat kabel'],
        ['Catatan', 'Port HDMI/DisplayPort motherboard hanya aktif jika CPU punya grafis terintegrasi']
      ]
    },
    {
      id: 'cmos',
      name: 'Baterai CMOS',
      short: 'CMOS',
      color: '#e0e0e0',
      position: [0.1, 0.03, 0.3],
      summary: 'Baterai kancing kecil yang menjaga jam sistem dan pengaturan BIOS tetap tersimpan saat komputer mati.',
      facts: [
        ['Tipe', 'CR2032, 3 V'],
        ['Umur', 'Sekitar 3 sampai 5 tahun'],
        ['Gejala habis', 'Tanggal dan jam komputer selalu kembali ke awal']
      ]
    }
  ]
};
