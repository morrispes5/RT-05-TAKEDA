// Mode pratinjau tanpa server: buku karangan yang bisa dicoba. Tidak ada yang tersimpan; muat ulang mengembalikannya.
import { bukuContoh } from './buku-contoh.js';

const buku = { ...bukuContoh(), bisa_ditutup: true };
const cariRumah = id => buku.rumah.find(h => h.id === id);
let nomor = 9000;

function segarkan(h) {
    h.tunggakan = h.bulan.flatMap((b, m) => b && b.sisa > 0 ? [{ periode: `${buku.tahun}-${String(m + 1).padStart(2, '0')}`, sisa: b.sisa }] : []);
}
function kas(jumlah) { buku.kas.pemasukan += jumlah; buku.kas.saldo_akhir += jumlah; }

export const contoh = {
    saya: async () => ({ nama: 'Contoh', peran: 'pengurus' }),
    keluar: async () => {},
    buku: async () => structuredClone(buku),
    async catat({ pembayaran, tanggal_bayar, metode }) {
        return { pembayaran: pembayaran.map(p => {
            const h = cariRumah(p.rumah_id), id = crypto.randomUUID(), bukti = `IUR-${buku.tahun}-${String(++nomor).padStart(6, '0')}`;
            let sisa = p.nominal; const alokasi = [];
            for (const per of [...p.periode].sort()) {
                const b = h.bulan[per.slice(5) - 1], x = Math.min(sisa, b.sisa);
                b.sisa -= x; b.terbayar += x; b.metode = metode; b.pembayaran.push(id); alokasi.push([b, x]); sisa -= x;
            }
            const titip = p.lebih === 'titipan' ? sisa : 0, derma = sisa - titip;
            alokasi.at(-1)[0].sumbangan += derma; h.titipan += titip;
            buku.pembayaran.push({ id, rumah_id: h.id, nomor_bukti: bukti, tanggal_bayar, total_bayar: p.nominal, metode, nominal_sumbangan: derma, nominal_titipan: titip, periode: p.periode, alokasi });
            kas(p.nominal); segarkan(h);
            return { id, rumah_id: h.id, nomor_bukti: bukti };
        }) };
    },
    async batalkan(ids) {
        for (const id of ids) {
            const p = buku.pembayaran.find(x => x.id === id), h = cariRumah(p.rumah_id);
            const alokasi = p.alokasi ?? h.bulan.filter(b => b?.pembayaran.includes(id)).map(b => [b, b.terbayar]);
            for (const [b, x] of alokasi) { b.sisa += x; b.terbayar -= x; b.pembayaran = b.pembayaran.filter(y => y !== id); if (!b.pembayaran.length) b.metode = null; }
            alokasi.at(-1)[0].sumbangan -= p.nominal_sumbangan; h.titipan -= p.nominal_titipan;
            buku.pembayaran.splice(buku.pembayaran.indexOf(p), 1); kas(-p.total_bayar); segarkan(h);
        }
        return { dibatalkan: ids.length };
    },
    async tarif(rumah, mulai_periode, nominal) { cariRumah(rumah.id).berikutnya = { nominal, mulai_periode }; },
    async ditagih(rumah, aktif) { cariRumah(rumah.id).tagihan_aktif = aktif; },
    async titipan(rumah, periode, nominal) {
        const h = cariRumah(rumah.id); let sisa = nominal; h.titipan -= nominal;
        for (const p of periode) { const b = h.bulan[p.slice(5) - 1], x = Math.min(sisa, b.sisa); b.sisa -= x; b.terbayar += x; sisa -= x; }
        segarkan(h);
    },
    async saldoAwal(nominal) { buku.kas.ada_modal_awal = true; buku.kas.modal_awal = nominal; buku.kas.saldo_akhir += nominal; },
    async tutup({ tahun, saldo_buku, uang_tunai, uang_rekening, catatan }) {
        buku.tutup_buku = { id: crypto.randomUUID(), tahun, saldo_buku, uang_tunai, uang_rekening, selisih: uang_tunai + uang_rekening - saldo_buku, catatan: catatan ?? null, ditutup_at: buku.hari_ini, ditutup_oleh: 'Contoh' };
        buku.bisa_ditutup = false;
    },
    async buka() { buku.tutup_buku = null; buku.bisa_ditutup = true; },
};
