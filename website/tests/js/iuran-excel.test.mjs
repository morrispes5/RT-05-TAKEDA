import test from 'node:test';
import assert from 'node:assert/strict';
import { kunci, model, buatBerkas, gambar, bacaBerkas, isiBerkas } from '../../resources/js/iuran/excel.js';
import { bukuContoh } from './buku-contoh.mjs';
import { bukuKerja, buka, bungkus, periksaXml, huruf } from './berkas-contoh.mjs';

const RUSAK = { message: 'Berkas ini bukan Excel .xlsx yang bisa dibaca.' };
const lembarXml = data => buka(data).get('xl/worksheets/sheet4.xml').teks;
const sel = (xml, ref) => new RegExp(`<c r="${ref}"(?: [^>]*?)?(?:/>|>.*?</c>)`).exec(xml)?.[0];
const nilai = (xml, ref) => { const m = /<v>(.*?)<\/v>/.exec(sel(xml, ref) ?? ''); return m ? Number(m[1]) : null; };
const periksaSemua = data => { for (const [nama, e] of buka(data)) if (/\.(xml|rels)$/.test(nama)) assert.doesNotThrow(() => periksaXml(e.teks), nama); };

// Satu rumah aplikasi: bulan = {1..12: [iuran, sumbangan, metode, buku_lama]}.
const rumah = (kode, bulan) => {
    const [blok, nomor] = kode.split('-');
    return { kode, id: 'id-' + kode, blok, nomor, bulan: Array.from({ length: 12 }, (_, i) => bulan[i + 1] ? { terbayar: bulan[i + 1][0], sumbangan: bulan[i + 1][1] ?? 0, metode: bulan[i + 1][2] ?? 'tunai', buku_lama: !!bulan[i + 1][3], sisa: 0, pembayaran: ['p'] } : null) };
};
const aplikasi = (...daftar) => ({ tahun: 2026, bulan_berjalan: '2026-12', rumah: daftar });
const OKT = 35, NOV = 37, DES = 39;

test('kunci rumah', () => {
    assert.equal(kunci('D1', '01'), 'd1|1');
    assert.equal(kunci('Blok D 5', '5a'), 'd5|5a');
    assert.equal(kunci('blok d-1', 'No. 12 A'), 'd1|12a');
    assert.equal(kunci('D2', 'nomor 007'), 'd2|7');
    assert.equal(kunci('D2', 12.0), 'd2|12');
    assert.equal(kunci('D2', '12.0'), 'd2|12');
    assert.equal(kunci('D2', '0'), 'd2|0');
    assert.equal(kunci('Ḋ3', 'nomer 4'), 'd3|4');
});

test('model: jumlah, warna, status, dan nama', () => {
    const buku = bukuContoh(), m = model(buku, { nama: new Map([[kunci('D1', '2'), 'Nama Dari Berkas']]) });
    const jumlah = f => buku.rumah.reduce((a, h) => a + h.bulan.reduce((x, b) => x + (b ? f(b) : 0), 0), 0);
    const total = m.awal + buku.rumah.length;
    assert.equal(m.c['AO' + total].v, jumlah(b => b.terbayar));
    assert.equal(m.c['AP' + total].v, jumlah(b => b.sumbangan));
    assert.equal(m.c['AM' + total].v, buku.rumah.reduce((a, h) => a + (h.bulan[11]?.terbayar ?? 0), 0));
    buku.rumah.forEach((h, i) => {
        const r = m.awal + i;
        assert.equal(m.c['E' + r].v, h.kepala ?? (h.kode === 'D1-2' ? 'Nama Dari Berkas' : null));
        assert.equal(m.c['AO' + r].v, h.bulan.reduce((a, b) => a + (b?.terbayar ?? 0), 0));
        if (!h.tagihan_aktif) assert.equal(m.c['AQ' + r].v, 'KOSONG');
        h.bulan.forEach((b, k) => { if (b?.metode === 'transfer' && h.bulan.some(x => x?.terbayar)) assert.equal(m.c[huruf(17 + 2 * k) + r].s.f, 'FFC000'); });
    });
    assert.equal(m.bulanIni, 12);
});

test('buatBerkas: zip sah, XML utuh, nilai tersimpan benar, dan bisa dibaca kembali', async () => {
    const buku = bukuContoh();
    buku.rumah[0].kepala = 'A & <B> "C"\u0001';
    const data = await buatBerkas(buku), isi = buka(data);
    periksaSemua(data);
    assert.match(isi.get('xl/workbook.xml').teks, /name="IURAN 2026"/);
    const xml = isi.get('xl/worksheets/sheet1.xml').teks, total = 6 + buku.rumah.length;
    assert.equal(nilai(xml, 'AO' + total), buku.rumah.flatMap(h => h.bulan).reduce((a, b) => a + (b?.terbayar ?? 0), 0));
    const baca = await bacaBerkas(data, 2026);
    assert.equal(baca.rumah, buku.rumah.length);
    assert.equal(baca.nama.get('d1|1'), 'A & <B> "C"');
    // Semua pembayaran buku sudah ada di berkas buatan sendiri.
    const ulang = await isiBerkas(data, buku);
    assert.deepEqual([ulang.terisi, ulang.beda, ulang.tidakAda], [0, [], []]);
    assert.ok(ulang.sama > 0);
});

test('bacaBerkas: nama, teks kaya, entitas, dan berhenti di TOTAL', async () => {
    const data = bukuKerja([
        { blok: 'D1', nomor: 1, nama: '~Budi & "Sri" <Contoh>' },
        { blok: 'Blok D 1', nomor: '12A', nama: 'Tiruan Dua' },
        { blok: 'D2', nomor: 3 },
    ]);
    const hasil = await bacaBerkas(data, 2026);
    assert.equal(hasil.lembar, 'Iuran 2026 ');
    assert.equal(hasil.rumah, 3);
    assert.deepEqual([...hasil.nama], [['d1|1', 'Budi & "Sri" <Contoh>'], ['d1|12a', 'Tiruan Dua']]);
    assert.ok(!JSON.stringify([...hasil.nama]).includes('3174'));
});

test('bacaBerkas: pesan galat', async () => {
    const satu = [{ blok: 'D1', nomor: 1 }];
    await assert.rejects(bacaBerkas(bukuKerja(satu), 2027), { message: 'Lembar IURAN 2027 tidak ada di berkas ini.' });
    const geser = ['FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC', 'JAN'];
    await assert.rejects(bacaBerkas(bukuKerja(satu, { judulBulan: geser }), 2026), { message: 'Susunan kolom bulan berbeda dari rekap iuran.' });
    const indo = ['Januari', 'FEB', 'MAR', 'APR', 'MEI', 'JUN', 'JUL', 'AGT', 'SEP', 'OKT', 'NOV', 'DES'];
    assert.equal((await bacaBerkas(bukuKerja(satu, { judulBulan: indo }), 2026)).rumah, 1);
    await assert.rejects(bacaBerkas(new TextEncoder().encode('bukan zip sama sekali, hanya teks biasa'), 2026), RUSAK);
    await assert.rejects(bacaBerkas(new Uint8Array(16 * 2 ** 20), 2026), RUSAK);
    await assert.rejects(bacaBerkas(bungkus([['halo.txt', 'x']]), 2026), RUSAK);
    await assert.rejects(bacaBerkas(bungkus([['xl/workbook.xml', Buffer.alloc(41 * 2 ** 20)]]), 2026), RUSAK);
    const sandi = bukuKerja(satu), b = Buffer.from(sandi);
    b.writeUInt16LE(1, b.indexOf(Buffer.from([80, 75, 1, 2])) + 8);
    await assert.rejects(bacaBerkas(b, 2026), RUSAK);
    await assert.rejects(bacaBerkas(sandi.subarray(0, sandi.length - 30), 2026), RUSAK);
});

test('isiBerkas: isi, sama, beda, tidak ada, warna transfer, bagian lain utuh', async () => {
    const data = bukuKerja([
        { blok: 'D1', nomor: 1, nama: 'Satu', sel: { [NOV]: 75000, [DES]: 0 } },
        { blok: 'D1', nomor: 2, sel: { [OKT]: 50000, [NOV]: 'lunas', [DES]: { f: '75000*1', v: 75000 } } },
        { blok: 'D1', nomor: 3, tanpaSel: [OKT, OKT + 1, DES, DES + 1], atr: ' s="1" customFormat="1"' },
        { blok: 'D1', nomor: 4, sel: { [OKT + 1]: 10000 } },
    ]);
    const buku = aplikasi(
        rumah('D1-1', { 1: [75000, 0, 'transfer', true], 10: [75000, 25000, 'transfer'], 11: [75000], 12: [75000] }),
        rumah('D1-2', { 10: [75000], 11: [75000], 12: [75000] }),
        rumah('D1-3', { 10: [75000, 0, 'transfer'], 12: [0, 30000, 'transfer'] }),
        rumah('D1-4', { 10: [75000, 25000] }),
        rumah('D9-9', { 12: [75000] }),
        rumah('D9-8', { 5: [75000, 0, 'tunai', true] }),
    );
    const hasil = await isiBerkas(data, buku), xml = lembarXml(hasil.data);
    periksaSemua(hasil.data);
    assert.equal(hasil.terisi, 4); // D1-1 Okt & Des, D1-3 Okt & Des
    assert.equal(hasil.sama, 1); // D1-1 Nov
    assert.deepEqual(hasil.tidakAda, ['D9-9']);
    assert.deepEqual(hasil.beda, [
        { kode: 'D1-2', bulan: 10, berkas: 50000, aplikasi: 75000, kolom: 'iuran', sel: 'AI7' },
        { kode: 'D1-2', bulan: 11, berkas: 'lunas', aplikasi: 75000, kolom: 'iuran', sel: 'AK7' },
        { kode: 'D1-2', bulan: 12, berkas: '=75000*1', aplikasi: 75000, kolom: 'iuran', sel: 'AM7' },
        { kode: 'D1-4', bulan: 10, berkas: 10000, aplikasi: 25000, kolom: 'sumbangan', sel: 'AJ9' },
    ]);
    assert.equal(nilai(xml, 'AI6'), 75000); assert.equal(nilai(xml, 'AJ6'), 25000); assert.equal(nilai(xml, 'AM6'), 75000);
    assert.equal(nilai(xml, 'Q6'), null); // buku lama tidak disentuh
    assert.equal(nilai(xml, 'AI7'), 50000); assert.equal(nilai(xml, 'AI9'), null); // bulan beda tidak diisi sebagian
    assert.equal(nilai(xml, 'AI8'), 75000); assert.equal(nilai(xml, 'AN8'), 30000);
    // Sel sisipan berurutan menurut kolom; spans dibuang.
    const baris8 = /<row r="8"[^>]*>(.*?)<\/row>/.exec(xml);
    const kolom = [...baris8[1].matchAll(/<c r="([A-Z]+)8"/g)].map(m => [...m[1]].reduce((n, h) => n * 26 + h.charCodeAt(0) - 64, 0));
    assert.deepEqual(kolom, [...kolom].sort((a, b) => a - b));
    assert.ok(!baris8[0].slice(0, baris8[0].indexOf('>')).includes('spans'));

    // Gaya: transfer = salinan xf dengan isian FFC000; tunai dan sumbangan tetap.
    const gaya = buka(hasil.data).get('xl/styles.xml').teks;
    assert.match(gaya, /<fills count="4">/);
    const xfs = /<cellXfs count="(\d+)">(.*)<\/cellXfs>/.exec(gaya), daftar = xfs[2].match(/<xf [^>]*?(?:\/>|>.*?<\/xf>)/g);
    assert.equal(Number(xfs[1]), daftar.length);
    const gayaSel = ref => daftar[Number(/ s="(\d+)"/.exec(sel(xml, ref))?.[1] ?? 0)];
    assert.match(gayaSel('AI6'), /numFmtId="3" fontId="0" fillId="3".*<alignment horizontal="right"\/>/);
    assert.match(gayaSel('AJ6'), /fillId="2"/);
    assert.match(gayaSel('AM6'), /fillId="2"/);
    assert.match(gayaSel('AI8'), /numFmtId="0" fontId="0" fillId="3"/); // gaya baris untuk sel baru

    const lama = buka(data), baru = buka(hasil.data);
    assert.deepEqual([...baru.keys()], [...lama.keys()]);
    for (const [nama, e] of lama) {
        if (['xl/workbook.xml', 'xl/worksheets/sheet4.xml', 'xl/styles.xml'].includes(nama)) continue;
        assert.ok(baru.get(nama).mentah.equals(e.mentah), nama);
        assert.equal(baru.get(nama).metode, e.metode);
    }
    assert.match(baru.get('xl/workbook.xml').teks, /<calcPr calcId="191029" fullCalcOnLoad="1"\/>/);
    // Di luar sel yang ditulis, lembar tidak berubah.
    const tanpa = s => s.replace(/<c r="(AI|AJ|AM|AN)[68]"(?: [^>]*?)?(?:\/>|>.*?<\/c>)/g, '').replace(/ spans="2:43"/g, '');
    assert.equal(tanpa(xml), tanpa(lama.get('xl/worksheets/sheet4.xml').teks));

    const ulang = await isiBerkas(hasil.data, buku);
    assert.equal(ulang.terisi, 0);
    assert.equal(ulang.sama, 5);
    assert.deepEqual(ulang.data, hasil.data);
    assert.equal((await bacaBerkas(hasil.data, 2026)).rumah, 4);
});

test('isiBerkas: sel gabungan, rumah ganda, dan calcPr yang belum ada', async () => {
    const data = bukuKerja([{ blok: 'D1', nomor: 1, sel: { [OKT]: 'CUTI' } }, { blok: 'D1', nomor: 2 }, { blok: 'D1', nomor: 2 }, { blok: 'D1', nomor: 3 }],
        { gabung: ['AI6:AN6'], calcPr: '' });
    const buku = aplikasi(rumah('D1-1', { 12: [75000] }), rumah('D1-2', { 12: [75000] }), rumah('D1-3', { 12: [75000] }));
    const hasil = await isiBerkas(data, buku);
    periksaSemua(hasil.data);
    assert.deepEqual(hasil.beda, [{ kode: 'D1-1', bulan: 12, berkas: 'CUTI', aplikasi: 75000, kolom: 'iuran', sel: 'AM6' }]);
    assert.deepEqual(hasil.ganda, ['D1-2']);
    assert.equal(hasil.terisi, 1);
    assert.match(buka(hasil.data).get('xl/workbook.xml').teks, /<\/definedNames><calcPr fullCalcOnLoad="1"\/><extLst\/>/);
});

test('gambar: DOM tabel tanpa innerHTML', () => {
    const buat = tag => ({ tag, anak: [], style: { setProperty(n, v) { this[n] = v; } }, ownerDocument: null, appendChild(e) { this.anak.push(e); return e; }, replaceChildren() { this.anak = []; } });
    const tabel = buat('table');
    tabel.ownerDocument = { createElement: buat, createTextNode: teks => ({ textContent: teks }) };
    const buku = bukuContoh();
    buku.rumah[0].kepala = '<img src=x>';
    const ukuran = gambar(tabel, buku);
    assert.deepEqual(tabel.anak.map(e => e.tag), ['colgroup', 'thead', 'tbody']);
    const [grup, , badan] = tabel.anak, m = model(buku);
    assert.equal(badan.anak.length, m.baris);
    assert.equal(badan.anak[5].anak.find(e => e.className === 'nm').textContent, '<img src=x>');
    assert.equal(badan.anak[5].anak.length, grup.anak.length);
    assert.ok(ukuran.beku < ukuran.kolomBulan && ukuran.kolomBulan < ukuran.lebar);
    assert.deepEqual([2, 3, 4].map(i => badan.anak[i].anak[0].style['--atas']), ['0px', '41px', '69px']);
    assert.ok(badan.anak[2].anak.every(e => e.style['--atas'] === '0px'));
    assert.equal(badan.anak[5].anak[1].style['--atas'], undefined);

    const nama = new Map([[kunci('D1', '2'), 'Nama Berkas']]), sama = gambar(tabel, buku, { kode: true, nama });
    assert.deepEqual(sama, ukuran);
    const selNama = i => tabel.anak[2].anak[m.awal - 1 + i].anak.find(e => e.className === 'nm');
    assert.deepEqual(selNama(1).anak.map(e => e.textContent), ['D1-2', ' Nama Berkas']);
    assert.equal(selNama(1).anak[0].tag, 'b');
    const tanpa = buku.rumah.findIndex((h, i) => i > 1 && !h.kepala);
    assert.deepEqual(selNama(tanpa).anak.map(e => e.textContent), [buku.rumah[tanpa].kode]);
    assert.equal(model(buku).c.E7.v, null); // kode tidak masuk ke berkas
});

test('isiBerkas: isian transfer yang sudah ada dipakai ulang', async () => {
    const buku = bukuContoh();
    const h = buku.rumah.find(x => x.tagihan_aktif && x.bulan[11] && !x.bulan[11].terbayar);
    const data = await buatBerkas(buku);
    Object.assign(h.bulan[11], { terbayar: h.wajib, metode: 'transfer', sisa: 0 });
    const hasil = await isiBerkas(data, buku);
    assert.equal(hasil.terisi, 1);
    periksaSemua(hasil.data);
    const fills = d => /<fills count="(\d+)">/.exec(buka(d).get('xl/styles.xml').teks)[1];
    assert.equal(fills(hasil.data), fills(data));
});

test('berkas dengan data terkompresi yang rusak ditolak', async () => {
    const data = bukuKerja([{ blok: 'D1', nomor: 1 }]), b = Buffer.from(data);
    const mentah = buka(data).get('xl/workbook.xml').mentah;
    b.fill(0xFF, b.indexOf(mentah), b.indexOf(mentah) + 20);
    await assert.rejects(bacaBerkas(b, 2026), RUSAK);
});

test('model: bulan berjalan tidak merah; keringanan tidak merah', () => {
    const b = (terbayar, sisa) => ({ terbayar, sumbangan: 0, sisa, metode: null });
    const satu = bulan => ({ kode: 'D1-1', blok: 'D1', nomor: '1', jalan: 'Mawar 8', kepala: null, tagihan_aktif: true, bulan: Array.from({ length: 12 }, (_, i) => bulan[i + 1] ?? null) });
    const uji = (bulan, berjalan = '2026-12') => model({ tahun: 2026, bulan_berjalan: berjalan, rumah: [satu(bulan)] });
    let m = uji({ 11: b(75000, 0), 12: b(0, 75000) });
    assert.equal(m.c.AQ6.v, 'AKTIF'); assert.equal(m.c.AM6.s.f, null);
    m = uji({ 11: b(0, 75000), 12: b(75000, 0) });
    assert.equal(m.c.AQ6.v, 'KURANG BAYAR'); assert.equal(m.c.AK6.s.f, 'FF0000');
    m = uji({ 9: b(0, 0), 10: b(75000, 0) });
    assert.equal(m.c.AG6.s.f, null); assert.equal(m.c.AQ6.v, 'AKTIF');
    m = uji({ 1: b(0, 75000) }, '2026-01');
    assert.equal(m.c.AQ6.v, 'AKTIF'); assert.equal(m.c.Q6.s.f, null);
    assert.equal(uji({ 12: b(0, 75000) }, '2027-01').c.AM6.s.f, 'FFFF00');
});

// Mengganti gaya sel bulan pada lembar tiruan: {ref: indeksXf}, dengan isian tambahan di styles.
async function denganWarna(data, warnaSel) {
    const isi = buka(data), fills = Object.values(warnaSel);
    const gaya = isi.get('xl/styles.xml').teks
        .replace('<fills count="3">', '<fills count="' + (3 + fills.length) + '">')
        .replace('</fills>', fills.map(f => '<fill><patternFill patternType="' + (f.pola ?? 'solid') + '"><fgColor ' + f.warna + '/></patternFill></fill>').join('') + '</fills>')
        .replace('<cellXfs count="4">', '<cellXfs count="' + (4 + fills.length) + '">')
        .replace('</cellXfs>', fills.map((_, i) => '<xf numFmtId="0" fontId="0" fillId="' + (3 + i) + '" borderId="0" xfId="0"/>').join('') + '</cellXfs>');
    let lembar = lembarXml(data);
    Object.keys(warnaSel).forEach((ref, i) => { lembar = lembar.replace(new RegExp('(<c r="' + ref + '" s=")\\d+'), '$1' + (4 + i)); });
    return bungkus([...isi].map(([n, e]) => [n, n === 'xl/styles.xml' ? gaya : n === 'xl/worksheets/sheet4.xml' ? lembar : e.isi]));
}

const tagih = (kode, daftar, ubah = {}) => {
    const h = rumah(kode, {});
    for (const m of daftar) h.bulan[m - 1] = { terbayar: 0, sumbangan: 0, sisa: 75000, buku_lama: false, metode: null, pembayaran: [], ...ubah };
    return h;
};

test('isiBerkas: belum dicatat, warna transfer, dan bayar di muka', async () => {
    const kol = m => 15 + 2 * m, warna = {
        1: { warna: 'rgb="FFFFC000"' }, 2: { warna: 'rgb="ff00b0f0"' }, 3: { warna: 'theme="5"' }, 4: { warna: 'indexed="51"' },
        5: { warna: 'rgb="FF92D050"' }, 6: { warna: 'rgb="FFFFC000"', pola: 'darkGrid' }, 7: { warna: 'rgb="FFFFC000" tint="0.4"' },
    };
    let data = bukuKerja([{ blok: 'D1', nomor: 1, sel: Object.fromEntries([1, 2, 3, 4, 5, 6, 7].map(m => [kol(m), 75000])) }]);
    data = await denganWarna(data, Object.fromEntries(Object.entries(warna).map(([m, w]) => [huruf(kol(+m)) + 6, w])));
    let hasil = await isiBerkas(data, aplikasi(tagih('D1-1', [1, 2, 3, 4, 5, 6, 7])));
    assert.deepEqual(hasil.belum.map(x => x.transfer), [true, true, false, false, false, false, false]);
    assert.deepEqual(hasil.belum[0], { kode: 'D1-1', rumah_id: 'id-D1-1', bulan: 1, iuran: 75000, sumbangan: 0, transfer: true, sel: 'Q6' });
    assert.deepEqual([hasil.terisi, hasil.beda, hasil.dimuka], [0, [], []]);
    assert.deepEqual(hasil.data, data);
});

test('isiBerkas: belum hanya untuk angka bulat polos', async () => {
    const kol = m => 15 + 2 * m;
    const data = bukuKerja([
        { blok: 'D1', nomor: 1, sel: {
            [kol(1)]: 'lunas', [kol(2)]: { f: '75000', v: 75000 }, [kol(3)]: 75000.5, [kol(4)]: -75000, [kol(5)]: 150000,
            [kol(6) + 1]: 25000, [kol(7)]: 0, [kol(8)]: 75000, [kol(8) + 1]: 'x', [kol(9)]: 85000, [kol(9) + 1]: 15000, [kol(10)]: 75000, [kol(11)]: 75000,
        } },
        { blok: 'D1', nomor: 2, sel: { [kol(1)]: 75000, [kol(2)]: 75000, [kol(3)]: 75000 } },
        { blok: 'D1', nomor: 3, sel: { [kol(1)]: 75000 } },
        { blok: 'D1', nomor: 3, sel: {} },
    ], { gabung: [huruf(kol(5)) + '6:' + huruf(kol(5) + 1) + '6'] });
    const satu = tagih('D1-1', [1, 2, 3, 4, 5, 6, 7, 8, 9]);
    satu.bulan[9] = { ...satu.bulan[8], buku_lama: true };
    satu.bulan[10] = { ...satu.bulan[8], sisa: 0 };
    const dua = tagih('D1-2', [1], { pembayaran: ['p'] });
    dua.bulan[1] = { ...dua.bulan[0], pembayaran: [], sisa: 0 };
    const hasil = await isiBerkas(data, aplikasi(satu, dua, tagih('D1-3', [1])));
    assert.deepEqual(hasil.belum.map(x => [x.kode, x.bulan, x.iuran, x.sumbangan]), [['D1-1', 9, 85000, 15000]]);
    assert.deepEqual(hasil.beda.map(x => [x.bulan, x.kolom, x.berkas, x.aplikasi, x.sel]), [
        [1, 'iuran', 'lunas', 0, 'Q6'], [2, 'iuran', '=75000', 0, 'S6'], [3, 'iuran', 75000.5, 0, 'U6'], [4, 'iuran', -75000, 0, 'W6'],
        [5, 'iuran', 150000, 0, 'Y6'], [8, 'sumbangan', 'x', 0, 'AF6'],
    ]);
    assert.deepEqual(hasil.ganda, ['D1-3']);
    assert.deepEqual(hasil.dimuka, []);
});

test('isiBerkas: bulan depan masuk dimuka, bukan belum', async () => {
    const data = bukuKerja([{ blok: 'D1', nomor: 1, sel: { 17: 75000, 19: 75000, 21: 75000, 23: 'KOSONG', 25: { f: '1*75000', v: 75000 } } }]);
    const hasil = await isiBerkas(data, { ...aplikasi(rumah('D1-1', {})), bulan_berjalan: '2026-01' });
    assert.deepEqual(hasil.belum, []);
    assert.deepEqual(hasil.dimuka, [{ kode: 'D1-1', bulan: 2, iuran: 75000, sel: 'S6' }, { kode: 'D1-1', bulan: 3, iuran: 75000, sel: 'U6' }]);
    assert.deepEqual(hasil.beda.map(x => x.sel), ['Y6']);
});
