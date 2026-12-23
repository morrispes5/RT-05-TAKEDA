@extends('layouts.app')
@section('title', 'Area Pengurus — RT 05 Takeda')
@section('body_class', 'cms-body')
@section('management', 'true')
@section('content')
@php($server = filled(config('services.rt05_content.api')))
@php($titles = ['ringkasan' => 'Cerita Takeda, dalam satu tempat.', 'masuk' => 'Ruang untuk pengurus.', 'artikel' => 'Bacaan untuk warga.', 'artikel/editor' => 'Tulis sebuah bacaan.', 'dokumentasi' => 'Momen yang kita simpan.', 'dokumentasi/editor' => 'Susun cerita dalam foto.', 'profil' => 'Profil RT05.', 'pratinjau' => 'Pratinjau konten.'])
<div class="cms-layout">
@include('partials.pengurus-nav')
<div class="cms-workspace">
<header class="cms-topbar"><span>Artikel & dokumentasi</span>@if($server)<div class="cms-account" data-cms-account></div>@endif<a href="/">Kembali ke website <x-ikon nama="panah" /></a></header>
<main id="konten" tabindex="-1" class="cms-main" data-cms="{{ $screen }}" data-cms-mode="{{ $server ? 'server' : 'demo' }}">
@unless($server)
<div class="cms-notice"><span class="preview-label">Pratinjau</span><p>Perubahanmu tersimpan di perangkat ini dan tidak mengubah website publik.</p></div>
@endunless
<header class="cms-heading"><div><h1 data-cms-heading>{{ $titles[$screen] }}</h1><p data-cms-subtitle>Kelola bacaan dan foto kegiatan dengan langkah yang sederhana.</p></div><div data-cms-actions></div></header>
<div data-cms-content><p role="status">Menyiapkan ruang konten…</p></div>
<noscript><div class="cms-panel"><p>Aktifkan JavaScript untuk {{ $server ? 'membuka editor' : 'mencoba editor' }}. Halaman publik tetap bisa dibaca tanpa editor.</p><a href="/">Kembali ke website</a></div></noscript>
<p class="cms-footnote">RT 05 RW 07 Taman Kedaung. {{ $server ? 'Hanya pengurus aktif yang dapat masuk dan menerbitkan konten.' : 'Pratinjau ini tidak menyediakan login atau publikasi online.' }}</p>
</main>
</div>
</div>
@unless($server)
<script type="application/json" id="cms-seeds">{!! json_encode(['articles' => array_map(fn ($a) => array_merge($a, ['id' => 'article-'.$a['slug'], 'status' => 'example']), $articles), 'albums' => array_map(fn ($a) => array_merge($a, ['status' => 'example']), $albums)], JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_UNESCAPED_UNICODE) !!}</script>
@endunless
@endsection
