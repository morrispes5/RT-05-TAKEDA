// Excel rekap iuran dengan susunan milik bendahara. Berkas tidak pernah keluar dari peramban.
const MED = 'medium', THI = 'thin', GREY = 'F2F2F2', KUNING = 'FFFF00', MERAH = 'FF0000', TRF = 'FFC000', HIJAU = '92D050', BIRU = '00B0F0';
const EN = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const NUM = '#,##0_ ;[Red]\\-#,##0\\ ';
const LEBAR = [4.3, 4.8, 18.3, 13, 34.7, 14, 6.5, 1.8, 5.2, 3.8, 4.7, 17.5, 25.5, 7.7, 6.8, 12.5, ...Array(24).fill(0).map((_, k) => k % 2 ? 13.9 : 11.3), 14.8, 13.9, 22, 13.3];
const SEMBUNYI = [3, 12, 13, 14, 15];
const NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const KEPALA = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const BATAS_BERKAS = 15 * 2 ** 20, BATAS_BAGIAN = 40 * 2 ** 20;
const RUSAK = 'Berkas ini bukan Excel .xlsx yang bisa dibaca.';
const rusak = () => new Error(RUSAK);

const huruf = i => { let s = ''; for (; i > 0; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + (i - 1) % 26) + s; return s; };
const angkaKolom = s => [...s].reduce((n, h) => n * 26 + h.charCodeAt(0) - 64, 0);
// Karakter yang dilarang XML dibuang agar berkas selalu bisa dibuka.
const X = s => String(s).replace(/[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, '').replace(/[&<>"'\r]/g, q => '&#' + q.charCodeAt(0) + ';');

export function kunci(blok, nomor) {
    const rapi = v => String(v ?? '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/ +/g, ' ').trim();
    const b = rapi(blok).replace(/^blok/, '').replace(/ /g, '');
    const n = rapi(String(nomor ?? '').replace(/^\s*(\d+)\.0+\s*$/, '$1')).replace(/^(?:nomor|nomer|no) /, '').replace(/ /g, '').replace(/^0+/, '');
    return b + '|' + (n || '0');
}

// ---------- Model sel: dipakai pratinjau dan berkas ----------

const periode = (tahun, m) => `${tahun}-${String(m + 1).padStart(2, '0')}`;
const judul = (g, x) => ({ n: 'Arial Narrow', z: 10, b: 1, f: GREY, g, h: 'center', w: 1, ...x });

export function model(buku, { nama } = {}) {
    const c = {}, merge = [], tinggi = { 1: 21, 2: 13.5, 3: 28.5, 4: 19.5, 5: 19.5 };
    const isi = (r, k, v, s, f) => { c[huruf(k) + r] = { r, k, v, s, f }; };
    const blok = (r1, k1, r2, k2, v, s) => {
        for (let r = r1; r <= r2; r++) for (let k = k1; k <= k2; k++) isi(r, k, r === r1 && k === k1 ? v : null, s);
        if (r1 !== r2 || k1 !== k2) merge.push([r1, k1, r2, k2]);
    };
    isi(1, 2, 'REKAPITULASI IURAN WARGA RT 005 / RW 07 TAHUN ' + buku.tahun, { n: 'Arial', z: 16, h: 'left' });
    const kotak = judul([MED, MED, MED, MED]), at = judul([THI, THI, MED, THI]);
    blok(3, 2, 5, 2, 'No.', kotak); blok(3, 3, 5, 3, 'NIK', at); blok(3, 4, 5, 4, 'No KK', at); blok(3, 5, 5, 5, 'NAMA KEPALA KELUARGA', judul([THI, THI, MED, MED]));
    blok(3, 6, 3, 11, 'ALAMAT TEMPAT TINGGAL', at); blok(4, 6, 5, 9, 'JALAN / DUKUH', at); blok(4, 10, 5, 10, 'RT', at); blok(4, 11, 5, 11, 'RW', at);
    ['KETERANGAN', 'Pekerjaan', 'Blok', 'Mawar'].forEach((t, i) => blok(3, 12 + i, 5, 12 + i, t, at));
    blok(3, 16, 5, 16, 'Kondisi Rumah', judul([THI, MED, MED, MED]));
    blok(3, 17, 3, 40, 'REKAPITULASI PEMBAYARAN IURAN BULANAN', judul([MED, MED, MED, MED]));
    [...EN, 'TOTAL'].forEach((t, m) => {
        const k = 17 + 2 * m;
        blok(m === 12 ? 3 : 4, k, 4, k + 1, t, judul([MED, MED, MED, THI]));
        isi(5, k, 'Iuran', judul([MED, THI, THI, MED])); isi(5, k + 1, 'Sumbangan', judul([THI, MED, THI, MED]));
    });
    blok(3, 43, 5, 43, 'STATUS PEMBAYARAN', kotak); blok(3, 44, 5, 44, 'KETERANGAN', kotak);

    const awal = 6, akhir = awal + buku.rumah.length - 1, tot = Array(26).fill(0);
    buku.rumah.forEach((h, i) => {
        // Bulan berjalan belum dianggap terlambat.
        const r = awal + i, tagih = h.tagihan_aktif, lewat = (b, m) => b && periode(buku.tahun, m) < buku.bulan_berjalan;
        const kosong = tagih && h.bulan.some(lewat) && !h.bulan.some(b => b && b.terbayar + b.sumbangan > 0);
        const kurang = tagih && h.bulan.some((b, m) => lewat(b, m) && b.sisa > 0), dasar = kosong ? KUNING : null;
        const t = (x = {}) => ({ n: 'Arial', z: 10, g: [THI, THI, THI, THI], f: dasar, ...x });
        tinggi[r] = 17.15;
        isi(r, 2, i + 1, t({ g: [MED, MED, THI, THI], h: 'center' })); isi(r, 3, null, t({ b: 1 })); isi(r, 4, null, t({ b: 1 }));
        isi(r, 5, h.kepala ?? nama?.get(kunci(h.blok, h.nomor)) ?? null, t());
        const no = /^[1-9]\d*$/.test(h.nomor) ? Number(h.nomor) : h.nomor;
        [h.jalan, h.blok, '/', no, 5, 7].forEach((v, q) => isi(r, 6 + q, v, t(q ? { h: 'center' } : {})));
        [12, 13, 14, 15].forEach(k => isi(r, k, null, t({ b: 1, h: 'center' })));
        isi(r, 16, tagih ? 'Berpenghuni' : 'Kosong', t({ g: [THI, MED, THI, THI] }));
        let a = 0, d = 0; const ka = [], kd = [];
        for (let m = 0; m < 12; m++) {
            const k = 17 + 2 * m, b = h.bulan[m], iu = b?.terbayar ?? 0, su = b?.sumbangan ?? 0;
            a += iu; d += su; tot[2 * m] += iu; tot[2 * m + 1] += su; ka.push(huruf(k) + r); kd.push(huruf(k + 1) + r);
            const warna = dasar || (b?.metode === 'transfer' && iu + su > 0 ? TRF : tagih && lewat(b, m) && b.sisa > 0 ? MERAH : null);
            isi(r, k, iu || null, t({ g: [MED, THI, THI, THI], f: warna, u: NUM })); isi(r, k + 1, su || null, t({ g: [THI, MED, THI, THI], u: NUM }));
        }
        tot[24] += a; tot[25] += d;
        isi(r, 41, a, t({ b: 1, g: [MED, THI, THI, THI], u: NUM }), `SUM(${ka.join(',')})`);
        isi(r, 42, d, t({ b: 1, g: [THI, MED, THI, THI], u: NUM }), `SUM(${kd.join(',')})`);
        isi(r, 43, !tagih ? 'KOSONG' : kosong ? 'TIDAK BAYAR' : kurang ? 'KURANG BAYAR' : 'AKTIF', t({ b: 1, h: 'center', g: [MED, MED, THI, THI] }));
        isi(r, 44, null, t({ g: [MED, MED, THI, THI] }));
    });
    const z = akhir + 1, j = { n: 'Arial', z: 10, b: 1, f: GREY, h: 'center' }; tinggi[z] = 25.5;
    [2, 3, 4, 5].forEach(k => isi(z, k, null, { ...j, g: [null, null, MED, MED] })); blok(z, 6, z, 16, 'TOTAL', { ...j, g: [MED, MED, MED, MED] });
    tot.forEach((v, q) => isi(z, 17 + q, v, { ...j, h: null, u: NUM, g: [q % 2 ? THI : MED, q % 2 ? MED : THI, MED, MED] }, `SUM(${huruf(17 + q)}${awal}:${huruf(17 + q)}${akhir})`));
    isi(z, 43, null, { ...j, g: [MED, MED, MED, MED] }); isi(z, 44, null, { ...j, g: [MED, MED, MED, MED] });
    isi(z + 2, 2, 'KET :', { n: 'Arial', z: 10, b: 1 });
    // Hijau dan biru tidak diwarnai otomatis; tetap ada karena legenda templat bendahara.
    [[MERAH, 'KURANG BAYAR'], [KUNING, 'BELUM BAYAR DARI AWAL TAHUN'], [HIJAU, 'PEMBAYARAN BULAN SEBELUMNYA'], [TRF, 'PEMBAYARAN VIA TRF'], [BIRU, 'PEMBAYARAN VIA TRF SUDAH DI CFM KE PAK RT PENERIMAAN NYA']]
        .forEach(([f, t], i) => { isi(z + 3 + i, 2, null, { n: 'Arial', z: 10, f, g: [THI, THI, THI, THI] }); isi(z + 3 + i, 5, ' : ' + t, { n: 'Arial', z: 10, b: 1 }); });
    const [th, bl] = buku.bulan_berjalan.split('-').map(Number);
    return { c, merge, tinggi, baris: z + 7, kolom: 44, awal, akhir, bulanIni: th === buku.tahun ? bl : th > buku.tahun ? 12 : 1 };
}

// ---------- Berkas baru ----------

function gaya() {
    const font = ['<font><sz val="11"/><name val="Calibri"/></font>'], fill = ['<fill><patternFill patternType="none"/></fill>', '<fill><patternFill patternType="gray125"/></fill>'];
    const tepi = ['<border><left/><right/><top/><bottom/><diagonal/></border>'], xf = ['<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'], cari = {};
    const id = (a, x) => { let i = a.indexOf(x); if (i < 0) i = a.push(x) - 1; return i; };
    const daftar = (nama, a) => `<${nama} count="${a.length}">${a.join('')}</${nama}>`;
    return {
        of(s) {
            const q = JSON.stringify(s); if (q in cari) return cari[q];
            const fo = id(font, `<font>${s.b ? '<b/>' : ''}<sz val="${s.z}"/><color rgb="FF000000"/><name val="${s.n}"/><family val="2"/></font>`);
            const fi = s.f ? id(fill, isian(s.f)) : 0;
            const bo = s.g ? id(tepi, '<border>' + ['left', 'right', 'top', 'bottom'].map((t, i) => s.g[i] ? `<${t} style="${s.g[i]}"><color auto="1"/></${t}>` : `<${t}/>`).join('') + '<diagonal/></border>') : 0;
            return cari[q] = id(xf, `<xf numFmtId="${s.u ? 164 : 0}" fontId="${fo}" fillId="${fi}" borderId="${bo}" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment${s.h ? ` horizontal="${s.h}"` : ''} vertical="center"${s.w ? ' wrapText="1"' : ''}/></xf>`);
        },
        xml: () => `${KEPALA}<styleSheet xmlns="${NS}"><numFmts count="1"><numFmt numFmtId="164" formatCode="${X(NUM)}"/></numFmts>${daftar('fonts', font)}${daftar('fills', fill)}${daftar('borders', tepi)}<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>${daftar('cellXfs', xf)}<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`,
    };
}
const isian = warna => `<fill><patternFill patternType="solid"><fgColor rgb="FF${warna}"/><bgColor indexed="64"/></patternFill></fill>`;

export async function buatBerkas(buku, opsi) {
    const m = model(buku, opsi), g = gaya(), per = {}, nama = `IURAN ${buku.tahun}`, ujung = huruf(m.kolom);
    Object.entries(m.c).forEach(([ref, x]) => (per[x.r] ||= []).push([ref, x]));
    const baris = Object.keys(per).map(Number).sort((a, b) => a - b).map(r => `<row r="${r}"${m.tinggi[r] ? ` ht="${m.tinggi[r]}" customHeight="1"` : ''}>` + per[r].sort((a, b) => a[1].k - b[1].k).map(([ref, x]) => {
        const s = ` r="${ref}" s="${g.of(x.s)}"`;
        if (x.f) return `<c${s}><f>${X(x.f)}</f><v>${x.v}</v></c>`;
        if (x.v == null) return `<c${s}/>`;
        return typeof x.v === 'number' ? `<c${s}><v>${x.v}</v></c>` : `<c${s} t="inlineStr"><is><t xml:space="preserve">${X(x.v)}</t></is></c>`;
    }).join('') + '</row>').join('');
    const sheet = `${KEPALA}<worksheet xmlns="${NS}"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="B1:${ujung}${m.baris}"/><sheetViews><sheetView zoomScale="80" workbookViewId="0"><pane xSplit="5" ySplit="5" topLeftCell="F6" activePane="bottomRight" state="frozen"/><selection pane="bottomRight" activeCell="F6" sqref="F6"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="13"/><cols>${LEBAR.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"${SEMBUNYI.includes(i + 1) ? ' hidden="1"' : ''}/>`).join('')}</cols><sheetData>${baris}</sheetData><autoFilter ref="A5:${ujung}${m.akhir}"/><mergeCells count="${m.merge.length}">${m.merge.map(q => `<mergeCell ref="${huruf(q[1])}${q[0]}:${huruf(q[3])}${q[2]}"/>`).join('')}</mergeCells><pageMargins left="0.3" right="0.3" top="0.4" bottom="0.4" header="0.2" footer="0.2"/><pageSetup paperSize="5" orientation="landscape" fitToWidth="1" fitToHeight="0"/></worksheet>`;
    const P = 'application/vnd.openxmlformats-officedocument.spreadsheetml.';
    const bagian = [
        ['[Content_Types].xml', `${KEPALA}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${P}sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${P}worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="${P}styles+xml"/></Types>`],
        ['_rels/.rels', `${KEPALA}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
        ['xl/workbook.xml', `${KEPALA}<workbook xmlns="${NS}" xmlns:r="${REL}"><sheets><sheet name="${nama}" sheetId="1" r:id="rId1"/></sheets><definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">'${nama}'!$A$5:$${ujung}$${m.akhir}</definedName><definedName name="_xlnm.Print_Titles" localSheetId="0">'${nama}'!$2:$5</definedName></definedNames><calcPr calcId="0" fullCalcOnLoad="1"/></workbook>`],
        ['xl/_rels/workbook.xml.rels', `${KEPALA}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${REL}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${REL}/styles" Target="styles.xml"/></Relationships>`],
        ['xl/styles.xml', g.xml()],
        ['xl/worksheets/sheet1.xml', sheet],
    ];
    const enc = new TextEncoder();
    return zip(await Promise.all(bagian.map(([n, teks]) => entriBaru(enc.encode(n), enc.encode(teks)))));
}

// ---------- ZIP ----------

let TABEL_CRC;
function crc32(u) {
    TABEL_CRC ||= Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
    let c = 0xFFFFFFFF;
    for (let i = 0; i < u.length; i++) c = TABEL_CRC[(c ^ u[i]) & 255] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
}

async function alirkan(data, aliran, batas) {
    const baca = new Blob([data]).stream().pipeThrough(aliran).getReader(), potong = [];
    let n = 0;
    for (;;) {
        const { done, value } = await baca.read();
        if (done) break;
        n += value.length;
        if (n > batas) { await baca.cancel(); throw rusak(); }
        potong.push(value);
    }
    const hasil = new Uint8Array(n);
    potong.reduce((o, p) => (hasil.set(p, o), o + p.length), 0);
    return hasil;
}

async function entriBaru(nama, isi, lama = { bendera: 0x800, waktu: 0, tanggal: 0x5C21, atribut: 0 }) {
    const data = await alirkan(isi, new CompressionStream('deflate-raw'), Infinity);
    return { ...lama, nama, metode: 8, crc: crc32(isi), data, ukuran: isi.length };
}

function zip(entri) {
    const rekaman = (isi) => {
        const d = new DataView(new ArrayBuffer(isi.reduce((a, [b]) => a + b, 0)));
        isi.reduce((o, [b, v]) => (b === 2 ? d.setUint16(o, v, true) : d.setUint32(o, v, true), o + b), 0);
        return new Uint8Array(d.buffer);
    };
    const bagian = [], pusat = [];
    let pos = 0;
    for (const e of entri) {
        // Bit 3 (data descriptor) dimatikan: ukuran sudah ditulis di kepala lokal.
        const sama = [[2, 20], [2, e.bendera & ~8], [2, e.metode], [2, e.waktu], [2, e.tanggal], [4, e.crc], [4, e.data.length], [4, e.ukuran], [2, e.nama.length], [2, 0]];
        const lokal = rekaman([[4, 0x04034b50], ...sama]);
        bagian.push(lokal, e.nama, e.data);
        pusat.push(rekaman([[4, 0x02014b50], [2, 20], ...sama, [2, 0], [2, 0], [2, 0], [4, e.atribut], [4, pos]]), e.nama);
        pos += lokal.length + e.nama.length + e.data.length;
    }
    const p = pusat.reduce((n, x) => n + x.length, 0), n = entri.length;
    const semua = [...bagian, ...pusat, rekaman([[4, 0x06054b50], [2, 0], [2, 0], [2, n], [2, n], [4, p], [4, pos], [2, 0]])];
    const hasil = new Uint8Array(pos + p + 22);
    semua.reduce((o, x) => (hasil.set(x, o), o + x.length), 0);
    return hasil;
}

function bukaZip(masukan) {
    const u = masukan instanceof Uint8Array ? masukan : new Uint8Array(masukan);
    if (u.length > BATAS_BERKAS || u.length < 22) throw rusak();
    const d = new DataView(u.buffer, u.byteOffset, u.byteLength), w = o => d.getUint16(o, true), q = o => d.getUint32(o, true);
    let e = u.length - 22;
    while (e >= 0 && e > u.length - 65558 && q(e) !== 0x06054b50) e--;
    if (e < 0 || q(e) !== 0x06054b50 || w(e + 4) || w(e + 6)) throw rusak();
    const jumlah = w(e + 10), entri = new Map(), dec = new TextDecoder();
    let o = q(e + 16);
    if (jumlah === 0xFFFF || o === 0xFFFFFFFF) throw rusak();
    for (let i = 0; i < jumlah; i++) {
        if (o + 46 > u.length || q(o) !== 0x02014b50) throw rusak();
        const bendera = w(o + 8), kompres = q(o + 20), ukuran = q(o + 24), pn = w(o + 28), lokal = q(o + 42);
        if (bendera & 1 || ukuran > BATAS_BAGIAN || kompres === 0xFFFFFFFF || lokal === 0xFFFFFFFF) throw rusak();
        const nama = u.subarray(o + 46, o + 46 + pn), kunciNama = dec.decode(nama);
        if (lokal + 30 > u.length || q(lokal) !== 0x04034b50 || entri.has(kunciNama)) throw rusak();
        const mulai = lokal + 30 + w(lokal + 26) + w(lokal + 28);
        if (mulai + kompres > u.length) throw rusak();
        entri.set(kunciNama, { nama, bendera, metode: w(o + 10), waktu: w(o + 12), tanggal: w(o + 14), crc: q(o + 16), ukuran, atribut: q(o + 38), data: u.subarray(mulai, mulai + kompres) });
        o += 46 + pn + w(o + 30) + w(o + 32);
    }
    return entri;
}

async function teksBagian(entri, nama) {
    const e = entri.get(nama);
    if (!e || (e.metode !== 0 && e.metode !== 8)) throw rusak();
    try {
        const isi = e.metode ? await alirkan(e.data, new DecompressionStream('deflate-raw'), e.ukuran) : e.data;
        if (isi.length !== e.ukuran || crc32(isi) !== e.crc) throw rusak();
        return new TextDecoder('utf-8', { fatal: true }).decode(isi);
    } catch { throw rusak(); }
}

// ---------- Pemindai XML (tanpa DOMParser agar jalan di Node) ----------

const lepas = s => s.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (asal, e) => {
    if (e[0] !== '#') return { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }[e.toLowerCase()];
    const n = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : Number(e.slice(1));
    return n <= 0x10FFFF ? String.fromCodePoint(n) : asal;
});

const atribut = s => Object.fromEntries([...s.matchAll(/([\w:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)].map(m => [m[1], lepas(m[2] ?? m[3])]));

// Semua unsur bernama `nama` (tidak bersarang dengan sesamanya), dengan posisi untuk disunting.
function unsur(xml, nama) {
    const re = new RegExp(`<((?:[\\w.-]+:)?)${nama}(?=[\\s/>])((?:[^>"']|"[^"]*"|'[^']*')*)>`, 'g'), hasil = [];
    for (let m; (m = re.exec(xml));) {
        const tunggal = m[2].endsWith('/'), buka = re.lastIndex;
        let tutup = buka, akhir = buka;
        if (!tunggal) {
            const penutup = `</${m[1]}${nama}>`;
            tutup = xml.indexOf(penutup, buka);
            if (tutup < 0) throw rusak();
            akhir = re.lastIndex = tutup + penutup.length;
        }
        hasil.push({ awal: m.index, buka, tutup, akhir, awalan: m[1], atr: atribut(m[2]), mentah: tunggal ? m[2].slice(0, -1) : m[2], isi: xml.slice(buka, tutup) });
    }
    return hasil;
}

const teksT = xml => unsur(xml.replace(/<((?:[\w.-]+:)?)rPh[\s>][\s\S]*?<\/\1rPh>/g, ''), 't').map(t => lepas(t.isi)).join('');

const ganti = (xml, suntingan) => {
    let hasil = '', o = 0;
    for (const [awal, akhir, teks] of suntingan.sort((a, b) => a[0] - b[0] || a[1] - b[1])) { hasil += xml.slice(o, awal) + teks; o = akhir; }
    return hasil + xml.slice(o);
};

const setAtribut = (mentah, nama, nilai) => {
    const re = new RegExp(`(\\s${nama}\\s*=\\s*)(?:"[^"]*"|'[^']*')`);
    return re.test(mentah) ? mentah.replace(re, `$1"${nilai}"`) : `${mentah.trimEnd()} ${nama}="${nilai}"`;
};

// ---------- Membaca berkas bendahara ----------

const BULAN = [['JAN', 'JANUARI'], ['FEB', 'FEBRUARI', 'PEB'], ['MAR', 'MARET'], ['APR', 'APRIL'], ['MAY', 'MEI'], ['JUN', 'JUNI'], ['JUL', 'JULI'],
    ['AUG', 'AGU', 'AGT', 'AGS', 'AGUSTUS'], ['SEP', 'SEPT', 'SEPTEMBER'], ['OCT', 'OKT', 'OKTOBER'], ['NOV', 'NOP', 'NOVEMBER'], ['DEC', 'DES', 'DESEMBER']];

function jalur(target) {
    const hasil = [];
    for (const p of (target.startsWith('/') ? target.slice(1) : 'xl/' + target).split('/')) p === '..' ? hasil.pop() : p !== '.' && hasil.push(p);
    return hasil.join('/');
}

async function bukaLembar(bytes, tahun) {
    const entri = bukaZip(bytes);
    const buku = await teksBagian(entri, 'xl/workbook.xml');
    const rels = unsur(await teksBagian(entri, 'xl/_rels/workbook.xml.rels'), 'Relationship').map(x => x.atr);
    const lembar = unsur(buku, 'sheet').map(x => x.atr).find(a => String(a.name).trim().toUpperCase() === `IURAN ${tahun}`);
    if (!lembar) throw new Error(`Lembar IURAN ${tahun} tidak ada di berkas ini.`);
    const rid = Object.entries(lembar).find(([k]) => k === 'id' || k.endsWith(':id'))?.[1];
    const rel = rels.find(r => r.Id === rid);
    if (!rel) throw rusak();
    const bagian = (jenis, biasa) => { const r = rels.find(x => x.Type?.endsWith('/' + jenis)); return r ? jalur(r.Target) : biasa; };
    const letakTeks = bagian('sharedStrings', 'xl/sharedStrings.xml');
    const teks = entri.has(letakTeks) ? unsur(await teksBagian(entri, letakTeks), 'si').map(x => teksT(x.isi)) : [];
    const letak = jalur(rel.Target), xml = await teksBagian(entri, letak);

    const baris = new Map();
    for (const row of unsur(xml, 'row')) {
        const sel = new Map();
        for (const c of unsur(row.isi, 'c')) {
            const k = /^([A-Z]+)\d+$/.exec(c.atr.r ?? '');
            if (!k) throw rusak();
            c.awal += row.buka; c.akhir += row.buka;
            sel.set(angkaKolom(k[1]), c);
        }
        baris.set(Number(row.atr.r), { ...row, sel });
    }
    // Isi satu sel: {rumus, nilai} dengan nilai berupa angka, teks, atau null bila kosong.
    const baca = c => {
        if (!c) return { nilai: null };
        const f = unsur(c.isi, 'f')[0], v = unsur(c.isi, 'v')[0];
        let nilai = null;
        if (c.atr.t === 'inlineStr') nilai = teksT(c.isi);
        else if (v) nilai = c.atr.t === 's' ? teks[Number(v.isi)] ?? '' : c.atr.t ? lepas(v.isi) : Number(v.isi);
        if (typeof nilai === 'string' && !nilai.trim()) nilai = null;
        return { nilai, rumus: f ? lepas(f.isi) : undefined };
    };
    const tulisan = (r, k) => String(baca(baris.get(r)?.sel.get(k)).nilai ?? '').trim();

    if (!BULAN.every((nama, m) => nama.includes(tulisan(4, 17 + 2 * m).toUpperCase()))) throw new Error('Susunan kolom bulan berbeda dari rekap iuran.');

    // Kolom C (NIK) dan D (No KK) sengaja tidak pernah dibaca.
    const rumah = new Map(), ganda = new Set();
    for (const r of [...baris.keys()].filter(r => r >= 6).sort((a, b) => a - b)) {
        if ([2, 5, 6].some(k => /^(TOTAL|JUMLAH)\b/i.test(tulisan(r, k)))) break;
        const blok = tulisan(r, 7), nomor = tulisan(r, 9);
        if (!blok || !nomor) continue;
        const k = kunci(blok, nomor);
        if (rumah.has(k)) ganda.add(k);
        else rumah.set(k, { r, nama: tulisan(r, 5) });
    }
    return { entri, buku, xml, baris, baca, rumah, ganda, letak, letakGaya: bagian('styles', 'xl/styles.xml'), lembar: lembar.name };
}

export async function bacaBerkas(bytes, tahun) {
    const { lembar, rumah } = await bukaLembar(bytes, tahun);
    const nama = new Map([...rumah].filter(([, h]) => h.nama).map(([k, h]) => [k, h.nama]));
    return { lembar, nama, rumah: rumah.size };
}

// ---------- Mengisi berkas bendahara ----------

// Menambah salinan xf berisi warna transfer; xf yang sama dipakai ulang.
function pewarna(xml) {
    const fills = unsur(xml, 'fills')[0], xfs = unsur(xml, 'cellXfs')[0];
    if (!fills || !xfs) throw rusak();
    const isiFill = unsur(fills.isi, 'fill'), daftar = unsur(xfs.isi, 'xf').map(x => xfs.isi.slice(x.awal, x.akhir));
    const jumlahLama = daftar.length, klon = new Map(), a = fills.awalan;
    let idFill = isiFill.findIndex(f => /patternType=["']solid["']/.test(f.isi) && new RegExp(`fgColor[^>]*rgb=["']FF${TRF}["']`, 'i').test(f.isi));
    let fillBaru = '';
    return {
        warnai(s) {
            if (idFill < 0) { idFill = isiFill.length; fillBaru = isian(TRF).replace(/<(\/?)/g, `<$1${a}`); }
            if (klon.has(s)) return klon.get(s);
            const asal = daftar[s] ?? daftar[0], x = unsur(asal, 'xf')[0];
            if (Number(x.atr.fillId) === idFill) return s;
            const buka = setAtribut(setAtribut(x.mentah, 'fillId', idFill), 'applyFill', 1);
            const hasil = `<${x.awalan}xf${buka}${x.buka === x.akhir ? '/>' : `>${x.isi}</${x.awalan}xf>`}`;
            let i = daftar.indexOf(hasil);
            if (i < 0) i = daftar.push(hasil) - 1;
            klon.set(s, i);
            return i;
        },
        xml() {
            const sunting = [];
            const tambah = (w, isi, jumlah) => sunting.push([w.awal, w.akhir, `<${w.awalan}${w === fills ? 'fills' : 'cellXfs'}${setAtribut(w.mentah, 'count', jumlah)}>${w.isi}${isi}</${w.awalan}${w === fills ? 'fills' : 'cellXfs'}>`]);
            if (fillBaru) tambah(fills, fillBaru, isiFill.length + 1);
            if (daftar.length > jumlahLama) tambah(xfs, daftar.slice(jumlahLama).join(''), daftar.length);
            return sunting.length ? ganti(xml, sunting) : null;
        },
    };
}

// Gaya berisian solid jingga/biru = pembayaran transfer. Warna tema/indeks tidak dihitung.
function pembacaTransfer(xml) {
    const daftar = (induk, anak) => { const x = unsur(xml, induk)[0]; return x ? unsur(x.isi, anak) : []; };
    const fills = daftar('fills', 'fill'), xfs = daftar('cellXfs', 'xf');
    return s => {
        const pola = unsur(fills[Number(xfs[s]?.atr.fillId)]?.isi ?? '', 'patternFill')[0];
        const warna = pola?.atr.patternType === 'solid' ? unsur(pola.isi, 'fgColor')[0]?.atr : null;
        return /(FFC000|00B0F0)$/i.test(warna?.rgb ?? '') && !Number(warna.tint ?? 0);
    };
}

function hitungUlang(xml) {
    const calc = unsur(xml, 'calcPr')[0];
    if (calc) {
        const akhiran = calc.buka === calc.akhir ? '/>' : '>';
        return ganti(xml, [[calc.awal, calc.buka, `<${calc.awalan}calcPr${setAtribut(calc.mentah, 'fullCalcOnLoad', 1)}${akhiran}`]]);
    }
    // calcPr harus mendahului unsur-unsur ini menurut skema.
    const dari = Math.max(0, xml.search(/<\/(?:[\w.-]+:)?sheets>/));
    const sesudah = /<\/(?:[\w.-]+:)?workbook>|<(?:[\w.-]+:)?(?:oleSize|customWorkbookViews|pivotCaches|smartTagPr|smartTagTypes|webPublishing|fileRecoveryPr|webPublishObjects|extLst)[\s/>]/g;
    sesudah.lastIndex = dari;
    const m = sesudah.exec(xml);
    if (!m) throw rusak();
    const awalan = /<((?:[\w.-]+:)?)workbook[\s>]/.exec(xml)?.[1] ?? '';
    return ganti(xml, [[m.index, m.index, `<${awalan}calcPr fullCalcOnLoad="1"/>`]]);
}

export async function isiBerkas(bytes, buku) {
    const b = await bukaLembar(bytes, buku.tahun);
    const gabungan = unsur(b.xml, 'mergeCell').map(x => {
        const m = /^([A-Z]+)(\d+):([A-Z]+)(\d+)$/.exec(x.atr.ref);
        return m && { k1: angkaKolom(m[1]), r1: +m[2], k2: angkaKolom(m[3]), r2: +m[4] };
    }).filter(Boolean);
    // Gaya bawaan untuk sel yang belum ada: gaya baris, lalu gaya kolom.
    const kolom = unsur(b.xml, 'col').map(x => x.atr);
    const gayaBawaan = (row, k) => Number((['1', 'true'].includes(row.atr.customFormat) ? row.atr.s : kolom.find(c => k >= +c.min && k <= +c.max)?.style) ?? 0);

    let warna, transferKah, sunting = [], terisi = 0, sama = 0;
    const beda = [], tidakAda = [], ganda = [], belum = [], dimuka = [];
    const bulat = v => Number.isSafeInteger(v) && v > 0;

    for (const h of buku.rumah) {
        const ditulis = x => x && !x.buku_lama && x.terbayar + x.sumbangan > 0;
        const k = kunci(h.blok, h.nomor), tujuan = b.rumah.get(k);
        if (!tujuan || b.ganda.has(k)) {
            if (tujuan) ganda.push(h.kode);
            else if (h.bulan.some(ditulis)) tidakAda.push(h.kode);
            continue;
        }
        const r = tujuan.r, row = b.baris.get(r), tulis = new Map();
        const lihat = kol => {
            const g = gabungan.find(g => r >= g.r1 && r <= g.r2 && kol >= g.k1 && kol <= g.k2);
            const tertutup = g && (g.r1 !== r || g.k1 !== kol);
            const ada = b.baca(tertutup ? b.baris.get(g.r1)?.sel.get(g.k1) : row.sel.get(kol));
            // `polos`: angka/kosong biasa, bukan rumus dan bukan sel gabungan.
            return { ...ada, tertutup, polos: !g && ada.rumus === undefined, sel: huruf(kol) + r };
        };
        const selisih = (m, ada, aplikasi, kolom) => ({
            kode: h.kode, bulan: m + 1, kolom, sel: ada.sel, aplikasi,
            berkas: ada.rumus ? '=' + ada.rumus : ada.nilai ?? (ada.rumus === '' ? 'rumus' : 'sel gabungan'),
        });

        for (let m = 0; m < 12; m++) {
            const x = h.bulan[m], kolIuran = 17 + 2 * m;
            if (ditulis(x)) {
                const calon = [];
                let lain = null;
                for (const [kol, nilai, jenis] of [[kolIuran, x.terbayar, 'iuran'], [kolIuran + 1, x.sumbangan, 'sumbangan']]) {
                    if (!nilai) continue;
                    const ada = lihat(kol);
                    if (ada.rumus !== undefined || ada.tertutup) lain ??= selisih(m, ada, nilai, jenis);
                    else if (ada.nilai === nilai) continue;
                    else if (ada.nilai === null || ada.nilai === 0) calon.push([kol, nilai, jenis]);
                    else lain ??= selisih(m, ada, nilai, jenis);
                }
                // Satu bulan yang berbeda tidak diisi sebagian.
                if (lain) beda.push(lain);
                else if (!calon.length) sama++;
                else {
                    terisi++;
                    for (const [kol, nilai, jenis] of calon) tulis.set(kol, { nilai, transfer: jenis === 'iuran' && x.metode === 'transfer' });
                }
                continue;
            }
            // Uang yang ada di berkas tetapi belum dicatat. Harus ketat: hasilnya bisa menjadi catatan uang.
            const nanti = x === null && periode(buku.tahun, m) > buku.bulan_berjalan;
            const tagihan = x && !x.buku_lama && x.sisa > 0 && !x.pembayaran.length && !h.arsip;
            if (!nanti && !tagihan) continue;
            const iuran = lihat(kolIuran);
            if (iuran.nilai === 0 && iuran.polos) continue;
            if (iuran.nilai === null && (iuran.polos || !iuran.rumus)) continue;
            if (nanti) {
                if (iuran.polos && bulat(iuran.nilai)) dimuka.push({ kode: h.kode, bulan: m + 1, iuran: iuran.nilai, sel: iuran.sel });
                else if (typeof iuran.nilai === 'number') beda.push(selisih(m, iuran, 0, 'iuran'));
                continue;
            }
            if (!iuran.polos || !bulat(iuran.nilai)) { beda.push(selisih(m, iuran, 0, 'iuran')); continue; }
            const sumbangan = lihat(kolIuran + 1), nol = sumbangan.nilai === null || sumbangan.nilai === 0;
            if (!(nol ? sumbangan.rumus === undefined && !sumbangan.tertutup : sumbangan.polos && bulat(sumbangan.nilai))) {
                beda.push(selisih(m, sumbangan, 0, 'sumbangan'));
                continue;
            }
            transferKah ||= pembacaTransfer(await teksBagian(b.entri, b.letakGaya));
            belum.push({
                kode: h.kode, rumah_id: h.id, bulan: m + 1, iuran: iuran.nilai, sumbangan: sumbangan.nilai ?? 0,
                transfer: transferKah(Number(row.sel.get(kolIuran).atr.s ?? 0)), sel: iuran.sel,
            });
        }
        const sisipan = new Map();
        for (const [kol, { nilai, transfer }] of [...tulis].sort((a, c) => a[0] - c[0])) {
            const c = row.sel.get(kol), awalan = c?.awalan ?? row.awalan;
            let s = c ? Number(c.atr.s ?? 0) : gayaBawaan(row, kol);
            if (transfer) s = (warna ||= pewarna(await teksBagian(b.entri, b.letakGaya))).warnai(s);
            const lain = c ? c.mentah.replace(/\s(?:r|s|t|cm|vm)\s*=\s*(?:"[^"]*"|'[^']*')/g, '').trimEnd() : '';
            const baru = `<${awalan}c r="${huruf(kol)}${r}"${s ? ` s="${s}"` : ''}${lain}><${awalan}v>${Math.round(nilai)}</${awalan}v></${awalan}c>`;
            if (c) sunting.push([c.awal, c.akhir, baru]);
            else {
                const berikut = [...row.sel.keys()].filter(n => n > kol).sort((a, c) => a - c)[0];
                const di = berikut ? row.sel.get(berikut).awal : row.tutup;
                sisipan.set(di, (sisipan.get(di) ?? '') + baru);
            }
        }
        if (sisipan.size) {
            // `spans` hanya petunjuk; dibuang agar tidak bertentangan dengan sel sisipan.
            sunting.push([row.awal, row.buka, `<${row.awalan}row${row.mentah.replace(/\sspans\s*=\s*(?:"[^"]*"|'[^']*')/, '')}>`]);
            for (const [di, teks] of sisipan) sunting.push([di, di, teks]);
        }
    }

    const hasil = { terisi, sama, beda, tidakAda, ganda, belum, dimuka };
    if (!terisi) return { data: new Uint8Array(bytes).slice(), ...hasil };
    const ubah = new Map([[b.letak, ganti(b.xml, sunting)], ['xl/workbook.xml', hitungUlang(b.buku)]]);
    const gayaBaru = warna?.xml();
    if (gayaBaru) ubah.set(b.letakGaya, gayaBaru);
    const entri = await Promise.all([...b.entri].map(([nama, e]) => ubah.has(nama) ? entriBaru(e.nama, new TextEncoder().encode(ubah.get(nama)), e) : e));
    return { data: zip(entri), ...hasil };
}

// ---------- Pratinjau ----------

export function gambar(tabel, buku, opsi) {
    const m = model(buku, opsi), dok = tabel.ownerDocument, kol = [];
    for (let k = 2; k <= m.kolom; k++) if (!SEMBUNYI.includes(k)) kol.push(k);
    const lebar = k => Math.round(LEBAR[k - 1] * 6.6 + 5), jumlah = daftar => daftar.reduce((a, k) => a + lebar(k), 42);
    const el = (induk, tag, kelas, teks) => {
        const e = induk.appendChild(dok.createElement(tag));
        if (kelas) e.className = kelas;
        if (teks !== undefined && teks !== '') e.textContent = teks;
        return e;
    };
    const lewat = new Set(), rentang = new Map(), ingat = new Map();
    for (const [r1, k1, r2, k2] of m.merge) {
        for (let r = r1; r <= r2; r++) for (let k = k1; k <= k2; k++) lewat.add(r + '.' + k);
        rentang.set(r1 + '.' + k1, [r2 - r1 + 1, kol.filter(k => k >= k1 && k <= k2).length]);
    }
    const css = (s, r, k) => {
        // Garis bersama hanya digambar sekali agar tidak dobel.
        const g = s.g ? [k === 2 || r > m.akhir + 1 ? s.g[0] : null, s.g[1], r === 3 || r > m.akhir ? s.g[2] : null, s.g[3]] : [];
        const q = JSON.stringify([s, g]);
        if (!ingat.has(q)) ingat.set(q, `font-family:"${s.n}",Arial,sans-serif;${s.b ? 'font-weight:700;' : ''}${s.z > 12 ? 'font-size:17px;' : ''}${s.f ? `background:#${s.f}!important;` : ''}text-align:${s.h || (s.u ? 'right' : 'left')};${s.w ? 'white-space:normal!important;' : ''}${['left', 'right', 'top', 'bottom'].map((t, i) => g[i] ? `border-${t}:${g[i] === MED ? 2 : 1}px solid ${g[i] === MED ? '#444' : '#B9BFCC'};` : '').join('')}`);
        return ingat.get(q);
    };
    tabel.replaceChildren();
    const grup = el(tabel, 'colgroup'), kepala = el(el(tabel, 'thead'), 'tr', 'hh'), badan = el(tabel, 'tbody');
    for (const w of [42, ...kol.map(lebar)]) el(grup, 'col').style.width = w + 'px';
    el(kepala, 'th');
    for (const k of kol) el(kepala, 'th', k === 5 ? 'nm' : '', huruf(k));
    // --atas: jarak baris kepala (3–5) di bawah baris huruf, untuk position:sticky.
    let atas = 0;
    for (let r = 1; r <= m.baris; r++) {
        const tr = el(badan, 'tr', r > 2 && r < 6 ? `hd h${r}` : '');
        tr.style.height = Math.round((m.tinggi[r] || 13) * 1.45) + 'px';
        const kepalaTabel = r >= 3 && r <= 5, tempel = e => { if (kepalaTabel) e.style.setProperty('--atas', atas + 'px'); };
        tempel(el(tr, 'th', 'nr', String(r)));
        for (const k of kol) {
            const x = m.c[huruf(k) + r], q = r + '.' + k, s = rentang.get(q);
            if (lewat.has(q) && !s) continue;
            const v = !x || x.v == null ? '' : typeof x.v === 'number' && x.s.u ? (x.v || (x.f ? 0 : '')).toLocaleString('id-ID') : String(x.v);
            const rumah = opsi?.kode && k === 5 && r >= m.awal ? buku.rumah[r - m.awal] : null;
            const td = el(tr, 'td', k === 5 ? 'nm' : '', rumah ? '' : v);
            if (rumah) {
                el(td, 'b', '', rumah.kode);
                if (v) td.appendChild(dok.createTextNode(' ' + v));
            }
            if (x) td.style.cssText = css(x.s, r, k);
            tempel(td);
            if (s?.[0] > 1) td.rowSpan = s[0];
            if (s?.[1] > 1) td.colSpan = s[1];
        }
        if (kepalaTabel) atas += Math.round(m.tinggi[r] * 1.45);
    }
    return { lebar: jumlah(kol), kolomBulan: jumlah(kol.filter(k => k < 15 + 2 * m.bulanIni)), beku: 42 + lebar(5) };
}
