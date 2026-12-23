import { test } from 'node:test';
import assert from 'node:assert/strict';
import { angka, bulanDepan, cari, cariKode, rencana, rentang, rp, status, tempelan, tepat } from '../../resources/js/iuran/hitung.js';
import { bukuContoh } from './buku-contoh.mjs';

const bulan = (sisa, wajib = 75000) => ({ wajib, terbayar: wajib - sisa, sumbangan: 0, keringanan: 0, sisa, buku_lama: false, metode: null, pembayaran: [] });
const rumah = (sisa, wajib = 75000) => ({ id: 'x', kode: 'D3-12', blok: 'D3', nomor: '12', kepala: null, tagihan_aktif: true,
    bulan: Array.from({ length: 12 }, (_, m) => m in sisa ? bulan(sisa[m], wajib) : bulan(0, wajib)),
    tunggakan: Object.entries(sisa).filter(([, s]) => s > 0).map(([m, s]) => ({ periode: `2026-${String(+m + 1).padStart(2, '0')}`, sisa: s })) });

test('uang pas, kurang, dan lebih tanpa tunggakan lain', () => {
    const h = rumah({ 11: 75000 });
    assert.deepEqual({ ...rencana(h, 2026, 11, 75000), pilihan: 0 }, { periode: ['2026-12'], sisa: 75000, lebih: null, kurang: 0, sumbangan: 0, titipan: 0, perlu: false, pilihan: 0 });
    assert.equal(rencana(h, 2026, 11, 50000).kurang, 25000);
    const lebih = rencana(h, 2026, 11, 100000);
    assert.equal(lebih.sumbangan, 25000); assert.equal(lebih.perlu, false); assert.equal(lebih.lebih, 'sumbangan');
    const titip = rencana(h, 2026, 11, 100000, 'titipan');
    assert.equal(titip.titipan, 25000); assert.equal(titip.sumbangan, 0); assert.deepEqual(titip.pilihan, ['sumbangan', 'titipan']);
});

test('lebih yang pas menutup tunggakan dibaca sebagai beberapa bulan, bukan sumbangan', () => {
    const h = rumah({ 9: 75000, 10: 75000, 11: 75000 });
    const tiga = rencana(h, 2026, 11, 225000);
    assert.deepEqual(tiga.periode, ['2026-10', '2026-11', '2026-12']);
    assert.equal(tiga.sisa, 225000); assert.equal(tiga.lebih, null); assert.equal(tiga.sumbangan, 0); assert.equal(tiga.perlu, false);
    assert.deepEqual(rencana(h, 2026, 11, 150000).periode, ['2026-10', '2026-12'], 'tertua dulu');
    // Semua tunggakan tertutup dan masih ada lebih → sumbangan.
    const lebih = rencana(h, 2026, 11, 250000);
    assert.equal(lebih.sumbangan, 25000); assert.equal(lebih.periode.length, 3);
});

test('lebih yang tidak pas selama masih menunggak harus dipilih (ADR63)', () => {
    const h = rumah({ 9: 75000, 11: 75000 });
    const r = rencana(h, 2026, 11, 85000);
    assert.equal(r.perlu, true); assert.equal(r.lebih, null); assert.equal(r.uangLebih, 10000);
    assert.deepEqual(r.pilihan, ['tunggakan', 'sumbangan', 'titipan']);
    const cicil = rencana(h, 2026, 11, 85000, 'tunggakan');
    assert.deepEqual(cicil.periode, ['2026-10', '2026-12']); assert.equal(cicil.sisa, 150000); assert.equal(cicil.kurang, 65000); assert.equal(cicil.perlu, false);
    assert.equal(rencana(h, 2026, 11, 85000, 'sumbangan').sumbangan, 10000);
});

test('lebih sebesar satu bulan iuran ke atas ditanya dulu, tidak langsung jadi sumbangan', () => {
    const satu = rumah({ 11: 75000 }), tiga = rumah({ 9: 75000, 10: 75000, 11: 75000 });
    assert.equal(rencana(satu, 2026, 11, 149000).perlu, false);
    assert.equal(rencana(satu, 2026, 11, 150000).perlu, true, 'bisa jadi bayar di muka');
    assert.equal(rencana(satu, 2026, 11, 750000).perlu, true, 'bisa jadi kelebihan satu nol');
    const r = rencana(tiga, 2026, 11, 450000);
    assert.equal(r.perlu, true); assert.deepEqual(r.pilihan, ['tunggakan', 'tunggakan-titipan', 'sumbangan', 'titipan']);
    const muka = rencana(tiga, 2026, 11, 450000, 'tunggakan-titipan');
    assert.equal(muka.titipan, 225000); assert.equal(muka.lebih, 'titipan'); assert.equal(muka.periode.length, 3);
});

test('jumlah uang selalu utuh: alokasi + sumbangan + titipan = nominal', () => {
    for (const h of [rumah({ 9: 75000, 10: 50000, 11: 85000 }, 85000), rumah({ 11: 75000 }), rumah({ 0: 75000, 5: 10000, 11: 75000 })]) {
        for (let n = 5000; n <= 400000; n += 5000) for (const c of [undefined, 'tunggakan', 'tunggakan-titipan', 'sumbangan', 'titipan']) {
            const r = rencana(h, 2026, 11, n, c);
            if (!r.perlu) assert.equal(Math.min(n, r.sisa) + r.sumbangan + r.titipan, n, `${n} ${c}`);
            assert.equal(r.kurang, r.perlu ? 0 : Math.max(0, r.sisa - n));
        }
    }
});

test('status, rentang bulan, dan angka', () => {
    const h = rumah({ 10: 25000, 11: 75000 });
    assert.deepEqual([0, 10, 11].map(m => status(h, m)), ['lunas', 'kurang', 'belum']);
    assert.equal(status({ ...h, bulan: Array(12).fill(null) }, 0), 'nanti');
    assert.equal(status({ ...h, tagihan_aktif: false, bulan: Array(12).fill(null) }, 0), 'kosong');
    assert.equal(rentang(['2026-12', '2026-10', '2026-11'], 2026), 'Okt–Des');
    assert.equal(rentang(['2026-12', '2026-10'], 2026), 'Okt, Des');
    assert.equal(rentang(['2026-11', '2026-12'], 2026), 'Nov, Des');
    assert.equal(rentang(['2026-12', '2027-01'], 2027), 'Des 2026, Jan');
    assert.equal(bulanDepan('2026-12'), '2027-01'); assert.equal(bulanDepan('2026-09'), '2026-10');
    assert.equal(angka('Rp75.000'), 75000); assert.equal(rp(-5000), '−Rp5.000');
});

test('lompat ke rumah: kode persis menang', () => {
    const { rumah: semua } = bukuContoh();
    for (const q of ['D3-1', 'd3 1', 'd3/1', '3-1', 'D3-01']) assert.equal(tepat(semua, q)?.kode, 'D3-1', q);
    assert.equal(tepat(semua, 'D3-12A')?.kode, 'D3-12A');
    assert.equal(tepat(semua, 'D3'), null);
    assert.ok(cari(semua, 'D3-1').some(h => h.kode === 'D3-1'));
    assert.equal(cari(semua, 'lesmana').every(h => /lesmana/i.test(h.kepala)), true);
    assert.equal(cari(semua, 'zzz').length, 0);
});

test('tempelan Excel: satu kolom, dua kolom, dan susunan blok / nomor', () => {
    const { rumah: semua } = bukuContoh();
    assert.equal(tempelan('75000'), null, 'satu angka = ketikan biasa');
    assert.deepEqual(tempelan('75.000\r\n\r\nRp85.000\r\n'), [{ kode: '', nominal: 75000 }, { kode: '', nominal: 0 }, { kode: '', nominal: 85000 }]);
    const dua = tempelan('D1-3\t75.000\nD9-9\t75.000');
    assert.equal(cariKode(semua, dua[0].kode)?.kode, 'D1-3'); assert.equal(cariKode(semua, dua[1].kode), null);
    const templat = tempelan('D1\t/\t3\t75,000');
    assert.equal(cariKode(semua, templat[0].kode)?.kode, 'D1-3'); assert.equal(templat[0].nominal, 75000);
    assert.deepEqual(tempelan('D1-3\t75.000\t25.000\nD1-4\t75'), [{ kode: 'D1-3', nominal: 100000, lebih: 'sumbangan' }, { kode: 'D1-4 75', nominal: 0, gagal: true }], 'yang terlewat tetap disebut');
});
