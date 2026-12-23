// ADR64: tab Iuran di area pengurus. Bendahara mencatat uang per bulan dan blok, mengisi Excel, lalu tutup buku.
import { bacaBerkas, buatBerkas, gambar as gambarLembar, isiBerkas, kunci } from './excel.js';
import { el, ganti, gambarRumah, ikon, rapikanUang } from './dom.js';
import { BLN, PENUH, angka, bulanDepan, cari, cariKode, ditagih, namaPeriode, periode, rb, rencana, rentang, rp, status, tanggal, tempelan, tepat, terbuka } from './hitung.js';

const akar = document.querySelector('[data-iuran]');
const demo = akar.dataset.mode === 'demo';
const isi = akar.querySelector('[data-isi]');
const layarKecil = matchMedia('(max-width: 768px)'), kursor = matchMedia('(pointer: fine) and (min-width: 1025px)');
const NAMA_CARA = { tunai: 'Tunai', transfer: 'Transfer' };
const KATA = { lunas: 'lunas', kurang: 'kurang bayar', belum: 'belum bayar', nanti: 'belum ditagih', kosong: 'tidak ditagih' };
const TETAP = 85000;

let api, buku, per = new Map(), bukti = new Map();
let draf = new Map(); // "2026-12" → Map(rumah_id → {n, lebih, cara, s})
let akhirSimpan = null, kirimUlang = null, sibuk = false, jam = 0;
const S = { hal: 'catat', m: 0, blok: null, cari: '', cara: 'tunai', tgl: '', tunai: 0, bank: 0, catatan: '', berkas: null, nama: new Map() };

// ---------- Data ----------
const nama = h => h.kepala ?? S.nama.get(kunci(h.blok, h.nomor)) ?? '';
const aktif = () => buku.rumah.filter(h => !h.arsip || h.bulan.some(Boolean));
const blokBlok = () => [...new Set(aktif().map(h => h.blok ?? ''))];
const kini = () => periode(buku.tahun, S.m);
const pilih = (p = kini()) => { if (!draf.has(p)) draf.set(p, new Map()); return draf.get(p); };
const terlihat = () => S.cari.trim() ? cari(aktif(), S.cari, nama) : aktif().filter(h => (h.blok ?? '') === S.blok);
const hitungLunas = (daftar, m) => { const a = daftar.filter(h => ditagih(h, m)); return [a.filter(h => !terbuka(h, m)).length, a.length]; };
const rencanaku = h => { const d = pilih().get(h.id); return d && rencana(h, buku.tahun, S.m, d.n, d.lebih); };
const bulanTerakhir = () => buku.bulan_berjalan.startsWith(buku.tahun + '-') ? +buku.bulan_berjalan.slice(5) - 1 : 11;

const LACI_DRAF = 'rt05-iuran-draf';
function simpanDraf() {
    if (demo) return;
    try { sessionStorage.setItem(LACI_DRAF, JSON.stringify({ cara: S.cara, tgl: S.tgl, draf: [...draf].filter(([, d]) => d.size).map(([p, d]) => [p, [...d]]) })); } catch { /* penyimpanan penuh atau dimatikan */ }
}
function pulihkanDraf() {
    if (demo) return;
    try {
        const x = JSON.parse(sessionStorage.getItem(LACI_DRAF)); if (!x?.draf?.length) return;
        draf = new Map(x.draf.map(([p, d]) => [p, new Map(d)])); if (x.cara in NAMA_CARA) S.cara = x.cara; S.tgl = x.tgl || '';
    } catch { draf = new Map(); }
}
/** Keadaan tagihan rumah saat draf ditulis. Bila berubah, uangnya mungkin sudah tercatat (koneksi putus, HP pengurus lain). */
const tanda = h => h.tunggakan.map(t => t.periode + ':' + t.sisa).join();
const taruh = (h, x, p = kini()) => pilih(p).set(h.id, { ...x, s: tanda(h) });
/** Draf yang tagihannya berubah dibuang supaya uang tidak tercatat dua kali. `milik`: rumah yang barusan kita ubah sendiri. */
function rapikanDraf(milik = []) {
    const hilang = new Set();
    for (const [p, d] of draf) if (p.startsWith(buku.tahun + '-')) for (const [id, x] of d) {
        const h = per.get(id);
        if (h && terbuka(h, p.slice(5) - 1) && (milik.includes(id) || x.s === tanda(h))) x.s = tanda(h);
        else { d.delete(id); hilang.add(h?.kode ?? '?'); }
    }
    simpanDraf();
    return [...hilang];
}
const berubah = kode => kode.length ? `${kode.slice(0, 4).join(', ')}${kode.length > 4 ? ` dan ${kode.length - 4} lagi` : ''} berubah, cek lagi` : '';
async function muat({ tahun = buku?.tahun, ekspor = false, milik } = {}) {
    buku = await api.buku(tahun, ekspor);
    per = new Map(buku.rumah.map(h => [h.id, h])); bukti = new Map(buku.pembayaran.map(p => [p.id, p]));
    if (!blokBlok().includes(S.blok)) S.blok = blokBlok()[0];
    return rapikanDraf(milik);
}

// ---------- Kabar dan dialog ----------
const kabarE = akar.querySelector('[data-kabar]'), gagalE = akar.querySelector('[data-gagal]');
function kabar(teks, aksi) {
    clearTimeout(jam); ganti(kabarE); ganti(gagalE); kabarE.parentElement.hidden = !teks;
    if (!teks) return;
    kabarE.append(el('span', {}, teks), aksi ? el('button.teks', { type: 'button', onclick: aksi[1] }, aksi[0]) : '');
    if (!aksi) jam = setTimeout(kabar, 6000);
}
function gagal(teks) {
    clearTimeout(jam); ganti(kabarE); kabarE.parentElement.hidden = false;
    ganti(gagalE, el('span', {}, teks), el('button.teks', { type: 'button', onclick: () => kabar() }, 'Oke'));
}
/** Menjalankan perubahan; galat sesi kembali ke login, galat lain tampil sebagai satu kalimat. */
async function jalankan(kerja) {
    if (sibuk) return false;
    sibuk = true; akar.setAttribute('aria-busy', 'true');
    try { await kerja(); return true; } catch (e) {
        if (e.status === 401) { location.href = '/pengurus/masuk?kembali=' + encodeURIComponent('/pengurus/iuran' + location.hash); return false; }
        let hilang = [];
        if (e.status) { try { hilang = await muat(); gambar(); } catch { /* pesan asal lebih penting */ } }
        gagal(berubah(hilang) || e.message || 'Belum berhasil. Coba lagi.');
        return false;
    } finally { sibuk = false; akar.removeAttribute('aria-busy'); saku(); }
}
function dialog(kelas, judul, ...anak) {
    const d = el('dialog', { kelas, 'aria-labelledby': kelas + '-judul', onclick: e => { if (e.target === d) d.close(); }, onclose: () => d.remove() }, el('div.dalam', {}, judul, anak));
    akar.append(d); d.showModal(); return d;
}
function tanya(judul, teks, ya, { alasan } = {}) {
    return new Promise(selesai => {
        const kotak = alasan && el('input.isian', { value: alasan, maxlength: 300, 'aria-label': 'Alasan', autocomplete: 'off' });
        let jawab = null;
        const kirim = el('form', { onsubmit: e => { e.preventDefault(); if (kotak && kotak.value.trim().length < 5) return kotak.focus(); jawab = kotak ? kotak.value.trim() : true; d.close(); } },
            teks && el('p', {}, teks), kotak, el('div.aksi', {}, el('button.teks', { type: 'button', onclick: () => d.close() }, 'Batal'), el('button.tombol', { type: 'submit' }, ya)));
        const d = dialog('tanya', el('h2', { id: 'tanya-judul' }, judul), kirim);
        d.addEventListener('close', () => selesai(jawab));
    });
}

// ---------- Catat ----------
function kataHasil(h) {
    const d = pilih().get(h.id), b = h.bulan[S.m];
    if (d) {
        const r = rencanaku(h);
        if (!r.pilihan.length) return [el(r.kurang ? 'span.h-kurang' : 'span.h-lunas', {}, r.kurang ? 'Kurang ' + rb(r.kurang) : 'Lunas')];
        // Uang lebih: satu pilihan kecil, isinya sekaligus menjadi hasil.
        const teks = cara => { const x = rencana(h, buku.tahun, S.m, d.n, cara), a = [x.periode.length > 1 && rentang(x.periode, buku.tahun), x.kurang && 'kurang ' + rb(x.kurang), x.sumbangan && 'sumbangan ' + rb(x.sumbangan), x.titipan && 'titipan ' + rb(x.titipan)].filter(Boolean).join(', '); return a[0].toUpperCase() + a.slice(1); };
        return [el('select.lebih', { kelas: r.perlu ? 'perlu' : '', 'data-f': 'l' + h.id, 'aria-label': `Uang lebih ${h.kode}`, onchange: e => { d.lebih = e.target.value; simpanDraf(); barisUbah(h); } },
            r.perlu && el('option', { value: '', disabled: true, selected: true }, `Lebih ${rb(r.uangLebih)}?`),
            r.pilihan.map(p => el('option', { value: p, selected: p === r.cara }, teks(p))))];
    }
    const s = status(h, S.m);
    if (s === 'kurang') return [el('span.h-kurang', {}, 'Kurang ' + rb(b.sisa))];
    if (s === 'lunas') return [el('span.h-redup', {}, b.sumbangan > 0 ? 'Sumbangan ' + rb(b.sumbangan) : 'Lunas')];
    return s === 'belum' ? [] : [el('span.h-redup', {}, s === 'nanti' ? 'Belum ditagih' : 'Kosong')];
}
function baris(h) {
    const buka = terbuka(h, S.m), d = pilih().get(h.id), b = h.bulan[S.m], n = nama(h), wajib = b?.wajib ?? h.wajib;
    return el('tr', { kelas: d ? 'pilih' : '', 'data-id': h.id, onclick: e => { if (!e.target.closest('button,input,select')) buka ? centang(h, !pilih().has(h.id)) : bukaLaci(h); } },
        el('td.c', {}, buka ? el('input', { type: 'checkbox', checked: !!d, 'data-f': 'c' + h.id, 'aria-label': `${h.kode} bayar`, onchange: e => centang(h, e.target.checked) }) : b ? ikon('centang', 24) : ''),
        el('td.r', {}, el('b', {}, h.kode), n && el('span', {}, n)),
        el('td.u', {}, buka ? el('input.uang', { type: 'text', inputmode: 'numeric', autocomplete: 'off', enterkeyhint: 'next', value: d?.n ? rb(d.n) : '', 'data-f': 'u' + h.id, 'aria-label': `Uang ${h.kode}` })
            : b && b.terbayar + b.sumbangan > 0 ? el('span', {}, rb(b.terbayar + b.sumbangan)) : ''),
        el('td.h', {}, kataHasil(h)),
        el('td.w', {}, ditagih(h, S.m) || h.tagihan_aktif ? [el('span', { kelas: wajib === buku.tarif_umum ? '' : 'beda' }, rb(wajib)), h.berikutnya && el('small', {}, `${BLN[h.berikutnya.mulai_periode.slice(5) - 1]} ${rb(h.berikutnya.nominal ?? buku.tarif_umum)}`)] : ''),
        el('td.p', {}, el('button.bulat', { type: 'button', 'data-f': 'p' + h.id, 'aria-label': `Buka ${h.kode}`, onclick: () => bukaLaci(h) }, ikon('kanan'))));
}
function gambarJalan() {
    const tempat = isi.querySelector('.jalan'); if (!tempat) return;
    ganti(tempat, aktif().filter(h => (h.blok ?? '') === S.blok).map(h => {
        const s = pilih().has(h.id) ? 'pilih' : status(h, S.m);
        return el('button', { type: 'button', kelas: s, 'data-f': 'r' + h.id, title: h.kode, 'aria-label': `${h.kode}, ${s === 'pilih' ? 'dipilih' : KATA[s]}`,
            onclick: () => terbuka(h, S.m) ? centang(h, !pilih().has(h.id)) : bukaLaci(h) }, gambarRumah(h.nomor, [...h.id].reduce((a, c) => a + c.charCodeAt(0), 0)));
    }));
}
function gambarBulan() {
    const tempat = isi.querySelector('.bulan'); if (!tempat) return;
    const akhir = bulanTerakhir();
    ganti(tempat, BLN.map((b, m) => {
        const [x, y] = hitungLunas(aktif(), m), ada = pilih(periode(buku.tahun, m)).size;
        return el('button', { type: 'button', disabled: m > akhir, kelas: ada && m !== S.m ? 'ada' : '', 'data-f': 'b' + m, 'aria-pressed': String(m === S.m), 'aria-label': `${PENUH[m]}, ${x} dari ${y} lunas`,
            gaya: { '--n': (y ? Math.floor(x / y * 100) : 0) + '%' }, onclick: () => { S.m = m; kabar(); gambar(); } }, b);
    }));
}
function gambarBlok() {
    const tempat = isi.querySelector('.blok'); if (!tempat) return;
    ganti(tempat, blokBlok().map(b => {
        const [x, y] = hitungLunas(aktif().filter(h => (h.blok ?? '') === b), S.m);
        return el('button', { type: 'button', 'data-f': 'k' + b, 'aria-pressed': String(b === S.blok && !S.cari.trim()), 'aria-label': `Blok ${b || 'lain'}, ${x} dari ${y} lunas`, onclick: () => bukaBlok(b) }, el('b', {}, b || 'Lain'), el('small', {}, `${x}/${y}`));
    }));
}
function gambarBaris() {
    const badan = isi.querySelector('tbody'); if (!badan) return;
    const a = terlihat();
    ganti(badan, a.map(baris));
    isi.querySelector('.nihil').hidden = a.length > 0;
    isi.querySelector('.jalan').hidden = !!S.cari.trim();
    semua();
}
function semua() {
    const c = isi.querySelector('[data-semua]'); if (!c) return;
    const a = terlihat().filter(h => terbuka(h, S.m)), n = a.filter(h => pilih().has(h.id)).length;
    c.closest('label').style.visibility = a.length ? '' : 'hidden'; c.checked = n > 0 && n === a.length; c.indeterminate = n > 0 && n < a.length;
}
function halCatat() {
    const [x, y] = hitungLunas(aktif(), S.m), diterima = buku.rumah.reduce((t, h) => t + (h.bulan[S.m] ? h.bulan[S.m].terbayar + h.bulan[S.m].sumbangan : 0), 0);
    const kotak = el('input', { type: 'search', placeholder: 'Cari rumah', 'aria-label': 'Cari nomor atau nama', autocomplete: 'off', value: S.cari, 'data-f': 'cari', 'aria-keyshortcuts': '/',
        oninput: e => { S.cari = e.target.value; gambarBaris(); gambarBlok(); }, onkeydown: e => {
            if (e.key === 'Escape' && S.cari) { e.preventDefault(); S.cari = kotak.value = ''; gambarBaris(); gambarBlok(); }
            if (e.key !== 'Enter') return;
            e.preventDefault(); const h = tepat(aktif(), S.cari) ?? (terlihat().length === 1 ? terlihat()[0] : null);
            if (h) keRumah(h); else isi.querySelector('.uang')?.focus();
        } });
    ganti(isi,
        el('div.pita', {}, el('div.muat', {}, el('div.kepala', {},
            el('div', {}, el('h1', {}, PENUH[S.m]), el('p', {}, el('span', {}, el('b', {}, x), ` dari ${y} lunas`), el('b', {}, rp(diterima)))),
            el('div.bulan', { role: 'group', 'aria-label': 'Bulan' })))),
        el('div.pita.lengket', {}, el('div.muat', {}, el('div.blok', { role: 'group', 'aria-label': 'Blok' }), el('label.cari', {}, ikon('cari'), kotak, el('kbd', { 'aria-hidden': 'true' }, '/')))),
        el('div.pita.bawah', {}, el('div.muat', {}, el('div.jalan', { role: 'group', 'aria-label': 'Rumah' }))),
        el('div.muat.daftar', {},
            el('table', { onkeydown: tombolBaris, oninput: ketikUang, onpaste: tempelUang },
                el('thead', {}, el('tr', {}, el('th.c', {}, el('label', {}, el('input', { type: 'checkbox', 'data-semua': true, 'aria-label': 'Pilih semua yang belum bayar', onchange: e => pilihSemua(e.target.checked) }))),
                    el('th.r', { scope: 'col' }, 'Rumah'), el('th.u', { scope: 'col' }, 'Bayar'), el('th.h', { scope: 'col' }, el('span.sr-only', {}, 'Hasil')), el('th.w', { scope: 'col' }, 'Iuran wajib'), el('th.p', { scope: 'col' }, el('span.sr-only', {}, 'Rincian')))),
                el('tbody')),
            el('p.nihil', { hidden: true }, 'Tidak ketemu.')));
    gambarBulan(); gambarBlok(); gambarJalan(); gambarBaris(); saku();
    const b = isi.querySelector('.bulan [aria-pressed=true]'); if (b) b.parentElement.scrollLeft = b.offsetLeft - b.parentElement.clientWidth / 2;
}
function bukaBlok(b) { S.blok = b; S.cari = ''; const c = isi.querySelector('.cari input'); if (c) c.value = ''; gambarBlok(); gambarJalan(); gambarBaris(); }
/** Perubahan satu baris tidak menggambar ulang tabel, supaya kursor tidak lompat. */
function barisUbah(h) {
    const tr = isi.querySelector(`tr[data-id="${h.id}"]`), d = pilih().get(h.id);
    if (tr) {
        tr.className = d ? 'pilih' : '';
        const c = tr.querySelector('[type=checkbox]'), u = tr.querySelector('.uang');
        if (c) c.checked = !!d;
        if (u && angka(u.value) !== (d?.n ?? 0)) u.value = d?.n ? rb(d.n) : '';
        ganti(tr.querySelector('.h'), kataHasil(h));
    }
    const r = isi.querySelector(`.jalan [data-f="r${h.id}"]`);
    if (r) { const s = d ? 'pilih' : status(h, S.m); r.className = s; r.setAttribute('aria-label', `${h.kode}, ${d ? 'dipilih' : KATA[s]}`); }
    semua(); saku();
}
function atur(h, n, lain = {}) {
    // Pilihan uang lebih berlaku untuk nominal yang dilihat saat memilih; nominal baru dihitung ulang.
    if (!n) pilih().delete(h.id); else taruh(h, { cara: pilih().get(h.id)?.cara, ...lain, n });
    simpanDraf(); barisUbah(h);
}
function centang(h, ya) { atur(h, ya ? h.bulan[S.m].sisa : 0); }
function pilihSemua(ya) {
    for (const h of terlihat().filter(x => terbuka(x, S.m))) ya ? pilih().has(h.id) || taruh(h, { n: h.bulan[S.m].sisa }) : pilih().delete(h.id);
    simpanDraf(); gambarJalan(); gambarBaris(); saku();
}
const rumahBaris = e => per.get(e.target.closest('tr')?.dataset.id);
function ketikUang(e) {
    if (!e.target.classList.contains('uang')) return;
    rapikanUang(e.target, v => angka(v) ? rb(angka(v)) : '');
    if (angka(e.target.value) !== (pilih().get(rumahBaris(e).id)?.n ?? 0)) atur(rumahBaris(e), angka(e.target.value));
}
function fokusRumah(h) {
    const u = isi.querySelector(`[data-f="u${h.id}"]`) ?? isi.querySelector(`[data-f="p${h.id}"]`);
    u?.focus({ preventScroll: true }); u?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); u?.select?.();
}
function keRumah(h) { if (h.blok !== S.blok || S.cari) bukaBlok(h.blok ?? ''); fokusRumah(h); }
function pindah(h, arah) {
    const a = terlihat().filter(x => terbuka(x, S.m)), t = a[a.indexOf(h) + arah];
    if (t) return fokusRumah(t);
    if (S.cari.trim()) return isi.querySelector('.cari input').select();
    const b = blokBlok();
    for (let i = b.indexOf(S.blok) + arah; b[i] !== undefined; i += arah) {
        const c = aktif().filter(x => (x.blok ?? '') === b[i] && terbuka(x, S.m));
        if (c.length) { bukaBlok(b[i]); return fokusRumah(c.at(arah > 0 ? 0 : -1)); }
    }
}
function tombolBaris(e) {
    if (!e.target.classList.contains('uang') || e.isComposing) return;
    const h = rumahBaris(e), aksi = {
        Enter: () => { if (!pilih().has(h.id)) centang(h, true); pindah(h, 1); }, ArrowDown: () => pindah(h, 1), ArrowUp: () => pindah(h, -1),
        ' ': () => { centang(h, !pilih().has(h.id)); }, t: () => pakaiCara(S.cara === 'tunai' ? 'transfer' : 'tunai'),
    }[e.key.length === 1 ? e.key.toLowerCase() : e.key];
    if (!aksi || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault(); aksi();
}
function tempelUang(e) {
    if (!e.target.classList.contains('uang')) return;
    const a = tempelan(e.clipboardData.getData('text')); if (!a) return;
    e.preventDefault();
    const buka = terlihat(), mulai = buka.indexOf(rumahBaris(e)), luput = []; let cocok = 0;
    a.forEach(({ kode, nominal, lebih, gagal: aneh }, i) => {
        if (!nominal && !aneh) return;
        const h = kode ? cariKode(aktif(), kode) : buka[mulai + i];
        if (nominal && h && terbuka(h, S.m)) { taruh(h, { n: nominal, lebih }); cocok++; } else luput.push(h?.kode ?? (kode || 'baris ' + (i + 1)));
    });
    simpanDraf(); gambar(); kabar(`${cocok} terisi` + (luput.length ? `, terlewat ${luput.slice(0, 5).join(', ')}${luput.length > 5 ? ` dan ${luput.length - 5} lagi` : ''}` : ''));
}

// ---------- Bilah simpan ----------
const sakuE = akar.querySelector('[data-saku]');
function pakaiCara(k) { S.cara = k; for (const x of pilih().values()) delete x.cara; simpanDraf(); saku(); }
function saku() {
    const d = buku && S.hal === 'catat' ? [...pilih()].map(([id, x]) => [per.get(id), x]) : [];
    sakuE.hidden = !d.length;
    akar.classList.toggle('ada-saku', !!d.length);
    if (!d.length) return ganti(sakuE);
    if (akhirSimpan) { akhirSimpan = null; kabar(); }
    const kunciTahun = buku.tutup_buku ? `${buku.tahun + 1}-01-01` : undefined, total = d.reduce((a, [, x]) => a + x.n, 0);
    const banyak = k => d.filter(([, x]) => (x.cara ?? S.cara) === k).length;
    ganti(sakuE,
        el('button.jumlah', { type: 'button', 'data-f': 's-daftar', 'aria-haspopup': 'dialog', onclick: bukaDaftar }, el('span', {}, d.length + ' rumah'), el('b', { kelas: total > 99999999 ? 'panjang' : '' }, rp(total))),
        el('div.dua', { role: 'group', 'aria-label': 'Cara bayar' }, Object.entries(NAMA_CARA).map(([k, t]) => el('button', { type: 'button', 'data-f': 's-' + k, 'aria-pressed': String(banyak(k) === d.length), onclick: () => pakaiCara(k) }, banyak(k) % d.length ? `${t} ${banyak(k)}` : t))),
        el('input', { type: 'date', value: S.tgl, max: buku.hari_ini, min: kunciTahun, 'data-f': 's-tgl', 'aria-label': 'Tanggal bayar', onchange: e => { S.tgl = e.target.value; simpanDraf(); } }),
        el('button.tombol.putih', { type: 'button', 'data-f': 's-simpan', disabled: sibuk, 'aria-keyshortcuts': 'Control+Enter', onclick: simpan }, sibuk ? 'Menyimpan' : 'Simpan'));
}
function bukaDaftar() {
    const isiDaftar = () => [...pilih()].map(([id, x]) => {
        const h = per.get(id);
        return el('li', {}, el('button', { type: 'button', onclick: () => { d.close(); keRumah(h); } }, el('b', {}, h.kode), el('span', {}, rb(x.n))),
            el('button.bulat', { type: 'button', 'aria-label': `Hapus ${h.kode}`, onclick: () => { atur(h, 0); if (pilih().size) ganti(ul, isiDaftar()); else d.close(); } }, ikon('tutup', 16)));
    });
    const ul = el('ul', {}, isiDaftar());
    const d = dialog('laci', kepalaLaci('laci-judul', PENUH[S.m], () => d.close()), ul,
        el('button.teks', { type: 'button', onclick: () => { pilih().clear(); simpanDraf(); d.close(); gambar(); } }, 'Kosongkan'));
}
async function simpan() {
    const tahun = buku.tahun, p = kini(), d = [...pilih()].map(([id, x]) => ({ h: per.get(id), x }));
    if (!d.length || sibuk) return;
    const masalah = d.find(({ h }) => rencanaku(h).perlu);
    if (masalah) { keRumah(masalah.h); isi.querySelector(`[data-f="l${masalah.h.id}"]`)?.focus(); return; }
    if (!S.tgl || S.tgl > buku.hari_ini) return sakuE.querySelector('[type=date]').focus();
    const grup = Object.keys(NAMA_CARA).map(cara => [cara, d.filter(({ x }) => (x.cara ?? S.cara) === cara)]).filter(([, a]) => a.length);
    const id = [], rumah = d.map(({ h }) => h.id); let hilang = [];
    const beres = await jalankan(async () => {
        saku();
        for (const [metode, a] of grup) {
            const badan = { tanggal_bayar: S.tgl, metode, pembayaran: a.map(({ h, x }) => { const r = rencana(h, tahun, S.m, x.n, x.lebih); return { rumah_id: h.id, periode: r.periode, nominal: x.n, sisa: r.sisa, lebih: r.lebih }; }) };
            // Koneksi putus setelah terkirim: kunci yang sama membuat server memutar ulang jawaban, bukan mencatat dua kali.
            const sidik = JSON.stringify(badan);
            if (kirimUlang?.sidik !== sidik) kirimUlang = { sidik, kunci: crypto.randomUUID() };
            id.push(...(await api.catat(badan, kirimUlang.kunci)).pembayaran.map(q => q.id));
            kirimUlang = null; a.forEach(({ h }) => draf.get(p).delete(h.id)); simpanDraf();
        }
        hilang = await muat({ milik: rumah });
    });
    // Draf dari berkas bisa tersebar di beberapa bulan: lanjut ke bulan berikutnya, jangan sampai terlupa.
    const lanjut = beres && !pilih().size && [...draf].filter(([q, x]) => x.size && q.startsWith(tahun + '-')).sort()[0];
    if (lanjut) { S.m = lanjut[0].slice(5) - 1; S.blok = per.get([...lanjut[1].keys()][0]).blok ?? ''; S.cari = ''; }
    gambar();
    if (!beres) return;
    akhirSimpan = { id, rumah };
    kabar([`${d.length} rumah tersimpan`, lanjut && `Lanjut ${PENUH[S.m]}`, berubah(hilang)].filter(Boolean).join('. '), ['Urungkan', urungkan]);
    if (kursor.matches) { const a = terlihat(), i = a.findIndex(h => h.id === rumah.at(-1)); const h = a.slice(i + 1).find(x => terbuka(x, S.m)) ?? a.find(x => terbuka(x, S.m)); if (h) isi.querySelector(`[data-f="u${h.id}"]`)?.focus({ preventScroll: true }); }
}
async function urungkan() {
    const x = akhirSimpan; if (!x) return;
    if (await jalankan(async () => { await api.batalkan(x.id, 'Diurungkan setelah simpan'); akhirSimpan = null; await muat({ milik: x.rumah }); })) { gambar(); kabar('Dibatalkan'); }
}

// ---------- Laci satu rumah ----------
const kepalaLaci = (id, judul, tutup, sub, gambarE) => el('header', {}, gambarE, el('div', {}, el('h2', { id }, judul), sub && el('p', {}, sub)), el('button.bulat', { type: 'button', 'aria-label': 'Tutup', onclick: tutup }, ikon('tutup')));
function bukaLaci(h0) {
    let m = S.m, h = h0, v = null;
    const depan = bulanDepan(buku.bulan_berjalan), isiE = el('div');
    const d = dialog('laci', isiE);
    const ulang = async (kerja, teks) => {
        d.close();
        if (await jalankan(async () => { await kerja(); await muat({ milik: [h.id] }); })) { gambar(); kabar(teks); }
        isi.querySelector(`[data-f="p${h.id}"]`)?.focus({ preventScroll: true });
    };
    const lukis = () => {
        const umum = buku.tarif_umum_berikutnya?.nominal ?? buku.tarif_umum, nanti = h.berikutnya ? h.berikutnya.nominal ?? umum : h.khusus ? h.wajib : umum;
        const kiniV = h.tagihan_aktif ? nanti : 0; v ??= { n: kiniV, lain: ![umum, TETAP, 0].includes(kiniV) };
        const pilihan = [[umum, rb(umum)], ...(umum === TETAP ? [] : [[TETAP, rb(TETAP)]]), ['lain', 'Nominal lain'], [0, 'Rumah kosong']];
        const kotak = el('input.uang', { type: 'text', inputmode: 'numeric', 'data-f': 'lain', placeholder: 'Nominal', 'aria-label': 'Nominal lain', autocomplete: 'off', value: v.n ? rb(v.n) : '', oninput: e => { rapikanUang(e.target, t => angka(t) ? rb(angka(t)) : ''); v.n = angka(e.target.value); tombol.disabled = belum(); } });
        const belum = () => v.n === kiniV || (v.lain && v.n < 1000);
        const segera = (!v.n && !v.lain) || !h.tagihan_aktif;
        const tombol = el('button.tombol', { type: 'button', 'data-f': 'atur', disabled: belum(), onclick: () => ulang(async () => {
            if ((v.n > 0) !== h.tagihan_aktif) await api.ditagih(h, v.n > 0);
            if (v.n > 0 && v.n !== nanti) await api.tarif(h, depan, v.n === umum ? null : v.n);
        }, v.n ? `Iuran ${h.kode} tersimpan` : `${h.kode} kosong`) }, segera ? 'Simpan' : `Simpan mulai ${PENUH[depan.slice(5) - 1]}`);
        const b = h.bulan[m], nota = (b?.pembayaran ?? []).map(id => bukti.get(id)).filter(Boolean), tunggak = h.tunggakan, total = tunggak.reduce((a, t) => a + t.sisa, 0);
        ganti(isiE,
            kepalaLaci('laci-judul', h.kode, () => d.close(), [nama(h), h.jalan].filter(Boolean).join(', '), h.avatar && el('img', { src: `/images/avatar/${h.avatar}.svg`, width: 72, height: 72, alt: '' })),
            tunggak.length > 1 && el('div.baris-uang', {}, el('div', {}, el('span', {}, 'Belum lunas ' + rentang(tunggak.map(t => t.periode), buku.tahun)), el('b', {}, rp(total))),
                el('button.tombol.kecil', { type: 'button', onclick: () => { d.close(); const t = tunggak.filter(x => x.periode.startsWith(buku.tahun + '-')).at(-1); if (!t) return gagal(`Buka tahun ${tunggak[0].periode.slice(0, 4)} dulu.`); S.m = t.periode.slice(5) - 1; S.blok = h.blok ?? ''; S.cari = ''; gambar(); atur(h, total); fokusRumah(h); } }, 'Bayar semua')),
            h.titipan > 0 && el('div.baris-uang', {}, el('div', {}, el('span', {}, 'Titipan'), el('b', {}, rp(h.titipan))),
                tunggak.length > 0 && el('button.tombol.kecil', { type: 'button', onclick: () => {
                    const pakai = []; let jumlah = 0; for (const t of tunggak) { if (jumlah >= h.titipan) break; pakai.push(t.periode); jumlah += t.sisa; }
                    ulang(() => api.titipan(h, pakai, Math.min(h.titipan, jumlah), buku.hari_ini), 'Titipan dipakai untuk ' + rentang(pakai, buku.tahun));
                } }, 'Pakai')),
            !h.arsip && el('section', {}, el('h3', {}, 'Iuran wajib'),
                el('div.opsi', { role: 'group', 'aria-label': 'Iuran wajib' }, pilihan.map(([k, t]) => el('button', { type: 'button', 'data-f': 'o' + k, 'aria-pressed': String(k === 'lain' ? v.lain : !v.lain && v.n === k),
                    onclick: () => { v = k === 'lain' ? { n: 0, lain: true } : { n: k, lain: false }; lukis(); if (v.lain) isiE.querySelector('[data-f=lain]').focus(); } }, t))),
                v.lain && kotak, tombol),
            el('section', {}, el('h3', {}, buku.tahun),
                el('div.setahun', {}, BLN.map((t, i) => { const s = status(h, i), x = h.bulan[i];
                    return el('button', { type: 'button', kelas: s, 'data-f': 'm' + i, 'aria-pressed': String(i === m), 'aria-label': `${PENUH[i]}, ${KATA[s]}`, onclick: () => { m = i; lukis(); } }, el('span', {}, t), x && x.terbayar + x.sumbangan ? rb(x.terbayar + x.sumbangan) : '–'); })),
                nota.map(p => el('div.nota', {}, el('p', {}, el('b', {}, rp(p.total_bayar)), `${tanggal(p.tanggal_bayar)}${p.metode ? ', ' + NAMA_CARA[p.metode].toLowerCase() : ''}`, p.periode.length > 1 && ` untuk ${rentang(p.periode, buku.tahun)}`, el('small', {}, p.nomor_bukti)),
                    buku.tutup_buku && +p.tanggal_bayar.slice(0, 4) <= buku.tahun ? el('span.kunci', { title: 'Buku sudah ditutup' }, ikon('kunci')) : el('button.teks', { type: 'button', onclick: async () => {
                        const alasan = await tanya(`Batalkan ${rp(p.total_bayar)}?`, `${h.kode}, ${rentang(p.periode, buku.tahun)}`, 'Batalkan', { alasan: 'Salah catat' });
                        if (alasan) ulang(() => api.batalkan([p.id], alasan), 'Pembayaran dibatalkan');
                    } }, 'Batalkan'))),
                !nota.length && el('div.nota', {}, el('p', {}, b?.buku_lama ? 'Dari Excel lama' : b?.sisa > 0 ? `Belum bayar ${PENUH[m]}` : b ? 'Lunas tanpa uang masuk' : KATA[status(h, m)][0].toUpperCase() + KATA[status(h, m)].slice(1)),
                    b?.sisa > 0 && el('button.teks', { type: 'button', onclick: () => { d.close(); S.m = m; S.blok = h.blok ?? ''; S.cari = ''; gambar(); if (!pilih().has(h.id)) centang(h, true); fokusRumah(h); } }, 'Catat'))));
    };
    lukis();
}

// ---------- Excel ----------
const unduhFile = (data, namaFile) => {
    const url = URL.createObjectURL(new Blob([data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
    const a = el('a', { href: url, download: namaFile }); akar.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 30000);
};
async function unduhBaru() {
    if (await jalankan(async () => { await muat({ ekspor: true }); unduhFile(await buatBerkas(buku, { nama: S.nama }), `Rekapitulasi iuran RT 05 ${buku.tahun}.xlsx`); })) kabar('Excel terunduh');
}
async function pilihBerkas(e) {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    S.berkas = null; kabar();
    await jalankan(async () => {
        await muat({ ekspor: true });
        const bytes = new Uint8Array(await f.arrayBuffer()), baca = await bacaBerkas(bytes, buku.tahun);
        S.nama = baca.nama; S.berkas = { ...await isiBerkas(bytes, buku), nama: f.name.replace(/\.xlsx$/i, ''), lembar: baca.lembar };
    });
    gambar();
}
/** Uang yang ada di berkas bendahara tetapi belum tercatat → dijadikan draf, lalu tetap diperiksa dan disimpan manual. */
function drafDariBerkas() {
    const a = S.berkas.belum;
    for (const x of a) taruh(per.get(x.rumah_id), { n: x.iuran + x.sumbangan, cara: x.transfer ? 'transfer' : 'tunai', ...(x.sumbangan ? { lebih: 'sumbangan' } : {}) }, periode(buku.tahun, x.bulan - 1));
    const per_bulan = BLN.map((b, m) => [b, a.filter(x => x.bulan === m + 1).length]).filter(([, n]) => n);
    S.pesan = per_bulan.length > 1 ? 'Terisi ' + per_bulan.map(([b, n]) => `${b} ${n}`).join(', ') : '';
    simpanDraf(); S.m = Math.min(...a.map(x => x.bulan)) - 1; S.berkas = null; S.cari = '';
    const pertama = per.get([...pilih().keys()][0]); if (pertama) S.blok = pertama.blok ?? '';
    location.hash = 'catat';
}
function hasilBerkas() {
    const b = S.berkas; if (!b) return null;
    const kel = [['Beda', b.beda.map(x => [x.sel, `${x.kode} ${BLN[x.bulan - 1]}: ${typeof x.berkas === 'number' ? rb(x.berkas) : x.berkas}, di aplikasi ${rb(x.aplikasi)}`])], ['Rumah tidak ada di berkas', [...b.tidakAda, ...(b.ganda ?? []).map(k => k + ' (dobel)')].map(k => ['', k])],
        ['Dibayar di muka', (b.dimuka ?? []).map(x => [x.sel, `${x.kode} ${BLN[x.bulan - 1]}: ${rb(x.iuran)}`])]].filter(([, a]) => a.length);
    return el('div.muat', {}, el('div.berkas', {},
        el('div', {}, el('h2', {}, b.terisi ? `${b.terisi} kotak terisi` : kel.length || b.belum?.length ? 'Tidak ada yang terisi' : 'Sudah sama'), el('p', {}, `${b.nama}, lembar ${b.lembar}`)),
        b.belum?.length > 0 && el('button.tombol.muda', { type: 'button', onclick: drafDariBerkas }, `Catat ${b.belum.length} yang belum`),
        b.terisi > 0 && el('button.tombol', { type: 'button', onclick: () => { unduhFile(b.data, `${b.nama} - terisi.xlsx`); kabar('Excel terunduh'); } }, ikon('unduh'), 'Unduh'),
        kel.map(([t, a]) => el('details', {}, el('summary', {}, `${t} (${a.length})`), el('ul', {}, a.map(([sel, x]) => el('li', {}, sel && el('b', {}, sel), x)))))));
}
function halExcel() {
    const berkas = el('input', { type: 'file', accept: '.xlsx', hidden: true, onchange: pilihBerkas });
    const tabel = el('table.xl', { 'aria-label': `Rekap iuran ${buku.tahun}` }), gulir = el('div.gulir', { tabindex: 0, role: 'region', 'aria-label': `Lembar iuran ${buku.tahun}` }, tabel);
    ganti(isi,
        el('div.pita', {}, el('div.muat', {}, el('div.kepala', {}, el('h1', {}, `Rekap ${buku.tahun}`),
            el('div.aksi', {}, berkas, el('button.tombol.garis', { type: 'button', 'data-f': 'isi', onclick: () => berkas.click() }, ikon('berkas'), 'Isi Excel saya'), el('button.tombol.putih', { type: 'button', 'data-f': 'unduh', onclick: unduhBaru }, ikon('unduh'), 'Unduh'))))),
        hasilBerkas(), el('div.lembar', {}, gulir, el('div.tab', {}, el('span', {}, `IURAN ${buku.tahun}`))));
    const x = gambarLembar(tabel, buku, { nama: S.nama, kode: true });
    // Di HP kolom nama cukup selebar kode rumah, supaya bulannya kelihatan.
    const kolomNama = tabel.querySelector('col:nth-child(4)'), sempit = layarKecil.matches ? parseInt(kolomNama.style.width) - 78 : 0;
    if (sempit) kolomNama.style.width = '78px';
    tabel.style.width = x.lebar - sempit + 'px';
    gulir.scrollLeft = Math.max(0, x.kolomBulan - x.beku - (sempit ? 0 : 420));
}

// ---------- Tutup buku ----------
function halTutup() {
    const k = buku.kas, awal = k.saldo_awal + k.modal_awal, t = buku.tutup_buku, lanjut = buku.tahun + 1;
    const garis = (a, b, kelas = '') => el('div.garis', { kelas }, el('span', {}, a), b instanceof Node ? b : el('span', {}, b));
    const sisa = BLN.map((_, m) => [m, buku.rumah.filter(h => terbuka(h, m)).length]).filter(([, n]) => n);
    const uang = (kunciS, label) => el('label.garis', {}, el('span', {}, label), el('input.uang', { type: 'text', inputmode: 'numeric', autocomplete: 'off', placeholder: '0', 'data-f': kunciS, disabled: !!t, value: t ? rb(t['uang_' + (kunciS === 'bank' ? 'rekening' : 'tunai')]) : S[kunciS] ? rb(S[kunciS]) : '',
        oninput: e => { rapikanUang(e.target, v => angka(v) ? rb(angka(v)) : ''); S[kunciS] = angka(e.target.value); akhir(); } }));
    const total = el('span'), bawah = el('div.akhir');
    const akhir = () => {
        if (t) {
            const nunggak = buku.rumah.filter(h => h.bulan.some(b => b?.sisa > 0)), jumlah = nunggak.reduce((a, h) => a + h.bulan.reduce((c, b) => c + (b?.sisa ?? 0), 0), 0);
            total.textContent = rp(t.uang_tunai + t.uang_rekening); bawah.className = 'akhir sah';
            return ganti(bawah, el('dl', {}, el('div', {}, el('dt', {}, `Saldo awal ${lanjut}`), el('dd', {}, rp(t.saldo_buku))), el('div', {}, el('dt', {}, `Belum lunas, ${nunggak.length} rumah`), el('dd', {}, rp(jumlah))), t.selisih !== 0 && el('div', {}, el('dt', {}, 'Selisih'), el('dd', {}, rp(t.selisih)))),
                el('button.teks', { type: 'button', onclick: async () => { const alasan = await tanya(`Buka lagi buku ${buku.tahun}?`, null, 'Buka lagi', { alasan: 'Ada yang perlu diperbaiki' }); if (alasan && await jalankan(async () => { await api.buka(t.id, alasan); await muat(); })) { gambar(); kabar('Buku dibuka lagi'); } } }, 'Buka lagi'),
                el('button.tombol.putih', { type: 'button', onclick: unduhBaru }, ikon('unduh'), 'Unduh Excel'));
        }
        const ada = S.tunai + S.bank, beda = ada - k.saldo_akhir, terisi = ada > 0; total.textContent = rp(ada);
        bawah.className = 'akhir' + (terisi && beda ? ' beda' : '');
        const siap = () => buku.bisa_ditutup && terisi && k.ada_modal_awal && (!beda || S.catatan.trim().length >= 5);
        const tombol = el('button.tombol', { type: 'button', 'data-f': 'tutup', disabled: !siap(), onclick: tutupBuku }, `Tutup buku ${buku.tahun}`);
        ganti(bawah, el('div', {}, el('span', {}, 'Selisih'), el('p.besar', {}, !terisi ? '–' : beda ? (beda < 0 ? 'Kurang ' : 'Lebih ') + rp(Math.abs(beda)) : 'Cocok')),
            terisi && beda !== 0 && buku.bisa_ditutup && el('input.isian', { value: S.catatan, placeholder: 'Kenapa beda?', 'aria-label': 'Catatan selisih', 'data-f': 'catatan', maxlength: 300, autocomplete: 'off', oninput: e => { S.catatan = e.target.value; tombol.disabled = !siap(); } }),
            el('div.kanan', {}, tombol, !buku.bisa_ditutup && el('small', {}, `Mulai 1 Januari ${lanjut}`)));
    };
    ganti(isi,
        el('div.pita', {}, el('div.muat', {}, el('div.kepala', {}, el('h1', { tabindex: -1 }, t ? `Buku ${buku.tahun} ditutup` : `Tutup buku ${buku.tahun}`)))),
        el('div.muat.tutup', {},
            sisa.length > 0 && !t && el('div.sisa', {}, sisa.map(([m, n]) => el('button', { type: 'button', onclick: () => { S.m = m; S.cari = ''; location.hash = 'catat'; } }, el('span', {}, el('b', {}, PENUH[m]), `${n} belum lunas`), ikon('kanan')))),
            el('div.neraca', {},
                el('section', {}, el('h2', {}, 'Menurut buku'),
                    garis('Saldo awal', k.ada_modal_awal || t ? rb(awal) : el('button.teks', { type: 'button', onclick: isiSaldoAwal }, 'Isi')),
                    garis('Uang masuk', '+ ' + rb(k.pemasukan)), garis('Uang keluar', '− ' + rb(k.pengeluaran)), k.koreksi !== 0 && garis('Pembatalan', (k.koreksi < 0 ? '− ' : '+ ') + rb(Math.abs(k.koreksi))),
                    garis('Seharusnya', rp(k.saldo_akhir), 'hasil')),
                el('section', {}, el('h2', {}, 'Uang sebenarnya'), uang('tunai', 'Tunai'), uang('bank', 'Rekening'), garis('Total', total, 'hasil'))),
            bawah));
    akhir();
}
async function isiSaldoAwal() {
    const u = el('input.uang', { type: 'text', inputmode: 'numeric', autocomplete: 'off', placeholder: '0', 'aria-label': 'Saldo awal kas', oninput: e => rapikanUang(e.target, v => angka(v) ? rb(angka(v)) : '') });
    const g = el('input.isian', { type: 'date', value: `${buku.tahun}-01-01`, max: buku.hari_ini, 'aria-label': 'Per tanggal' });
    const d = dialog('tanya', el('h2', { id: 'tanya-judul' }, 'Saldo awal kas'), el('form', { onsubmit: async e => {
        e.preventDefault(); const n = angka(u.value); if (!n) return u.focus(); if (!g.value) return g.focus();
        d.close(); if (await jalankan(async () => { await api.saldoAwal(n, g.value); await muat(); })) { gambar(); kabar('Saldo awal tersimpan'); }
    } }, u, g, el('div.aksi', {}, el('button.teks', { type: 'button', onclick: () => d.close() }, 'Batal'), el('button.tombol', { type: 'submit' }, 'Simpan'))));
}
async function tutupBuku() {
    if (!await tanya(`Tutup buku ${buku.tahun}?`, `Catatan ${buku.tahun} akan terkunci.`, 'Tutup buku')) return;
    const beda = S.tunai + S.bank !== buku.kas.saldo_akhir;
    if (await jalankan(async () => { await api.tutup({ tahun: buku.tahun, saldo_buku: buku.kas.saldo_akhir, uang_tunai: S.tunai, uang_rekening: S.bank, ...(beda ? { catatan: S.catatan.trim() } : {}) }); await muat(); })) { gambar(); scrollTo(0, 0); isi.querySelector('h1').focus(); }
}

// ---------- Halaman ----------
const HAL = { catat: halCatat, excel: halExcel, tutup: halTutup };
function gambar() {
    const f = isi.contains(document.activeElement) ? document.activeElement.dataset.f : null;
    akar.querySelectorAll('[data-hal]').forEach(a => a.dataset.hal === S.hal ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    HAL[S.hal](); saku();
    if (f && !isi.contains(document.activeElement)) isi.querySelector(`[data-f="${CSS.escape(f)}"]`)?.focus({ preventScroll: true });
}
function rute() {
    const h = location.hash.slice(1); S.hal = h in HAL ? h : 'catat';
    if (!buku) return;
    if (!akhirSimpan) kabar(); gambar(); scrollTo(0, 0);
    if (S.pesan) { kabar(S.pesan); S.pesan = ''; }
}
function gambarTahun() {
    const tempat = akar.querySelector('[data-tahun]'), akhir = +buku.hari_ini.slice(0, 4);
    if (akhir <= buku.tahun_awal) return;
    ganti(tempat, el('select', { 'aria-label': 'Tahun', onchange: e => jalankan(async () => { await muat({ tahun: +e.target.value }); S.m = bulanTerakhir(); S.berkas = null; S.tunai = S.bank = 0; S.catatan = ''; gambar(); }) },
        Array.from({ length: akhir - buku.tahun_awal + 1 }, (_, i) => akhir - i).map(t => el('option', { value: t, selected: t === buku.tahun }, t))));
}
async function mulai() {
    api = demo ? (await import('./contoh.js')).contoh : (await import('./data.js')).server;
    try {
        const saya = await api.saya();
        if (saya.peran !== 'pengurus') throw Object.assign(new Error('Khusus pengurus.'), { status: 403 });
        document.querySelectorAll('[data-khusus-pengurus],[data-air-bersih-ksm]').forEach(e => e.removeAttribute('hidden'));
        if (!demo) ganti(akar.querySelector('[data-akun]'), el('span', {}, saya.nama || saya.email), el('button', { type: 'button', onclick: async () => { try { await api.keluar(); } catch { /* sesi sudah berakhir */ } sessionStorage.removeItem(LACI_DRAF); location.href = '/pengurus/masuk'; } }, 'Keluar'));
        pulihkanDraf(); S.pesan = berubah(await muat()); S.m = bulanTerakhir(); if (!S.tgl || S.tgl > buku.hari_ini) S.tgl = buku.hari_ini;
    } catch (e) {
        if (e.status === 401) { location.replace('/pengurus/masuk?kembali=' + encodeURIComponent('/pengurus/iuran' + location.hash)); return; }
        ganti(isi, el('div.pita', {}, el('div.muat', {}, el('div.kepala', {}, el('h1', {}, 'Belum bisa dibuka')))), el('div.muat.tutup', {}, el('p', { role: 'alert' }, e.status === 404 ? 'Iuran belum aktif di server.' : e.message), el('button.tombol', { type: 'button', onclick: () => location.reload() }, 'Coba lagi')));
        akar.dataset.cmsReady = ''; return;
    }
    gambarTahun(); rute(); addEventListener('hashchange', rute);
    addEventListener('keydown', e => {
        if (document.querySelector('dialog[open]') || S.hal !== 'catat') return;
        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && pilih().size) { e.preventDefault(); simpan(); }
        if (e.key === '/' && !e.target.closest('input:not(.uang),select,textarea')) { e.preventDefault(); const c = isi.querySelector('.cari input'); c.focus(); c.select(); }
    });
    if (S.hal === 'catat' && kursor.matches) isi.querySelector('.uang')?.focus({ preventScroll: true });
    akar.dataset.cmsReady = '';
}
mulai();
