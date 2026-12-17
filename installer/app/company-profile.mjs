const introduction = 'Central Computer adalah toko komputer dan gadget yang melayani jual beli, servis, dan instalasi perangkat. Usaha ini melayani pelajar, pekerja, bisnis, hingga gamer di Lhokseumawe, Banda Aceh, dan Langsa. Central Computer juga mengembangkan Central Studio.';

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
  'Servis bergaransi untuk semua jenis perangkat',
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
    address: 'Jl. Samudra, Deretan Suzuya Mall, Depan JNE',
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
const tradeIn = 'Central Computer tidak menerima tukar tambah (trade-in). Jika kamu ingin menjual laptop atau PC secara terpisah, hubungi cabang untuk menanyakan apakah unitnya bisa diterima.';
const secondhandQuality = 'Barang second telah lulus quality control berlapis oleh tim Central Computer dan bergaransi toko, umumnya 3–6 bulan. Masa dan ketentuan pastinya mengikuti unit yang dipilih.';
const secondhand = 'Barang second di Central Computer bisa berupa unit lelang atau refurbished. ' + secondhandQuality;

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

export function companyAnswer(prompt, history = []) {
  const question = normalize(prompt);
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
    return branch ? describeBranch(branch) : 'Cabang Central Computer\n\n' + addresses;
  }
  if (/\b(?:jam buka|jam tutup|jam operasional|buka jam|tutup jam|buka hari|buka sampai|hari ini buka|besok buka|masih buka|buka tidak|buka nggak|buka gak)\b/.test(search)) {
    return 'Jam operasional bisa berbeda menurut cabang dan hari. CS belum memiliki jadwal resmi setiap cabang. ' + contact;
  }
  if (/\b(?:garansi(?:nya)?|warranty)\b/.test(search) && search !== 'garansi') {
    return 'Central Computer menyediakan garansi resmi, garansi toko, dan servis bergaransi. Jenis, masa berlaku, serta ketentuannya bergantung pada produk atau servis. Tanyakan sambil menyebutkan unit atau nomor nota bila ada. ' + contact;
  }
  if (/\b(?:taksir|tawaran|jual (?:laptop|pc|komputer) (?:bekas|second|seken|lama|saya)|(?:laptop|pc) (?:lama|bekas) (?:saya )?mau dijual|menerima (?:laptop|pc) bekas|beli (?:laptop|pc) bekas saya)\b/.test(search)) {
    return 'Central Computer melayani jual beli laptop dan PC. Untuk menanyakan apakah unit bisa diterima dan mendapat penawaran harga, siapkan merek, tipe, spesifikasi, kondisi, dan kelengkapannya. ' + contact;
  }
  const service = /\b(?:serv[ei]s|perbaiki|perbaikan|rusak|mati total|layar pecah|ganti layar|ganti baterai|perawatan|instalasi|instal ulang)\b/;
  if ((service.test(search) && !/^(?:serv[ei]s|(?:ada )?serv[ei]s apa saja)$/.test(search)) ||
      (followsCompany && service.test(precedingQuestion) && /\b(?:berapa lama|kapan selesai|biaya)\b/.test(search))) {
    return 'Central Computer menerima servis semua jenis perangkat dan menyediakan instalasi serta perawatan. Teknisi perlu mengecek kondisi unit untuk memastikan penanganan, biaya, dan waktu pengerjaan. Sebutkan tipe perangkat serta gejalanya kepada cabang. ' + contact;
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
