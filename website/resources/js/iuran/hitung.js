// Hitungan tab Iuran tanpa DOM, supaya bisa diuji sendiri. Aturan uang tetap diputuskan server (ADR63, ADR64).
import { kunci } from './excel.js';

export const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
export const PENUH = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const BATAS = 1e9;

export const rb = n => Math.round(n).toLocaleString('id-ID');
export const rp = n => (n < 0 ? '−Rp' : 'Rp') + rb(Math.abs(n));
export const angka = teks => Math.min(BATAS, Number(String(teks).replace(/\D/g, '').slice(0, 10)) || 0);
export const periode = (tahun, m) => `${tahun}-${String(m + 1).padStart(2, '0')}`;
export const tanggal = t => { const [y, b, d] = t.split('-'); return `${+d} ${BLN[b - 1]} ${y}`; };
export const bulanDepan = p => { const [y, b] = p.split('-').map(Number); return b === 12 ? `${y + 1}-01` : periode(y, b); };
export const namaPeriode = p => { const [y, b] = p.split('-'); return `${PENUH[b - 1]} ${y}`; };

/** lunas | kurang | belum | nanti (belum ada tagihan) | kosong (tidak ditagih) */
export function status(rumah, m) {
    const b = rumah.bulan[m];
    if (!b) return rumah.tagihan_aktif ? 'nanti' : 'kosong';
    return b.sisa <= 0 ? 'lunas' : b.wajib > b.sisa ? 'kurang' : 'belum';
}
export const terbuka = (rumah, m) => (rumah.bulan[m]?.sisa ?? 0) > 0;
export const ditagih = (rumah, m) => rumah.bulan[m] !== null;

/** "Okt–Des", "Jan, Mar", dan tahun ditulis bila bukan tahun yang sedang dibuka. */
export function rentang(daftar, tahun) {
    const urut = [...daftar].sort(), nama = p => BLN[p.slice(5) - 1] + (p.startsWith(tahun + '-') ? '' : ` ${p.slice(0, 4)}`);
    const deret = [];
    for (const p of urut) {
        const akhir = deret.at(-1);
        if (akhir && bulanDepan(akhir.at(-1)) === p) akhir.push(p); else deret.push([p]);
    }
    return deret.map(d => d.length === 1 ? nama(d[0]) : `${nama(d[0])}${d.length === 2 ? ', ' : '–'}${nama(d.at(-1))}`).join(', ');
}

/**
 * Uang satu rumah untuk satu bulan → bulan yang dibayar dan nasib uang lebihnya.
 * Lebih yang pas menutup tunggakan langsung dibaca sebagai pembayaran bulan itu; selain itu pengurus memilih (perlu = true).
 */
export function rencana(rumah, tahun, m, nominal, lebih) {
    const ini = periode(tahun, m), sisa = rumah.bulan[m]?.sisa ?? 0, sisaUang = nominal - sisa;
    const lain = rumah.tunggakan.filter(t => t.periode !== ini);
    const dasar = { periode: [ini], sisa, lebih: null, kurang: Math.max(0, -sisaUang), sumbangan: 0, titipan: 0, perlu: false, pilihan: [] };
    if (sisaUang <= 0) return dasar;

    // Tunggakan paling lama ditutup lebih dulu.
    const tutup = []; let jumlah = 0;
    for (const t of lain) { if (jumlah >= sisaUang) break; tutup.push(t.periode); jumlah += t.sisa; }
    const pas = tutup.length > 0 && jumlah <= sisaUang;
    const pilihan = [...(tutup.length ? ['tunggakan'] : []), 'sumbangan', 'titipan'];
    const cara = pilihan.includes(lebih) ? lebih : pas ? 'tunggakan' : lain.length ? null : 'sumbangan';
    if (cara === 'tunggakan') {
        const semua = [...tutup, ini].sort(), akhir = sisaUang - jumlah;
        return { ...dasar, periode: semua, sisa: sisa + jumlah, kurang: Math.max(0, -akhir), sumbangan: Math.max(0, akhir), pilihan, cara, tutup };
    }
    return { ...dasar, lebih: cara, sumbangan: cara === 'sumbangan' ? sisaUang : 0, titipan: cara === 'titipan' ? sisaUang : 0, perlu: cara === null, uangLebih: sisaUang, pilihan, cara, tutup };
}

const rapat = s => String(s ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');

/** Kode yang diketik persis ("D3-12", "d3 12", "3-12") → satu rumah; selain itu null. */
export function tepat(rumah, teks) {
    const q = String(teks).trim();
    if (!q) return null;
    const satu = rumah.filter(h => rapat(h.kode) === rapat(q) || rapat(h.blok) + rapat(h.nomor) === rapat(q));
    if (satu.length === 1) return satu[0];
    const pisah = /^\s*([a-z]*\d+)\s*[-/ .]\s*0*(\d+[a-z]?)\s*$/i.exec(q);
    if (!pisah) return null;
    const cocok = rumah.filter(h => (rapat(h.blok) === rapat(pisah[1]) || rapat(h.blok).replace(/^\D+/, '') === rapat(pisah[1])) && rapat(h.nomor) === rapat(pisah[2]));
    return cocok.length === 1 ? cocok[0] : null;
}
export function cari(rumah, teks, nama = () => '') {
    const kata = String(teks).trim().toLowerCase(), q = rapat(kata);
    if (!kata) return rumah;
    const satu = tepat(rumah, kata);
    return rumah.filter(h => h === satu || (q && rapat(h.kode).includes(q)) || (nama(h) || '').toLowerCase().includes(kata));
}

/** Tempelan dari Excel: satu kolom uang, atau kolom rumah lalu uang. Baris kosong tetap dihitung agar urutannya tidak bergeser. */
export function tempelan(teks) {
    const baris = String(teks).replace(/\r/g, '').replace(/\n+$/, '').split('\n').map(b => b.split('\t').map(s => s.trim()));
    if (baris.length < 2 && baris[0].length < 2) return null;
    const uang = s => { const t = s.replace(/^rp\s*/i, '').replace(/,-$|,00$|\.00$/, ''); return /^\d{1,3}([.,]\d{3})+$|^\d+$/.test(t) ? angka(t) : null; };
    return baris.map(sel => {
        let k = sel.length - 1;
        while (k >= 0 && !(uang(sel[k]) >= 1000)) k--;
        const kode = sel.slice(0, k < 0 ? sel.length : k).filter(s => s && s !== '/').join(' ');
        return { kode, nominal: k < 0 ? 0 : uang(sel[k]) };
    });
}
export function cariKode(rumah, kode) {
    return tepat(rumah, kode) || rumah.find(h => kunci(h.blok, h.nomor) === kunci(...kode.split(/\s+/))) || null;
}
