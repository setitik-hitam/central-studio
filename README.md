# Central Studio

Central Studio adalah asisten AI untuk Windows yang dikembangkan oleh Central Computer. Mode **Cepat** adalah pilihan awal untuk chat baru. Mode ini membantu menjawab pertanyaan dan mengolah teks. Jika model pilihan adalah 9B dan 4B sudah tersedia di Ollama, mode Cepat memakai 4B untuk mengurangi waktu tunggu. Mode **Kerja** menggunakan Hermes Agent untuk membantu tugas yang melibatkan file dan terminal. Periksa jawaban dan perubahan yang dibuat AI sebelum mengandalkannya.

## Pasang di Windows

1. Unduh [Central-Studio-Setup.exe](https://github.com/setitik-hitam/central-studio/raw/refs/heads/main/Central-Studio-Setup.exe).
2. Buka installer, baca kebijakan privasi dan disclaimer AI, lalu beri persetujuan.
3. Pilih model Qwen3.5 **2B** (2,7–3,1 GB), **4B** (3,3–4,0 GB), atau **9B** (6,6–7,6 GB). Installer memakai kembali model yang sudah tersedia.
4. Setelah selesai, buka **Central Studio** dari menu Start.

Installer membutuhkan Windows 64-bit dan Microsoft Edge. Pemasangan pertama memerlukan internet untuk dependensi dan model yang belum tersedia. Installer belum ditandatangani secara digital.

## Menghentikan tugas

Saat tugas sedang berjalan, klik **Hentikan** untuk membatalkan permintaan. Dalam mode Kerja, tombol tersedia ketika versi Hermes yang terpasang mendukung pembatalan. Perubahan file atau tindakan yang sudah selesai tetap berlaku.

## Uninstall

Buka **Settings → Apps → Installed apps → Central Studio → Uninstall**. Profil browser, riwayat, data Hermes, model, dan dependensi tetap tersimpan.

## Build installer

Jalankan `powershell -ExecutionPolicy Bypass -File installer/build.ps1` di Windows dengan Inno Setup 6.7. Gunakan parameter `-Compiler` jika lokasi Inno Setup berbeda. Publikasikan `Central-Studio-Setup.exe`, `version.json`, `patch-manifest.json`, dan sumber rilis dalam commit yang sama. Pertahankan perubahan nomor versi di `installer.iss`, kebijakan privasi, dan `version.json` agar konsisten.

## Pembaruan

Central Studio memeriksa versi terbaru di GitHub saat dibuka dan setiap jam selama aplikasi berjalan. Klik **Ada update terbaru**. Untuk rilis yang kompatibel, aplikasi mengunduh file yang berubah saja. Setelah siap, klik **Restart CS**. Rilis yang mengubah komponen pemasangan menggunakan installer lengkap.

## Bantuan

Untuk bantuan pemasangan, penggunaan, atau pembaruan, pilih **Bantuan via WhatsApp** di bilah samping Central Studio. [WhatsApp Central Computer Lhokseumawe](https://wa.me/628116300315)

## Tentang Central Computer

**Pusat Komputer & Gadget**

*Where Technology Meets Trust*

Central Computer adalah toko komputer dan gadget yang melayani jual beli, servis, dan instalasi perangkat untuk pelajar, pekerja, bisnis, hingga gamer. Produknya meliputi laptop baru dan second, komputer rakitan dan build-up PC, PlayStation, printer, CCTV, serta aksesori komputer dan gadget.

| Cabang | Alamat | Telepon |
|---|---|---|
| Lhokseumawe | Jl. Samudra, Deretan Suzuya Mall, Depan JNE | 0811 6300 315 |
| Banda Aceh | Jl. Pocut Baren No. 47E, Keuramat, Kec. Kuta Alam, Kota Banda Aceh | 0822 3300 4343 |
| Langsa | Jl. Jend. A. Yani No. 84, Depan Bambu Runcing, Seberang BreadBoy | 0852 1519 1915 |
