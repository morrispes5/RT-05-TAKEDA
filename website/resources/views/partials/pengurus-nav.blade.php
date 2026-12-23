{{-- Menu area pengurus, dipakai CMS dan tab Iuran (ADR64). Iuran baru tampil setelah sesi terbukti pengurus, sama seperti Air Bersih. --}}
@php($server = filled(config('services.rt05_content.api')))
<aside class="cms-sidebar">
<div class="cms-brand-row"><a class="brand" href="/pengurus"><img src="/images/logo/rt05-mark.svg" width="44" height="44" alt=""><span>RT 05 Takeda<small>Area Pengurus</small></span></a><button class="menu-toggle" type="button" data-menu-toggle aria-expanded="false" aria-controls="pengurus-navigation">Menu <x-ikon nama="menu" /></button></div>
<nav id="pengurus-navigation" class="cms-nav" aria-label="Navigasi Pengurus" data-menu>
@foreach(['ringkasan' => ['Ringkasan', 'rumah', '/pengurus'], 'artikel' => ['Artikel', 'buku', '/pengurus/artikel'], 'dokumentasi' => ['Dokumentasi', 'foto', '/pengurus/dokumentasi'], 'profil' => ['Profil RT05', 'warga', '/pengurus/profil'], 'iuran' => ['Iuran', 'iuran', '/pengurus/iuran']] as $key => [$label, $icon, $href])
<a href="{{ $href }}" @if($screen === $key || str_starts_with($screen, $key.'/')) aria-current="page" @endif @if($key === 'iuran' && $server && $screen !== 'iuran') data-khusus-pengurus hidden @endif><x-ikon :nama="$icon" />{{ $label }}</a>
@endforeach
{{-- ADR41: Air Bersih KSM aplikasi terpisah (login sendiri). Hanya untuk pengurus: tidak dirender di pratinjau tanpa login,
     dan di mode server baru tampil setelah sesi terbukti peran pengurus (cms-preview.js signedIn). --}}
@if($server)
<a href="{{ config('services.air_bersih_ksm.url') }}" target="_blank" rel="noopener" data-air-bersih-ksm data-khusus-pengurus hidden><img src="/images/logo/air-bersih-ksm.png" width="24" height="24" alt="">Air Bersih KSM<span class="sr-only"> (aplikasi terpisah, tab baru)</span></a>
@endif
<a class="cms-return" href="/"><x-ikon nama="panah" />Lihat website</a>
</nav>
@if($screen === 'iuran')
@elseif($server)
<div class="cms-sidebar-note"><span class="preview-label">Pengurus</span><p>Draf tersimpan di server dan baru tampil di website setelah diterbitkan.</p></div>
@else
<div class="cms-sidebar-note"><span class="preview-label">Pratinjau</span><p>Coba menulis dan menyusun album. Draf hanya disimpan di browser ini.</p><a href="/pengurus/masuk">Tentang akses pengurus</a></div>
@endif
</aside>
