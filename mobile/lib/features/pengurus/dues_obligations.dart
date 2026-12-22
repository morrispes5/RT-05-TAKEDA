import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../app/theme.dart';
import '../../core/api.dart';
import '../../core/format.dart';
import '../../core/models.dart';
import '../../core/widgets.dart';
import 'dues_admin.dart';
import 'house_finance.dart';

final duesObligationsProvider = FutureProvider.autoDispose<Json>((ref) async => Json.from(await accountApi(ref).get('/admin/dues-obligations') as Map));

/// Pencarian lokal: kode rumah, alamat, atau nama kepala keluarga; [mode] null = semua.
List<Json> filterObligations(List<Json> rows, String query, String? mode) {
  final q = query.trim().toLowerCase();
  return [
    for (final r in rows)
      if ((mode == null || r['mode'] == mode) && (q.isEmpty || '${r['kode_rumah']} ${r['alamat']} ${r['kepala'] ?? ''}'.toLowerCase().contains(q))) r,
  ];
}

/// Lainnya → Iuran wajib (ADR63): satu daftar nominal wajib semua rumah. Rumah tanpa nominal khusus mengikuti tarif umum,
/// sehingga kenaikan tarif cukup diubah sekali.
class DuesObligationsPage extends ConsumerStatefulWidget {
  const DuesObligationsPage({super.key});
  @override
  ConsumerState<DuesObligationsPage> createState() => _DuesObligationsPageState();
}

class _DuesObligationsPageState extends ConsumerState<DuesObligationsPage> {
  String _query = '';
  String? _mode;

  Future<void> _open(Widget page) async {
    await Navigator.push(context, MaterialPageRoute(builder: (_) => page));
    if (mounted) ref.invalidate(duesObligationsProvider);
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Iuran wajib')),
    body: RefreshIndicator(
      onRefresh: () async => ref.invalidate(duesObligationsProvider),
      child: AsyncView(
        value: ref.watch(duesObligationsProvider),
        onRetry: () => ref.invalidate(duesObligationsProvider),
        builder: (d) {
          final all = (d['rumah'] as List).cast<Map>().map(Json.from).toList();
          final rows = filterObligations(all, _query, _mode);
          final special = all.where((r) => r['mode'] == 'khusus').length;
          return ListView.builder(
            padding: const EdgeInsets.all(16),
            itemCount: rows.length + 1,
            itemBuilder: (_, i) => i == 0 ? _header(d, all.length, special, rows.isEmpty) : _row(rows[i - 1], d['tarif_umum'] as int),
          );
        },
      ),
    ),
  );

  Widget _header(Json d, int total, int special, bool empty) {
    final next = d['tarif_umum_berikutnya'] as Map?;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        SectionCard(
          title: 'Tarif umum',
          trailing: TextButton(onPressed: () => _open(const DuesRatesPage()), child: const Text('Ubah')),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('${rupiah(d['tarif_umum'] as num)} per bulan', style: Theme.of(context).textTheme.titleLarge),
              Text('Dipakai ${total - special} rumah. Kalau diubah, semuanya ikut. $special rumah punya nominal khusus dan tidak ikut berubah.'),
              if (next != null) Text('Menjadi ${rupiah(next['nominal'] as num)} mulai ${periode('${next['mulai_periode']}')}.'),
            ],
          ),
        ),
        const SizedBox(height: 8),
        const Text('Bayar kurang dari iuran wajib menjadi tunggakan. Kelebihannya menjadi sumbangan.', style: TextStyle(color: Brand.muted, height: 1.4)),
        const SizedBox(height: 12),
        TextField(
          key: const ValueKey('iuran-wajib-cari'),
          decoration: const InputDecoration(labelText: 'Cari kode rumah, alamat, atau nama', prefixIcon: Icon(Icons.search)),
          onChanged: (v) => setState(() => _query = v),
        ),
        const SizedBox(height: 8),
        Wrap(
          spacing: 8,
          children: [
            for (final (label, mode) in [('Semua ($total)', null), ('Khusus ($special)', 'khusus'), ('Tarif umum (${total - special})', 'umum')])
              ChoiceChip(label: Text(label), selected: _mode == mode, onSelected: (_) => setState(() => _mode = mode)),
          ],
        ),
        const SizedBox(height: 8),
        if (empty) const EmptyState(icon: Icons.home_outlined, title: 'Tidak ada rumah', message: 'Ubah kata pencarian atau pilihan di atas.'),
      ],
    );
  }

  Widget _row(Json r, int common) {
    final next = r['berikutnya'] as Map?;
    return Card(
      key: ValueKey('iuran-wajib-${r['kode_rumah']}'),
      margin: const EdgeInsets.only(bottom: 6),
      child: ListTile(
        title: Text('${r['kode_rumah']} • ${rupiah(r['nominal'] as num)}', style: const TextStyle(fontWeight: FontWeight.w700)),
        subtitle: Text(
          [
            r['kepala'] ?? r['alamat'],
            if (r['mode'] == 'khusus') 'Khusus: ${r['alasan']}' else 'Ikut tarif umum',
            if (r['tagihan_aktif'] != true) 'Tidak ditagih',
            if (next != null) '${next['mode'] == 'umum' ? 'Ikut tarif umum' : rupiah(next['nominal'] as num)} mulai ${periode('${next['mulai_periode']}')}',
          ].join('\n'),
        ),
        trailing: const Icon(Icons.edit_outlined),
        onTap: () => _open(FinanceRatePage(house: {'id': r['rumah_id'], 'kode_rumah': r['kode_rumah']}, nominal: r['nominal'] as int, common: common)),
      ),
    );
  }
}
