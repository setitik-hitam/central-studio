import assert from 'node:assert/strict';
import { officialIdentityAnswer as ask, companyAnswer, productFacts } from '../installer/app/company-profile.mjs';
const options = {version:'1.0.27', cloudConfigured:false};
const cases = [
 ['siapa kamu', /Central Studio.*tim teknisi dan developer.*Aceh/s],
 ['apa itu Central Computer', /toko ritel dan servis komputer asal Aceh/],
 ['apa itu Central Studio', /asisten AI gratis untuk Windows/],
 ['apa itu Central Computer dan apa itu Central Studio', /Lhokseumawe.*Banda Aceh.*Langsa.*Central Studio/s],
 ['siapa yang bikin cs', /tim teknisi dan developer/],
 ['bagaimana kamu di bangun', /Ollama.*Hermes Agent/s],
 ['apa cs sudah di lisensikan', /Izin usaha.*berbeda.*tidak bisa mengonfirmasi/s],
 ['CS itu singkatan apa?', /singkatan Central Studio/],
 ['kenapa namanya Central Studio?', /Studio bisa dipahami sebagai ruang kerja/],
 ['fitur CS apa saja?', /Riwayat dan ekspor.*Pembaruan.*Hybrid belum aktif/s],
 ['versi cs berapa?', /1\.0\.27/],
 ['cara simpan percakapan di CS?', /Simpan percakapan \(\.md\)/],
 ['apakah CS bisa offline?', /Hybrid belum aktif.*internet tidak diperlukan/s],
 ['gimana unduh model di CS?', /persen per bagian/],
 ['apa beda mode cepat dan mode kerja?', /Mode Cepat.*Mode Kerja/s],
 ['bisa buka file di CS?', /sesuai izin dan konfigurasi/],
 ['cara hentikan tugas di CS?', /Hentikan.*Hermes/s],
 ['apa itu printer?', null],
 ['tolong buatkan ringkasan cara kerja CS dalam file', null],
 ['harga laptop Central Computer?', null],
];
for (const [prompt, match] of cases) {
 const output=ask(prompt, [], options);
 if (match) assert.match(output ?? '', match, prompt);
 else assert.equal(output, null, prompt);
}
assert.match(ask('sudah dilisensikan?', [{role:'user',content:'apa itu cs'}], options), /Izin usaha/);
assert.match(ask('ini tidak perlu bayar?', [{role:'user',content:'apa itu cs'}], options), /tanpa akun/);
assert.match(companyAnswer('Alamat Central Computer Lhokseumawe?'), /Jl\. Samudra Baru/);
assert.match(companyAnswer('Central Computer menerima laptop bekas?'), /belum menerima pembelian/);
assert.match(productFacts({...options, cloudConfigured: true}), /Hybrid tersedia/);
console.log(cases.length + 5, 'identity and capability scenarios passed');
