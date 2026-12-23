// Pembuat elemen kecil. Teks selalu masuk sebagai simpul teks, jadi nama warga tidak pernah dibaca sebagai HTML.
const PROPERTI = new Set(['value', 'checked', 'disabled', 'indeterminate', 'hidden', 'max', 'min']);

export function el(tag, sifat, ...anak) {
    const [nama, ...kelas] = tag.split('.'), e = document.createElement(nama || 'div');
    if (kelas.length) e.className = kelas.join(' ');
    for (const [k, v] of Object.entries(sifat ?? {})) {
        if (v === undefined || v === null || (v === false && !k.startsWith('aria-'))) { if (PROPERTI.has(k) && v === false) e[k] = false; continue; }
        if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
        else if (k === 'gaya') for (const [p, q] of Object.entries(v)) e.style.setProperty(p, q);
        else if (PROPERTI.has(k)) e[k] = v;
        else if (k === 'kelas') e.classList.add(...v.split(' ').filter(Boolean));
        else e.setAttribute(k, v === true && !k.startsWith('aria-') ? '' : v);
    }
    e.append(...anak.flat(Infinity).filter(x => x !== null && x !== undefined && x !== false && x !== '').map(x => x instanceof Node ? x : String(x)));
    return e;
}

const IKON = {
    cari: '<circle cx="9" cy="9" r="6"/><path d="m14 14 4 4"/>', kanan: '<path d="m7.500 4 6 6-6 6"/>', tutup: '<path d="m4 4 12 12M16 4 4 16"/>',
    centang: '<path d="m4 10.500 4 4L16.500 6"/>', kunci: '<rect x="4" y="9" width="12" height="9" rx="2"/><path d="M7 9V6a3 3 0 0 1 6 0v3"/>',
    unduh: '<path d="M10 3v10m-4-4 4 4 4-4M4 17h12"/>', berkas: '<path d="M10 14V4m-4 4 4-4 4 4M4 17h12"/>',
};
/** Hanya gambar tetap dari berkas ini. */
export function ikon(nama, ukuran = 20) {
    const t = document.createElement('template');
    t.innerHTML = `<svg width="${ukuran}" height="${ukuran}" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IKON[nama]}</svg>`;
    return t.content.firstChild;
}
const BENTUK = [['M1 21 18 5l17 16z', 'M5 21h26v31H5z'], ['M0 21 7 9h22l7 12z', 'M4 21h28v31H4z'], ['M1 21 12 7h4V3h5v4h4l10 14z', 'M5 21h26v31H5z']];
export function gambarRumah(nomor, rupa) {
    const t = document.createElement('template'), [atap, dinding] = BENTUK[rupa % 3];
    t.innerHTML = `<svg viewBox="0 0 36 52" aria-hidden="true"><path class="w" d="${dinding}"/><path class="a" d="${atap}"/><text x="18" y="41"></text></svg>`;
    t.content.querySelector('text').textContent = nomor;
    return t.content.firstChild;
}

/** Menggambar ulang tanpa menghilangkan fokus: elemen bertanda data-f yang sama difokuskan lagi. */
export function ganti(tempat, ...isi) {
    const f = tempat.contains(document.activeElement) ? document.activeElement.dataset.f : null;
    tempat.replaceChildren(...isi.flat(Infinity).filter(Boolean));
    if (f) tempat.querySelector(`[data-f="${CSS.escape(f)}"]`)?.focus({ preventScroll: true });
}

/** Kotak uang: titik ribuan muncul selagi mengetik dan kursor tetap di tempatnya. */
export function rapikanUang(e, format) {
    const kanan = e.value.slice(e.selectionStart).replace(/\D/g, '').length;
    e.value = format(e.value);
    let p = e.value.length;
    for (let n = 0; p > 0 && n < kanan; p--) if (/\d/.test(e.value[p - 1])) n++;
    e.setSelectionRange(p, p);
}
