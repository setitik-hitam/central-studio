export const companyIdentity = 'Central Computer adalah toko ritel dan servis komputer asal Aceh, dengan cabang di Lhokseumawe, Banda Aceh, dan Langsa. Tim kami senang ngulik komputer dan membantu orang menemukan solusi yang sesuai dengan kebutuhan dan anggaran mereka, bukan sekadar menjual barang.';
export const studioIdentity = 'Saya Central Studio (CS), asisten AI gratis untuk Windows yang dikembangkan oleh tim teknisi dan developer Central Computer di Aceh. Saya dibuat untuk membantu pelanggan dan siapa saja yang butuh bantuan, baik untuk masalah komputer maupun tugas sehari-hari.';
export const modesText = 'Mode Cepat membantu menjawab pertanyaan, membuat draf, dan merangkum teks. Mode Kerja menggunakan Hermes Agent untuk membantu tugas yang melibatkan file dan terminal sesuai izin dan pengaturan pengguna.';
const licenseText = 'Central Studio gratis digunakan. Izin usaha Central Computer berbeda dari lisensi perangkat lunak Central Studio. Saya tidak bisa mengonfirmasi jenis lisensi perangkat lunak, lisensi ulang, atau hak redistribusi tanpa ketentuan resmi yang jelas.';
const freeText = 'Central Studio gratis digunakan dengan model lokal, tanpa akun atau kunci API. Internet diperlukan untuk mengunduh aplikasi, dependensi, atau model yang belum terpasang. Kinerja dan kapasitas bergantung pada perangkat serta model yang dipakai.';
export const identityFacts = [
  studioIdentity, companyIdentity, modesText, freeText, licenseText,
  'Untuk pertanyaan tentang asal, sebut Aceh, bukan Sumatera Utara. Jangan mengarang kutipan, afiliasi, klaim lisensi, aktivasi, harga, stok, garansi, atau jadwal cabang. Jika tidak ada informasi resmi, sampaikan dengan jelas.',
].join('\n');


const introduction = companyIdentity;


const products = [
  'Laptop baru dan laptop second',
  'Komputer rakitan dan build-up PC',
  'PlayStation (PS2, PS3, PS4 HEN)',
  'Printer',
  'CCTV',
  'Aksesori komputer dan gadget',
];

const services = [
  'Jual beli laptop dan PC',
  'Servis komputer sesuai kondisi perangkat dan hasil pengecekan',
  'Instalasi dan perawatan',
  'Konsultasi kebutuhan perangkat',
];

const strengths = [
  'Produk berkualitas dan original',
  'Garansi resmi dan garansi toko',
  'Teknisi berpengalaman',
  'Solusi IT terpercaya',
];

const branches = [
  {
    city: 'Lhokseumawe',
    address: 'Jl. Samudra Baru, Deretan Suzuya Mall, Depan JNE',
    phone: '0811 6300 315',
  },
  {
    city: 'Banda Aceh',
    address: 'Jl. Pocut Baren No. 47E, Keuramat, Kec. Kuta Alam, Kota Banda Aceh',
    phone: '0822 3300 4343',
  },
  {
    city: 'Langsa',
    address: 'Jl. Jend. A. Yani No. 84, Depan Bambu Runcing, Seberang BreadBoy',
    phone: '0852 1519 1915',
  },
];

const list = (title, items) => title + '\n' + items.map((item) => '• ' + item).join('\n');
const describeBranch = ({ city, address, phone }) => `Central Computer ${city}\n${address}\nTelepon ${phone}`;
const addresses = branches.map(describeBranch).join('\n\n');
const tradeIn = 'Central Computer tidak menerima tukar tambah (trade-in). Central Computer saat ini belum menerima pembelian barang bekas dari perorangan.';
const secondhandQuality = 'Unit second dicek oleh tim Central Computer. Kondisi, garansi, dan ketentuannya perlu dikonfirmasi untuk unit yang dipilih.';
const secondhand = 'Asal dan kondisi setiap unit second berbeda. ' + secondhandQuality;

export const companyProfile = [
  'CENTRAL COMPUTER\nPusat Komputer & Gadget\nWhere Technology Meets Trust',
  introduction,
  list('Produk', products),
  'Barang second\n' + secondhand,
  list('Layanan', services),
  'Kebijakan tukar tambah\n' + tradeIn,
  list('Keunggulan', strengths),
  'Cabang\n\n' + addresses,
].join('\n\n');

const subject = /\bcentral (?:computer|komputer)\b/;
const inquiry = /^(?:apa|apakah|ada|apakah ada|bisa|boleh|berapa|kapan|di mana|dimana|gimana|bagaimana|mau|saya mau|saya ingin|min|admin|central|info|minta|mohon|tolong cek|tolong kasih|nomor|alamat|lokasi|kontak|harga|stok|garansi(?:nya)?|servis|service|tukar tambah|trade[ -]?in|jual|beli|rakit|produk|layanan|jam|rekomendasi|konsultasi)\b/;
const productTopics = [
  [/\b(?:laptop|notebook) (?:second|seken|bekas)\b/, 'Central Computer menyediakan laptop second. ' + secondhandQuality],
  [/\b(?:pc rakitan|komputer rakitan|rakit pc|build[ -]?up pc|pc gaming)\b/, 'Central Computer menyediakan komputer rakitan dan build-up PC.'],
  [/\b(?:playstation|ps2|ps3|ps4)(?: hen)?\b/, 'Central Computer menyediakan PlayStation PS2, PS3, dan PS4 HEN.'],
  [/\bprinter\b/, 'Central Computer menyediakan printer.'],
  [/\bcctv\b/, 'Central Computer menyediakan CCTV.'],
  [/\b(?:aksesoris|aksesori|charger|keyboard|mouse)\b/, 'Central Computer menyediakan aksesori komputer dan gadget.'],
  [/\b(?:laptop|notebook)\b/, 'Central Computer menyediakan laptop baru dan laptop second.'],
];

function normalize(text) {
  return text.toLowerCase().replace(/[,.?!:]+/g, ' ').replace(/\s+/g, ' ').trim()
    .replace(/^(?:hai|halo|hei) /, '').replace(/ (?:sih|ya|dong|kak|min)$/, '');
}

function findBranch(question) {
  return branches.find(({ city }) => new RegExp('\\b' + city.toLowerCase() + '\\b').test(question));
}

const capabilities = [
 ['Jam dan lokasi perangkat', /\b(?:jam perangkat|lokasi perangkat|lokasi pengguna|koordinat saya|zona waktu)\b/, 'Buka Jam perangkat atau Lokasi saya di halaman depan. Jam mengikuti perangkat. Lokasi hanya diperiksa setelah kamu memilih Baca lokasi dan memberi izin; hasil ditampilkan dengan perkiraan akurasi, tanpa disimpan atau diteruskan ke model AI.'],
 ['Mode Cepat', /\b(?:mode cepat|draf|rangkum)\b/, 'Mode Cepat digunakan untuk bertanya, membuat draf, dan meringkas teks; tidak menjalankan alat file atau terminal.'],
 ['Mode Kerja', /\b(?:mode kerja|hermes|file|folder|terminal|dokumen|skill|memori|analisis mendalam)\b/, 'Mode Kerja memakai Hermes Agent untuk membantu tugas file, terminal, memori lokal, dan skill sesuai izin dan konfigurasi. Opsi Analisis mendalam tersedia di mode ini. Tidak ada editor Word khusus.'],
 ['Model lokal', /\b(?:ollama|ganti model|pilih model|model lokal)\b/, 'Di Mode Cepat pilih Otomatis atau model chat lokal yang sudah terpasang lewat Ollama. Installer menawarkan Qwen3.5 2B, 4B, atau 9B. Mode Kerja memakai model yang dikonfigurasi saat pemasangan.'],
 ['Riwayat dan ekspor', /\b(?:arsip|arsipkan|riwayat|ekspor|export|markdown|simpan chat|simpan percakapan)\b/, 'Gunakan Cari riwayat untuk mencari judul atau isi. Menu sesi bisa mengarsipkan, mengembalikan dari arsip, mengekspor, atau menghapus sesi. Buka chat dan klik Simpan percakapan (.md) untuk menyimpan salinan lokal.'],
 ['Installer', /\b(?:installer|progres|persentase|unduh|download)\b/, 'Installer menampilkan progres per tahap dan persen per bagian unduhan bila tersedia. Unduhan model yang sudah dipilih dan terputus karena koneksi bisa dicoba lagi di latar; CS tidak mengunduh semua model otomatis.'],
 ['Pembaruan', /\b(?:update|pembaruan)\b/, 'CS memeriksa versi saat dibuka dan tiap jam. Klik Ada update terbaru jika tersedia. Perubahan yang kompatibel cukup mengunduh file yang berubah lalu restart; perubahan installer memerlukan paket penuh.'],
 ['Pembatalan', /\b(?:hentikan|berhenti|stop|batalkan|batal)\b/, 'Klik Hentikan saat tersedia. Di Mode Kerja, dukungannya bergantung pada Hermes. Tindakan yang sudah selesai tidak otomatis dibatalkan.'],
 ['Bantuan', /\b(?:bantuan|lapor)\b/, 'Bantuan via WhatsApp ada di bilah samping dan mengarah ke Central Computer Lhokseumawe.'],
];
const naming = 'CS adalah singkatan Central Studio, nama aplikasinya; Central Computer adalah nama tokonya. Central menghubungkan aplikasi dengan tokonya dan Studio bisa dipahami sebagai ruang kerja untuk bertanya, belajar, dan menyelesaikan tugas.';
const hybridFact = (enabled) => 'Hybrid ' + (enabled ? 'tersedia di Mode Cepat pada instalasi ini. Fitur ini mengirim teks ke layanan cloud dan dapat kembali ke model lokal sebelum respons mulai tampil.' : 'belum aktif di instalasi ini. Chat berjalan lokal; setelah model dan dependensi terpasang, internet tidak diperlukan untuk chat lokal.');
export function productFacts({ cloudConfigured = false, version = '' } = {}) {
  return [identityFacts, naming, ...capabilities.map(([, , fact]) => fact), hybridFact(cloudConfigured), version ? 'Versi aplikasi: ' + version + '.' : ''].join('\n');
}

function capabilityAnswer(q, { cloudConfigured = false, version = '' }) {
  const explicit = /\b(?:central studio|cs)\b/.test(q) && !/\bcentral (?:computer|komputer)\b/.test(q);
  const clean = q.replace(/\b(?:central studio|cs)\b/g, '').replace(/\s+/g, ' ').trim();
  if (/^(?:apa (?:arti|kepanjangan) (?:nama )?(?:cs|central studio)|(?:cs|central studio) (?:singkatan apa|itu singkatan apa|kepanjangannya apa)|(?:kenapa|mengapa) (?:nama(?:nya|mu)? )?(?:central studio|cs)|(?:cs|central studio) (?:kenapa|mengapa) (?:namanya )?(?:central studio|cs))$/.test(q)) return naming;
  if (/^(?:apa saja (?:fitur(?:nya|mu)?|kemampuan(?:nya|mu)?|yang bisa kamu lakukan)|apa yang bisa kamu lakukan|apa kelebihan|apa keunggulan|fitur(?:nya|mu| aplikasi)?(?: lengkap| apa saja| apa)?|kamu bisa apa|jelaskan (?:semua )?fitur(?:nya|mu)?|bisa apa saja)$/.test(clean)) {
    return 'Fitur Central Studio\n\n' + capabilities.map(([label,,fact]) => '• ' + label + ': ' + fact).join('\n') + '\n• ' + hybridFact(cloudConfigured);
  }
  if ((explicit || /\bversimu\b/.test(q)) && /^(?:versi(?: aplikasi|mu|nya)?(?: berapa| apa)?|berapa versi(?:mu|nya)?)$/.test(clean)) return version ? 'Central Studio versi ' + version + '.' : null;
  const productTopic = /\b(?:hybrid|mode cepat|mode kerja|analisis mendalam|riwayat|simpan percakapan|update)\b/.test(clean);
  if (!(explicit || productTopic) || !/^(?:apakah|apa|bisa|bagaimana|gimana|cara|kenapa|di mana|dimana|bedanya|perbedaan|jelaskan)\b/.test(clean) ||
      clean.split(' ').length > 12 || /\b(?:buatkan|kerjakan|jalankan|hapus|tulis|beli)\b/.test(clean)) return null;
  if (/\b(?:hybrid|offline|online|cloud|internet)\b/.test(clean)) return hybridFact(cloudConfigured);
  if (/\bmode cepat\b/.test(clean) && /\bmode kerja\b/.test(clean)) return modesText;
  return capabilities.find(([, pattern]) => pattern.test(clean))?.[2] ?? null;
}


export function officialIdentityAnswer(prompt, history = [], runtime = {}) {
  const q = normalize(prompt).replace(/^(siapa|apa)\s+sih\s+/, '$1 ').replace(/\s+kok hebat(?:-hebat)?$/, '').replace(/[;()"“”]/g, '').trim();
  const studio = /\b(?:central studio|cs)\b/;
  const intro = '(?:siapa(?: sebenarnya)?|apa)(?: itu)?';
  const lastContext = [...history].reverse()
    .filter((turn) => turn?.role === 'user' && typeof turn.content === 'string')
    .slice(0, 4).map((turn) => normalize(turn.content)).find((turn) => studio.test(turn) || subject.test(turn)) || '';
  if (/^(?:wah |wow )?anak aceh (?:ada yang )?hebat(?: seperti ini)?$/.test(q)) {
    return 'Saleum! Central Studio dibuat oleh tim teknisi dan developer Central Computer di Aceh untuk membantu orang menemukan solusi.';
  }
  if (studio.test(q) && /\b(?:lisensi|hak cipta|open[ -]?source|sumber terbuka)\b/.test(q) &&
      /^(?:apa|apakah|bagaimana|gimana|sudah|cs|central studio)\b/.test(q) && q.split(' ').length <= 10) return licenseText;
  if (studio.test(q) && /^(?:apa |apakah )?(?:cs |central studio )?(?:bisa|dapat) (?:membuat|bikin|menghasilkan|mengedit) gambar(?: (?:di )?(?:cs|central studio))?$/.test(q)) {
    return 'Central Studio belum punya fitur bawaan untuk membuat atau mengedit gambar. Dukungan melihat gambar bergantung pada model dan cara masukan gambar tersedia, bukan jaminan semua instalasi.';
  }
  const isBoth = subject.test(q) && studio.test(q);
  const aboutBoth = isBoth && (/^(?:apa|siapa|jelaskan|bedanya|apa bedanya|perbedaan|hubungan|apa hubungan|ceritakan)\b/.test(q));
  if (aboutBoth && !/\b(?:lisensi|garansi|harga|stok|file|dokumen|kode)\b/.test(q)) return companyIdentity + '\n\n' + studioIdentity;

  const companyQuery = new RegExp('^(?:' + intro + ' central (?:computer|komputer)(?: itu)?|central (?:computer|komputer)(?: itu)? (?:apa|siapa|toko apa|usaha apa|itu toko komputer)|(?:jelaskan|profil|tentang|ceritakan tentang) central (?:computer|komputer)|central (?:computer|komputer) itu toko komputer)$');
  if (/^siap central (?:computer|komputer)$/.test(q) || companyQuery.test(q) || (/^(?:ow+h* )?itu toko komputer$/.test(q) && subject.test(lastContext))) return companyIdentity;

  if (/^(?:siapa|apa)(?: itu)? (?:central studio|cs)(?: itu)?$/.test(q) ||
      /^(?:central studio|cs)(?: itu)? (?:apa|siapa)$/.test(q) ||
      /^(?:tentang|jelaskan|kenalkan) (?:central studio|cs)$/.test(q) ||
      /^(?:siapa(?: sebenarnya)? (?:kamu|anda|kau|lo|lu)|(?:kamu|anda|kau|lo|lu)(?: itu)? siapa|(?:apa|siapa) nama(?:mu| kamu| anda)|who are you|what is your name|perkenalkan diri(?:mu| kamu| anda)?)$/.test(q)) {
    return studioIdentity + '\n\n' + modesText;
  }
  if (/^(?:siapa (?:yang (?:membuat|mengembangkan|bikin)|pembuat|developer) (?:kamu|anda|central studio|cs)|who (?:made|developed) you|(?:kamu|cs|central studio) (?:asalnya |berasal )?dari mana|(?:kamu|cs|central studio) (?:buatan siapa|dibuat di mana|dibuat dimana)|(?:tujuan|fungsi) (?:cs|central studio)(?: apa)?|(?:kenapa|mengapa) (?:cs|central studio) dibuat|(?:cs|central studio) (?:dibuat|dibangun) (?:untuk apa|oleh siapa))$/.test(q)) return studioIdentity;
  if (/^(?:bagaimana|gimana) (?:kamu|anda|cs|central studio) (?:di ?bangun|di ?buat|di ?kembangkan)$/.test(q)) {
    return studioIdentity + '\n\nChat lokal menggunakan model melalui Ollama. ' + modesText;
  }
  const hasStudioContext = studio.test(q) || studio.test(lastContext) || /\b(?:kamu|anda|lisensimu)\b/.test(q);
  if (hasStudioContext && /^(?:apa |apakah )?(?:cs |central studio )?(?:sudah |udah )?(?:di ?lisensikan|berlisensi|punya lisensi(?: apa)?|ada lisensi|lisensinya apa|lisensi apa|open[ -]?source|sumber terbuka|lisensimu apa)(?: (?:cs|central studio|kamu|anda))?$/.test(q)) return licenseText;
  if (hasStudioContext && /^(?:(?:apa |apakah |kenapa |mengapa )?(?:cs |central studio |ini )?(?:gratis|berbayar|tidak perlu bayar|perlu bayar|bisa gratis)|(?:maksudku )?ini (?:tidak|gak|nggak) perlu bayar|b(?:a|nya)nyak aplikasi lain harus berbayar tapi cs kenapa bisa gratis)$/.test(q)) return freeText;
  if (hasStudioContext && /^(?:apa(?:kah)? )?(?:cs |central studio )?(?:akan |masih )?ada (?:batas(?:an)?|limit)(?: seperti token| atau limit| token)?$/.test(q)) {
    return 'Chat lokal tidak ditagih per token. Tetap ada batas panjang konteks dan kebutuhan RAM sesuai model serta perangkat; gratis tidak berarti tanpa batas.';
  }
  return capabilityAnswer(q, runtime);
}


export function companyAnswer(prompt, history = []) {
  const question = normalize(prompt)
    .replace(/\bdimanakah\b/g, 'di mana')
    .replace(/\bcentrl (computer|komputer)\b/g, 'central $1');
  if (/^(?:(?:minta |butuh )?bantuan (?:cs|central studio)|(?:kontak|nomor|whatsapp|wa) bantuan(?: (?:cs|central studio))?|(?:cs|central studio) (?:bermasalah|error) (?:hubungi siapa|lapor ke mana)|cara (?:menghubungi bantuan|lapor masalah) (?:cs|central studio))$/.test(question)) {
    return 'Untuk bantuan pemasangan, pembaruan, atau penggunaan Central Studio, hubungi WhatsApp Central Computer Lhokseumawe di ' + branches[0].phone + '. Buka tautan Bantuan via WhatsApp di bilah samping aplikasi.';
  }
  const previous = history.filter((turn) => turn?.role === 'user' && typeof turn.content === 'string').at(-1);
  const precedingQuestion = previous ? normalize(previous.content) : '';
  const named = subject.test(question);
  const followsCompany = subject.test(precedingQuestion) && inquiry.test(question);
  const branch = findBranch(question) || (followsCompany ? findBranch(precedingQuestion) : undefined);
  const withoutCompany = question.replace(subject, '').replace(/\s+/g, ' ').trim();
  const namedBranch = findBranch(question);
  const city = namedBranch?.city.toLowerCase();
  const search = branch
    ? (city ? withoutCompany.replace(new RegExp('\\b(?:di )?' + city + '\\b'), '').replace(/\s+/g, ' ').trim() : withoutCompany)
    : withoutCompany;
  const asksBranch = branch && /^(?:(?:apa|di mana|dimana|berapa|minta|info) )?(?:alamat|lokasi|cabang|kontak|telepon|nomor(?: telepon| hp| wa| whatsapp)?|wa|whatsapp)(?: cabang)?(?: di mana| dimana)?$/.test(search);
  if (!named && !followsCompany && !asksBranch) return null;

  const contact = branch ? `Hubungi Central Computer ${branch.city} di ${branch.phone}.`
    : 'Hubungi cabang terdekat. ' + branches.map(({ city, phone }) => `${city} (${phone})`).join(', ') + '.';

  if ((named || followsCompany) && /\b(?:tukar tambah|tambah tukar|trade[ -]?in|tuker tambah|tukar(?:in)? (?:laptop|pc|komputer)|(?:laptop|pc|komputer) (?:lama )?(?:saya )?ditukar)\b/.test(search)) {
    return tradeIn + ' ' + contact;
  }
  if (/\b(?:lelang|refurb\w*|rekondisi)\b/.test(search) ||
      (/\b(?:second|seken|bekas)\b/.test(search) && /\b(?:asalnya|dari mana|asal|kondisi)\b/.test(search))) {
    return secondhand + ' ' + contact;
  }
  const asksSecondhand = /\b(?:second|seken|bekas)\b/.test(search) ||
    (followsCompany && /\b(?:second|seken|bekas)\b/.test(precedingQuestion));
  if (asksSecondhand && /\b(?:garansi(?:nya)?|warranty|quality control|qc|pengecekan|kualitas|dicek|cek kondisi)\b/.test(search)) {
    return secondhandQuality + ' ' + contact;
  }
  if (/^(?:(?:alamat|lokasi|cabang|kontak|telepon|nomor(?: telepon| hp| wa| whatsapp)?|wa|whatsapp|di mana|dimana)(?: cabang)?(?: di mana| dimana)?|cabangnya di mana|cabangnya dimana|punya cabang di mana|punya cabang dimana|ada di mana|ada dimana)$/.test(search) ||
      asksBranch || (branch && /^(?:|apa itu|tentang|profil|informasi)$/.test(search))) {
    return branch ? describeBranch(branch) : 'Cabang Central Computer di Aceh\n\n' + addresses;
  }
  if (/\b(?:jam buka|jam tutup|jam operasional|buka jam|tutup jam|buka hari|buka sampai|hari ini buka|besok buka|masih buka|buka tidak|buka nggak|buka gak)\b/.test(search)) {
    return 'Jam operasional bisa berbeda menurut cabang dan hari. CS belum memiliki jadwal resmi setiap cabang. ' + contact;
  }
  if (/\b(?:garansi(?:nya)?|warranty)\b/.test(search) && search !== 'garansi') {
    return 'Central Computer menyediakan garansi resmi, garansi toko, dan servis bergaransi. Jenis, masa berlaku, serta ketentuannya bergantung pada produk atau servis. Tanyakan sambil menyebutkan unit atau nomor nota bila ada. ' + contact;
  }
  if (/\b(?:taksir|tawaran|jual (?:laptop|pc|komputer) (?:bekas|second|seken|lama|saya)|(?:laptop|pc) (?:lama|bekas) (?:saya )?mau dijual|menerima (?:laptop|pc) bekas|beli (?:laptop|pc) bekas saya)\b/.test(search)) {
    return 'Maaf, Central Computer saat ini belum menerima pembelian barang bekas dari perorangan. ' + contact;
  }
  const service = /\b(?:serv[ei]s|perbaiki|perbaikan|rusak|mati total|layar pecah|ganti layar|ganti baterai|perawatan|instalasi|instal ulang)\b/;
  if ((service.test(search) && !/^(?:serv[ei]s|(?:ada )?serv[ei]s apa saja)$/.test(search)) ||
      (followsCompany && service.test(precedingQuestion) && /\b(?:berapa lama|kapan selesai|biaya)\b/.test(search))) {
    return 'Central Computer menyediakan servis komputer, instalasi, serta perawatan. Teknisi perlu mengecek kondisi unit untuk memastikan penanganan, biaya, dan waktu pengerjaan. Sebutkan tipe perangkat serta gejalanya kepada cabang. ' + contact;
  }
  const product = productTopics.find(([pattern]) => pattern.test(search))?.[1];
  if (/\b(?:harga|berapa|stok|ready|tersedia|promo|diskon|termurah)\b/.test(search)) {
    return (product ? product + ' ' : '') + 'CS belum memiliki data harga, stok, atau promo terbaru. Sebutkan tipe barang yang kamu cari saat menghubungi cabang. ' + contact;
  }
  if (/\b(?:rekomendasi|konsultasi|cocok|budget|anggaran)\b/.test(search)) {
    return 'Central Computer menyediakan konsultasi kebutuhan perangkat. Sebutkan anggaran dan rencana penggunaan, misalnya untuk kuliah, kerja, usaha, atau gaming. ' + contact;
  }
  if (product && (inquiry.test(search) || /\b(?:ada|jual|menjual|punya)\b/.test(search))) {
    return product + ' Tanyakan tipe dan stok saat ini ke cabang. ' + contact;
  }
  if (/^(?:(?:jual|menjual) apa(?: saja)?|produk(?:nya)?(?: apa saja)?)$/.test(search)) return list('Produk Central Computer', products);
  if (/^(?:layanan(?:nya)?(?: apa saja)?|(?:ada )?serv[ei]s(?: apa saja)?)$/.test(search)) return list('Layanan Central Computer', services);
  if (/^(?:keunggulan(?:nya)?(?: apa saja)?|garansi(?:nya)?)$/.test(search)) return list('Keunggulan Central Computer', strengths);
  if (/^(?:|(?:siapa|apa)(?: itu)?|itu (?:siapa|apa)|tentang|profil|informasi(?: tentang)?|ceritakan tentang|(?:itu )?(?:toko|usaha) apa)$/.test(search)) return companyProfile;
  return null;
}
