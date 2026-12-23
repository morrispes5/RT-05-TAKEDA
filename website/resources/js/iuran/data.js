// Tab Iuran ↔ API. Setiap perubahan uang membawa Idempotency-Key; kunci yang sama dipakai ulang bila koneksi putus.
import { request, session } from '../content-api.js';

const kirim = async (path, isi, kunci = crypto.randomUUID()) =>
    (await request('POST', '/admin/' + path, { versi_keuangan: 2, ...isi }, { headers: { 'Idempotency-Key': kunci } })).data;

export const server = {
    saya: () => session.me(),
    keluar: () => session.logout(),
    buku: async (tahun, ekspor) => (await request('GET', '/admin/dues-book?' + new URLSearchParams({ ...(tahun ? { tahun } : {}), ...(ekspor ? { ekspor: 1 } : {}) }))).data,
    catat: (isi, kunci) => kirim('dues-payments/batch', isi, kunci),
    batalkan: (id, alasan) => kirim('dues-payments/batch-reverse', { pembayaran_id: id, alasan }),
    tarif: (rumah, mulai_periode, nominal) => kirim(`houses/${rumah.id}/dues-rates`, { mulai_periode, nominal, alasan: 'Diubah di admin iuran' }),
    ditagih: (rumah, tagihan_aktif) => request('PATCH', '/admin/houses/' + rumah.id, { tagihan_aktif, versi: rumah.versi, alasan: tagihan_aktif ? 'Rumah ditempati lagi' : 'Rumah kosong' }),
    async titipan(rumah, periode, nominal, tanggal) {
        const { fingerprint } = await kirim('dues-payments/preview', { rumah_id: rumah.id, periode, nominal });
        return kirim('deposit-usages', { rumah_id: rumah.id, periode, nominal, tanggal, fingerprint });
    },
    saldoAwal: (nominal, tanggal) => kirim('cash-transactions', { jenis: 'saldo_awal', nominal, tanggal, kategori: 'Saldo awal', keterangan: 'Saldo awal kas RT 05' }),
    tutup: isi => kirim('year-closings', isi),
    buka: (id, alasan) => kirim(`year-closings/${id}/reopen`, { alasan }),
};
