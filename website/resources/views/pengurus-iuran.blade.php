@extends('layouts.app')
@section('title', 'Iuran — Pengurus RT 05 Takeda')
@section('body_class', 'cms-body iuran-body')
@section('management', 'true')
@section('content')
@php($server = filled(config('services.rt05_content.api')))
<div class="cms-layout">
@include('partials.pengurus-nav')
<main id="konten" tabindex="-1" class="iuran" data-iuran data-mode="{{ $server ? 'server' : 'demo' }}">
<div class="pita"><div class="muat atas">
<nav aria-label="Bagian iuran"><a href="#catat" data-hal="catat">Catat</a><a href="#excel" data-hal="excel">Excel</a><a href="#tutup" data-hal="tutup">Tutup buku</a></nav>
@unless($server)<span class="contoh">Contoh, tidak tersimpan</span>@endunless
<div class="akun"><span data-tahun></span><span data-akun></span></div>
</div></div>
<div data-isi><div class="pita"><div class="muat"><div class="kepala"><h1>Iuran</h1></div></div></div><div class="muat tutup"><p role="status">Membuka buku…</p><noscript><p>Aktifkan JavaScript untuk membuka iuran.</p></noscript></div></div>
<div class="kabar" hidden><div data-kabar role="status"></div><div data-gagal role="alert"></div></div>
<section class="saku" data-saku aria-label="Simpan pembayaran" hidden></section>
</main>
</div>
@endsection
