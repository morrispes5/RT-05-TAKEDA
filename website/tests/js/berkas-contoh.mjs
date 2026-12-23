// Buku kerja bendahara tiruan untuk uji mesin Excel. Semua nama dan nomor karangan.
import { deflateRawSync, inflateRawSync, crc32 } from 'node:zlib';

export const huruf = i => { let s = ''; for (; i > 0; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + (i - 1) % 26) + s; return s; };

// Zip dibuat sendiri (bukan memakai kode yang diuji). `deskriptor`: nama entri yang memakai bit 3.
export function bungkus(bagian, { deskriptor = [], simpan = [] } = {}) {
    const lokal = [], pusat = [];
    let pos = 0;
    for (const [nama, isi] of bagian) {
        const asli = Buffer.from(isi), metode = simpan.includes(nama) ? 0 : 8, data = metode ? deflateRawSync(asli, { level: 9 }) : asli;
        const pakai = deskriptor.includes(nama), n = Buffer.from(nama), a = Buffer.alloc(30), p = Buffer.alloc(46), crc = crc32(asli);
        a.writeUInt32LE(0x04034b50, 0); a.writeUInt16LE(20, 4); a.writeUInt16LE(pakai ? 8 : 0, 6); a.writeUInt16LE(metode, 8);
        if (!pakai) { a.writeUInt32LE(crc, 14); a.writeUInt32LE(data.length, 18); a.writeUInt32LE(asli.length, 22); }
        a.writeUInt16LE(n.length, 26);
        const d = Buffer.alloc(pakai ? 16 : 0);
        if (pakai) { d.writeUInt32LE(0x08074b50, 0); d.writeUInt32LE(crc, 4); d.writeUInt32LE(data.length, 8); d.writeUInt32LE(asli.length, 12); }
        p.writeUInt32LE(0x02014b50, 0); p.writeUInt16LE(20, 4); p.writeUInt16LE(20, 6); p.writeUInt16LE(pakai ? 8 : 0, 8); p.writeUInt16LE(metode, 10);
        p.writeUInt32LE(crc, 16); p.writeUInt32LE(data.length, 20); p.writeUInt32LE(asli.length, 24); p.writeUInt16LE(n.length, 28); p.writeUInt32LE(pos, 42);
        lokal.push(a, n, data, d); pusat.push(p, n);
        pos += 30 + n.length + data.length + d.length;
    }
    const cd = Buffer.concat(pusat), e = Buffer.alloc(22);
    e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(bagian.length, 8); e.writeUInt16LE(bagian.length, 10); e.writeUInt32LE(cd.length, 12); e.writeUInt32LE(pos, 16);
    return new Uint8Array(Buffer.concat([...lokal, cd, e]));
}

// Membaca zip: Map nama → {mentah (byte terkompresi), isi, crc, metode}. CRC diperiksa dengan zlib.
export function buka(bytes) {
    const b = Buffer.from(bytes), e = b.lastIndexOf(Buffer.from([80, 75, 5, 6])), hasil = new Map();
    let o = b.readUInt32LE(e + 16);
    for (let i = 0; i < b.readUInt16LE(e + 10); i++) {
        const metode = b.readUInt16LE(o + 10), crc = b.readUInt32LE(o + 16), kompres = b.readUInt32LE(o + 20), pn = b.readUInt16LE(o + 28), l = b.readUInt32LE(o + 42);
        const nama = b.toString('utf8', o + 46, o + 46 + pn), mulai = l + 30 + b.readUInt16LE(l + 26) + b.readUInt16LE(l + 28);
        const mentah = b.subarray(mulai, mulai + kompres), isi = metode ? inflateRawSync(mentah) : mentah;
        if (crc32(isi) !== crc) throw new Error('CRC salah: ' + nama);
        hasil.set(nama, { mentah, isi, crc, metode, teks: isi.toString('utf8') });
        o += 46 + pn + b.readUInt16LE(o + 30) + b.readUInt16LE(o + 32);
    }
    return hasil;
}

// Pemeriksa XML ketat: tag seimbang, atribut berkutip dan unik, entitas sah, tanpa karakter terlarang.
export function periksaXml(xml) {
    const sisa = xml.replace(/^<\?xml[^>]*\?>\s*/, ''), tumpuk = [], token = /<[^<>]*(?:(?:"[^"<]*"|'[^'<]*')[^<>]*)*>|[^<]+/gy;
    const entitas = s => { if (/&(?!(amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)/.test(s)) throw new Error('entitas rusak: ' + s.slice(0, 80)); };
    if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/.test(xml)) throw new Error('karakter terlarang');
    let m, akhir = 0, akar = 0;
    while ((m = token.exec(sisa))) {
        akhir = token.lastIndex;
        const t = m[0];
        if (t[0] !== '<') { entitas(t); if (!tumpuk.length && t.trim()) throw new Error('teks di luar akar'); continue; }
        if (t.startsWith('</')) { const n = t.slice(2, -1).trim(); if (tumpuk.pop() !== n) throw new Error('tag penutup salah: ' + t); continue; }
        const buka = /^<([A-Za-z_][\w.:-]*)((?:\s+[A-Za-z_][\w.:-]*\s*=\s*(?:"[^"<]*"|'[^'<]*'))*)\s*(\/?)>$/.exec(t);
        if (!buka) throw new Error('tag rusak: ' + t.slice(0, 120));
        const nama = [...buka[2].matchAll(/([\w.:-]+)\s*=\s*("[^"]*"|'[^']*')/g)].map(a => (entitas(a[2]), a[1]));
        if (new Set(nama).size !== nama.length) throw new Error('atribut ganda: ' + t);
        if (!tumpuk.length && ++akar > 1) throw new Error('akar ganda');
        if (!buka[3]) tumpuk.push(buka[1]);
    }
    if (akhir !== sisa.length || tumpuk.length || akar !== 1) throw new Error('XML tidak utuh');
}

const K = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const NS = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"';
const R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * rumah: [{blok, nomor, nama, sel: {kolom: angka|teks|{f, v}|null}, tanpaSel: [kolom]}]
 * Sel bulan yang tidak disebut ditulis kosong bergaya (s=2). Baris rumah mulai dari 6.
 */
export function bukuKerja(rumah, { tahun = 2026, judulBulan, gabung = [], calcPr = '<calcPr calcId="191029"/>', namaLembar = `Iuran ${tahun} ` } = {}) {
    const teks = [], nomorTeks = t => { let i = teks.indexOf(t); if (i < 0) i = teks.push(t) - 1; return i; };
    const sel = (ref, v, s) => {
        const g = ` r="${ref}" s="${s}"`;
        if (v === null || v === undefined) return `<c${g}/>`;
        if (typeof v === 'number') return `<c${g}><v>${v}</v></c>`;
        if (typeof v === 'object') return v.shared !== undefined ? `<c${g}><f t="shared" si="0"${v.ref ? ` ref="${v.ref}"` : ''}>${v.shared}</f><v>${v.v}</v></c>` : `<c${g}${typeof v.v === 'string' ? ' t="str"' : ''}><f>${esc(v.f)}</f><v>${v.v}</v></c>`;
        return `<c${g} t="s"><v>${nomorTeks(v)}</v></c>`;
    };
    const baris = (r, isi, atr = '') => `<row r="${r}" spans="2:43"${atr}>${Object.entries(isi).map(([k, [v, s]]) => sel(huruf(+k) + r, v, s ?? 1)).join('')}</row>`;
    const bulan = judulBulan ?? ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
    const rows = [
        baris(1, { 2: ['REKAP <IURAN> & "SUMBANGAN"'] }),
        baris(4, Object.fromEntries(bulan.map((b, m) => [17 + 2 * m, [b]]))),
        baris(5, Object.fromEntries(bulan.flatMap((_, m) => [[17 + 2 * m, ['Iuran']], [18 + 2 * m, ['Sumbangan']]]))),
        ...rumah.map((h, i) => {
            const r = 6 + i, isi = { 2: [i + 1], 3: ['3174000000000001'], 4: ['3174000000000002'], 5: [h.nama ?? null], 6: [h.jalan ?? 'Mawar 8'], 7: [h.blok], 8: ['/'], 9: [h.nomor] };
            for (let k = 17; k <= 40; k++) if (!h.tanpaSel?.includes(k)) isi[k] = [h.sel?.[k] ?? null, 2];
            isi[41] = [i === 0 ? { shared: `SUM(Q${r},S${r})`, ref: `AO6:AO${5 + rumah.length}`, v: 0 } : { shared: '', v: 0 }];
            isi[43] = [{ f: `IF(AO${r}>0,"AKTIF","-")`, v: 'AKTIF' }];
            return baris(r, isi, h.atr ?? '');
        }),
        baris(6 + rumah.length, { 6: ['TOTAL'], 17: [{ f: `SUM(Q6:Q${5 + rumah.length})`, v: 0 }] }),
        baris(8 + rumah.length, { 2: ['KET :'], 7: ['Z'], 9: [99] }),
    ];
    const lembar = `${K}<worksheet ${NS} xmlns:r="${R}"><dimension ref="B1:AQ${8 + rumah.length}"/><cols><col min="17" max="40" width="11" style="3" customWidth="1"/></cols><sheetData>${rows.join('')}</sheetData>`
        + (gabung.length ? `<mergeCells count="${gabung.length}">${gabung.map(g => `<mergeCell ref="${g}"/>`).join('')}</mergeCells>` : '') + '<legacyDrawing r:id="rId1"/></worksheet>';
    const xf = (fill, fmt = 0) => `<xf numFmtId="${fmt}" fontId="0" fillId="${fill}" borderId="0" xfId="0" applyFill="1"><alignment horizontal="right"/></xf>`;
    const gaya = `${K}<styleSheet ${NS}><fonts count="1"><font><sz val="10"/><name val="Arial"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFF0000"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>${xf(0)}${xf(2, 3)}${xf(0, 3)}</cellXfs></styleSheet>`;
    // Teks kaya dan entitas di sharedStrings.
    const si = t => t.startsWith('~') ? `<si><r><rPr><b/></rPr><t>${esc(t.slice(1, 4))}</t></r><r><t xml:space="preserve">${esc(t.slice(4))}</t></r><rPh sb="0" eb="1"><t>abaikan</t></rPh></si>` : `<si><t>${esc(t)}</t></si>`;
    const bagian = [
        ['[Content_Types].xml', `${K}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="xml" ContentType="application/xml"/></Types>`],
        ['xl/workbook.xml', `${K}<workbook ${NS} xmlns:r="${R}"><workbookPr/><sheets><sheet name="KAS" sheetId="1" r:id="rId1"/><sheet name="${namaLembar}" sheetId="2" r:id="rId2"/></sheets><definedNames><definedName name="x">KAS!$A$1</definedName></definedNames>${calcPr}<extLst/></workbook>`],
        ['xl/_rels/workbook.xml.rels', `${K}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${R}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Target="/xl/worksheets/sheet4.xml" Type="${R}/worksheet" Id="rId2"/><Relationship Id="rId3" Type="${R}/styles" Target="styles.xml"/><Relationship Id="rId4" Type="${R}/sharedStrings" Target="sharedStrings.xml"/></Relationships>`],
        ['xl/worksheets/sheet1.xml', `${K}<worksheet ${NS}><sheetData><row r="1"><c r="A1"><v>1</v></c></row></sheetData></worksheet>`],
        ['xl/worksheets/sheet4.xml', lembar],
        ['xl/styles.xml', gaya],
        ['xl/sharedStrings.xml', `${K}<sst ${NS} count="${teks.length}" uniqueCount="${teks.length}">${teks.map(si).join('')}</sst>`],
        ['xl/calcChain.xml', `${K}<calcChain ${NS}><c r="AO6" i="2"/></calcChain>`],
        ['xl/media/image1.png', Buffer.from(Array.from({ length: 4000 }, (_, i) => (i * 7919 + (i >> 3)) % 256))],
        ['xl/comments1.xml', `${K}<comments ${NS}><authors><author>Bendahara</author></authors><commentList/></comments>`],
    ];
    return bungkus(bagian, { deskriptor: ['xl/media/image1.png', 'xl/worksheets/sheet4.xml'], simpan: ['xl/comments1.xml'] });
}
