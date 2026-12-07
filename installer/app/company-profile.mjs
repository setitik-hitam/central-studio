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
  'Servis bergaransi',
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

export const companyProfile = [
  'CENTRAL COMPUTER\nPusat Komputer & Gadget\nWhere Technology Meets Trust',
  introduction,
  list('Produk', products),
  list('Layanan', services),
  list('Keunggulan', strengths),
  'Cabang\n\n' + addresses,
].join('\n\n');

export function companyAnswer(prompt) {
  const question = prompt.toLowerCase().replace(/[,.!?]+/g, ' ').replace(/\s+/g, ' ').trim()
    .replace(/^(?:hai|halo|hei) /, '').replace(/ (?:sih|ya|dong)$/, '');
  const subject = 'central computer';
  if (!question.includes(subject)) return null;
  const branch = branches.find(({ city }) => question.endsWith(' ' + city.toLowerCase()));
  const withoutCompany = question.replace(subject, '').replace(/\s+/g, ' ').trim();
  const search = branch
    ? withoutCompany.slice(0, -branch.city.length).trim().replace(/(?:^| )di$/, '').trim()
    : withoutCompany;
  if (/^(?:(?:alamat|lokasi|cabang|kontak|telepon|nomor(?: telepon| hp| wa| whatsapp)?|wa|whatsapp|di mana|dimana)(?: cabang)?(?: di mana| dimana)?|cabangnya di mana|cabangnya dimana|punya cabang di mana|punya cabang dimana|ada di mana|ada dimana)$/.test(search) ||
      (branch && /^(?:|apa itu|tentang|profil|informasi)$/.test(search))) {
    return branch ? describeBranch(branch) : 'Cabang Central Computer\n\n' + addresses;
  }
  if (/^(?:(?:jual|menjual) apa(?: saja)?|produk(?:nya)?(?: apa saja)?)$/.test(search)) return list('Produk Central Computer', products);
  if (/^(?:layanan(?:nya)?(?: apa saja)?|(?:ada )?serv[ei]s(?: apa saja)?)$/.test(search)) return list('Layanan Central Computer', services);
  if (/^(?:keunggulan(?:nya)?(?: apa saja)?|garansi(?:nya)?)$/.test(search)) return list('Keunggulan Central Computer', strengths);
  if (/^(?:|apa(?: itu)?|itu apa|siapa|itu siapa|tentang|profil|informasi(?: tentang)?|ceritakan tentang)$/.test(search)) return companyProfile;
  return null;
}
