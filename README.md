# Central Studio

Central Studio adalah asisten AI gratis untuk Windows yang dikembangkan oleh tim teknisi dan developer Central Computer di Aceh, untuk membantu pelanggan dan siapa saja yang membutuhkan solusi. Mode **Cepat** adalah pilihan awal untuk chat baru. Mode ini membantu menjawab pertanyaan dan mengolah teks. Jika model pilihan adalah 9B dan 4B sudah tersedia di Ollama, mode Cepat memakai 4B untuk mengurangi waktu tunggu. Mode **Kerja** menggunakan Hermes Agent untuk membantu tugas yang melibatkan file dan terminal. Periksa jawaban dan perubahan yang dibuat AI sebelum mengandalkannya.

## Pasang di Windows

1. Unduh [Central-Studio-Setup.exe](https://github.com/setitik-hitam/central-studio/releases/download/v1.0.31-installer.1/Central-Studio-Setup.exe).
2. Buka installer, baca kebijakan privasi dan disclaimer AI, lalu beri persetujuan.
3. Pilih model Qwen3.5 **2B** (2,7–3,1 GB), **4B** (3,3–4,0 GB), atau **9B** (6,6–7,6 GB). Installer memakai kembali model yang sudah tersedia.
4. Setelah selesai, buka **Central Studio** dari menu Start.

Installer membutuhkan Windows 64-bit dan Microsoft Edge. Pemasangan pertama memerlukan internet untuk dependensi dan model yang belum tersedia. Installer belum ditandatangani secara digital.

## Menghentikan tugas

Saat tugas sedang berjalan, klik **Hentikan** untuk membatalkan permintaan. Dalam mode Kerja, tombol tersedia ketika versi Hermes yang terpasang mendukung pembatalan. Perubahan file atau tindakan yang sudah selesai tetap berlaku.

## Uninstall

Buka **Settings → Apps → Installed apps → Central Studio → Uninstall**. Profil browser, riwayat, data Hermes, model, dan dependensi tetap tersimpan.

## Apa yang baru di 1.0.31

Untuk pemasangan pertama, gunakan installer lengkap 1.0.31 revisi 1 dari tautan di atas. Revisi ini memperbaiki kegagalan ketika progres unduhan model melewati batas hitungan byte. Pengguna yang sudah menjalankan 1.0.31 tidak perlu memasang ulang.

- Jam perangkat, lokasi, kota, dan jadwal dapat dibuka lewat menu **Konteks**.
- Pemilihan model lokal, Analisis mendalam, dan Hybrid dikelompokkan di **Pengaturan model**. Saran pada halaman depan mengikuti mode Cepat atau Kerja.
- Mode Cepat lokal menampilkan waktu ke teks pertama dan waktu hingga jawaban selesai. Setelah gagal, pengguna bisa mengisi kembali draf pesan untuk mencoba ulang.
- Riwayat dan model yang sudah ada tidak perlu diunduh ulang. Rilis ini tidak menyertakan Mode Voice atau Rust Preview.

## Apa yang baru di 1.0.30

- Halaman depan berganti sapaan dengan efek ketik. Sapaan Aceh tetap kembali dan animasi bisa dijeda atau dinonaktifkan lewat pengaturan kurangi gerak.

## Apa yang baru di 1.0.29

- Tombol Pasang mendapat ruang tetap dan teks privasi dipisah menjadi paragraf.

- Konteks lokal opsional membantu Mode Cepat dengan kota dan jadwal yang kamu isi. Chat tersebut tidak memakai Hybrid.
- Lihat jam dan zona waktu perangkat, atau minta lokasi dengan persetujuan pengguna. Koordinat ditampilkan sementara, tanpa disimpan di riwayat atau dikirim ke model AI. Ketelitian bergantung pada perangkat dan pengaturan lokasi.

## Apa yang baru di 1.0.28

- Halaman depan menyapa dalam bahasa Aceh: Saleum aneuk Nanggroe (Salam anak negeri).

## Apa yang baru di 1.0.27

- Jawaban bawaan tentang Central Studio dan Central Computer di Aceh dapat digunakan tanpa koneksi internet atau model aktif.
- Izin usaha toko dibedakan dari lisensi perangkat lunak. Informasi yang belum resmi tidak ditebak.

## Apa yang baru di 1.0.26

- Mode Cepat dapat memilih model chat yang sudah terpasang di Ollama. Model ringan 4B dipertahankan hingga 15 menit setelah respons.
- Cari isi riwayat dan simpan percakapan ke Markdown lokal.
- Installer menampilkan progres per bagian unduhan dan saat memasang file. Unduhan yang sudah dipilih dan terputus karena koneksi dapat dicoba lagi di latar ketika Central Studio dibuka.
- Hybrid cloud publik belum diaktifkan. Chat memakai model lokal tanpa akun atau kunci API.

Paket ini telah melewati validasi build dan uji simulasi. Installer belum melewati uji pemasangan, pembaruan, dan pencopotan pada Windows bersih.

## Sumber installer

Rilis 1.0.26 dibangun dengan compiler C# .NET Framework di Windows. Sumber bootstrapper ada di installer/bootstrap-free. Skrip Inno Setup lama disimpan sebagai referensi, bukan jalur build untuk paket 1.0.26. Pembaruan 1.0.26 menggunakan installer lengkap.

## Pembaruan

Central Studio memeriksa versi terbaru di GitHub saat dibuka dan setiap jam selama aplikasi berjalan. Klik **Ada update terbaru**. Untuk rilis yang kompatibel, aplikasi mengunduh file yang berubah saja. Setelah siap, klik **Restart CS**. Rilis yang mengubah komponen pemasangan menggunakan installer lengkap.

## Bantuan

Untuk bantuan pemasangan, penggunaan, atau pembaruan, pilih **Bantuan via WhatsApp** di bilah samping Central Studio. [WhatsApp Central Computer Lhokseumawe](https://wa.me/628116300315)

## Tentang Central Computer

**Pusat Komputer & Gadget**

*Where Technology Meets Trust*

Central Computer adalah toko ritel dan servis komputer asal Aceh. Tim kami senang ngulik komputer dan membantu orang menemukan solusi sesuai kebutuhan dan anggaran, bukan sekadar menjual barang. Produknya meliputi laptop baru dan second, komputer rakitan dan build-up PC, PlayStation, printer, CCTV, serta aksesori komputer dan gadget.

| Cabang | Alamat | Telepon |
|---|---|---|
| Lhokseumawe | Jl. Samudra Baru, Deretan Suzuya Mall, Depan JNE | 0811 6300 315 |
| Banda Aceh | Jl. Pocut Baren No. 47E, Keuramat, Kec. Kuta Alam, Kota Banda Aceh | 0822 3300 4343 |
| Langsa | Jl. Jend. A. Yani No. 84, Depan Bambu Runcing, Seberang BreadBoy | 0852 1519 1915 |
