import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:rt05_takeda/app/config.dart';
import 'package:rt05_takeda/app/theme.dart';
import 'package:rt05_takeda/core/format.dart';
import 'package:rt05_takeda/core/health.dart';
import 'package:rt05_takeda/core/models.dart';
import 'package:rt05_takeda/core/session.dart';
import 'package:rt05_takeda/features/pengurus/dues_admin.dart';
import 'package:rt05_takeda/features/pengurus/dues_obligations.dart';

import 'support/app_harness.dart';
import 'support/fakes.dart';

/// ADR63: daftar iuran wajib semua rumah. Data sintetis mengikuti DuesObligationsEnvelope.
Json _row(String code, {String mode = 'umum', int nominal = 75000, String? kepala, String? alasan, Map<String, dynamic>? berikutnya}) => {
  'rumah_id': 'id-$code',
  'kode_rumah': code,
  'alamat': 'Jalan Sintetis $code',
  'tagihan_aktif': true,
  'kepala': kepala,
  'mode': mode,
  'nominal': nominal,
  'alasan': alasan,
  'berikutnya': berikutnya,
};

final _rows = [
  _row('Z1-1', kepala: 'Warga Contoh'),
  _row('Z1-2', mode: 'khusus', nominal: 25000, alasan: 'Rumah kedua'),
  _row('Z1-3', berikutnya: {'mode': 'khusus', 'nominal': 85000, 'mulai_periode': '2027-01'}),
];

Future<List<Json>> _pump(WidgetTester tester) async {
  final posts = <Json>[];
  final c = ProviderContainer(
    overrides: [
      appConfigProvider.overrideWithValue(AppConfig.parse(flavor: 'staging', apiBaseUrl: 'https://api.example.test')),
      tokenStorageProvider.overrideWithValue(MemoryTokenStorage()),
      httpAdapterProvider.overrideWithValue(
        FakeAdapter((o) {
          if (o.method == 'POST') {
            posts.add({'path': o.path, ...Json.from(o.data is String ? jsonDecode(o.data as String) as Map : o.data as Map)});
            return jsonBody(201, {
              'data': {'id': 'baru'},
            });
          }
          return jsonBody(200, {
            'data': {'periode': '2026-12', 'tarif_umum': 75000, 'tarif_umum_berikutnya': null, 'rumah': _rows},
          });
        }),
      ),
    ],
  );
  addTearDown(c.dispose);
  await c.read(sessionProvider.notifier).signIn('synthetic', Akun({...akunJson(peran: 'pengurus'), 'versi_keuangan': 2}));
  await tester.pumpWidget(
    UncontrolledProviderScope(
      container: c,
      child: MaterialApp(theme: buildTheme(), home: const DuesObligationsPage()),
    ),
  );
  await tester.pumpAndSettle();
  return posts;
}

Future<void> _tap(WidgetTester tester, Finder finder) async {
  // Tombol simpan berputar selama dialog konfirmasi terbuka, jadi tidak memakai pumpAndSettle.
  await tester.ensureVisible(finder);
  await tester.pump(const Duration(milliseconds: 300));
  await tester.tap(finder);
  for (var i = 0; i < 8; i++) {
    await tester.pump(const Duration(milliseconds: 100));
  }
}

void main() {
  test('pencarian memakai kode, alamat, nama; pilihan memakai mode', () {
    expect(filterObligations(_rows, 'contoh', null).single['kode_rumah'], 'Z1-1');
    expect(filterObligations(_rows, 'z1-2', null).single['nominal'], 25000);
    expect(filterObligations(_rows, '', 'khusus'), hasLength(1));
    expect(filterObligations(_rows, '', 'umum'), hasLength(2));
    expect(filterObligations(_rows, 'tidak ada', null), isEmpty);
  });

  testWidgets('daftar menampilkan nominal wajib, alasan khusus, dan perubahan bulan depan', (tester) async {
    useCompactScreen(tester, height: 1400);
    await _pump(tester);
    expect(find.textContaining('Dipakai 2 rumah'), findsOneWidget);
    expect(find.text('Z1-2 • Rp25.000'), findsOneWidget);
    expect(find.textContaining('Khusus: Rumah kedua'), findsOneWidget);
    expect(find.textContaining('Rp85.000 mulai Januari 2027'), findsOneWidget);
    await _tap(tester, find.text('Khusus (1)'));
    expect(find.text('Z1-1 • Rp75.000'), findsNothing);
    expect(find.text('Z1-2 • Rp25.000'), findsOneWidget);
  });

  testWidgets('ketuk rumah: bulan depan terpilih, alasan cepat, nominal terkirim', (tester) async {
    useCompactScreen(tester, height: 1400);
    final posts = await _pump(tester);
    await _tap(tester, find.text('Z1-1 • Rp75.000'));
    final next = ratePeriods(currentPeriod(DateTime.now().toUtc())).first;
    expect(find.text('Iuran wajib Z1-1'), findsOneWidget);
    expect(find.text(periode(next)), findsOneWidget);
    await tester.enterText(find.byType(TextField).first, '50000');
    await _tap(tester, find.text('Kesepakatan dengan pengurus'));
    await _tap(tester, find.text('Simpan tarif'));
    expect(find.textContaining('Rp50.000 mulai'), findsOneWidget);
    await _tap(tester, find.text('Simpan'));
    expect(posts.single, containsPair('nominal', 50000));
    expect(posts.single, containsPair('mulai_periode', next));
    expect(posts.single, containsPair('alasan', 'Kesepakatan dengan pengurus'));
    expect(posts.single['path'], endsWith('/admin/houses/id-Z1-1/dues-rates'));
    expect(find.byType(DuesObligationsPage), findsOneWidget);
  });

  testWidgets('nominal sama dengan tarif umum disimpan sebagai ikut tarif umum agar ikut naik', (tester) async {
    useCompactScreen(tester, height: 1400);
    final posts = await _pump(tester);
    await _tap(tester, find.text('Z1-2 • Rp25.000'));
    await tester.enterText(find.byType(TextField).first, '75000');
    await _tap(tester, find.text('Kesepakatan dengan pengurus'));
    await _tap(tester, find.text('Simpan tarif'));
    expect(find.textContaining('Mengikuti tarif umum mulai'), findsOneWidget);
    await _tap(tester, find.text('Simpan'));
    expect(posts.single['nominal'], isNull);
  });

  testWidgets('muat di layar kecil dengan huruf besar', (tester) async {
    useCompactScreen(tester, width: 320, height: 760, textScale: 2);
    await _pump(tester);
    expect(tester.takeException(), isNull);
  });
}
