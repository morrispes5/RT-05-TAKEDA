// Buku iuran contoh dengan bentuk respons GET /api/v1/admin/dues-book. Semua nama dan angka karangan.
const dua = n => String(n).padStart(2, '0');
const NAMA = ['Bagas Lesmana', 'Ratna Santika', 'Galih Wibisana', 'Laras Pradana', 'Yusuf Handoko', 'Sekar Permadi', 'Hendra Anggara', 'Wulan Sasmita'];
const AVATAR = ['ayah', 'ibu_hijab', 'kakek', 'ibu', 'ayah_peci', 'nenek_hijab'];

export function bukuContoh({ tahun = 2026, berjalan = '2026-12', hariIni = '2026-12-23' } = {}) {
    let benih = 20261223;
    const acak = () => (benih = (benih * 1664525 + 1013904223) >>> 0) / 4294967296;
    const rumah = [], pembayaran = [];
    [['D1', 30, 8], ['D2', 32, 9], ['D3', 26, 10], ['D4', 29, 11], ['D5', 32, 12], ['D6', 14, 13], ['D7', 24, 14]].forEach(([blok, jumlah, jalan]) => {
        for (let no = 1; no <= jumlah; no++) {
            const i = rumah.length, id = `00000000-0000-4000-8000-${String(i + 1).padStart(12, '0')}`;
            const kosong = acak() < .03, khusus = !kosong && acak() < .07, terdaftar = acak() < .07, macet = acak() < .05;
            const wajib = khusus ? 85000 : 75000, nomor = no === 12 ? '12A' : String(no);
            const h = { id, kode: blok + '-' + nomor, blok, nomor, jalan: 'Mawar ' + jalan, versi: 1, kepala: terdaftar ? NAMA[i % NAMA.length] : null,
                avatar: terdaftar ? AVATAR[i % AVATAR.length] : null, tagihan_aktif: !kosong, arsip: false, wajib, khusus, berikutnya: null, titipan: 0, bulan: [], tunggakan: [] };
            for (let m = 1; m <= 12; m++) {
                const periode = `${tahun}-${dua(m)}`;
                if (kosong || periode > berjalan) { h.bulan.push(null); continue; }
                const lama = tahun === 2026 && m < 10, z = acak(), bayar = lama ? !macet && z > .03 : z < (m === 10 ? .11 : .05);
                const terbayar = !bayar ? 0 : z > .985 ? 50000 : wajib, sumbangan = bayar && !lama && z < .02 ? 25000 : 0;
                const keringanan = lama ? wajib - terbayar : 0, sisa = wajib - terbayar - keringanan;
                const metode = bayar ? (acak() < .6 ? 'tunai' : 'transfer') : null, bukti = [];
                if (bayar && !lama) {
                    const p = { id: `10000000-0000-4000-8000-${String(pembayaran.length + 1).padStart(12, '0')}`, rumah_id: id, nomor_bukti: `IUR-${tahun}-${String(pembayaran.length + 1).padStart(6, '0')}`,
                        tanggal_bayar: `${periode}-${dua(2 + Math.floor(acak() * 18))}`, total_bayar: terbayar + sumbangan, metode, nominal_sumbangan: sumbangan, nominal_titipan: 0, periode: [periode] };
                    pembayaran.push(p); bukti.push(p.id);
                }
                h.bulan.push({ wajib, terbayar, sumbangan, keringanan, sisa, buku_lama: lama && bayar, metode, pembayaran: bukti });
                if (sisa > 0) h.tunggakan.push({ periode, sisa });
            }
            rumah.push(h);
        }
    });
    const pemasukan = pembayaran.reduce((a, p) => a + p.total_bayar, 0);
    return { tahun, bulan_berjalan: berjalan, hari_ini: hariIni, tahun_awal: 2026, tarif_umum: 75000, tarif_umum_berikutnya: null, rumah, pembayaran,
        kas: { ada_modal_awal: true, saldo_awal: 0, modal_awal: 12400000, pemasukan, pengeluaran: 1850000, koreksi: 0, saldo_akhir: 12400000 + pemasukan - 1850000 },
        tutup_buku: null, bisa_ditutup: false };
}
