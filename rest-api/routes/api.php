<?php

use App\Domain\Content\Contents;
use App\Http\Controllers\ActivityProposalController;
use App\Http\Controllers\Admin\AgeStatsController;
use App\Http\Controllers\Admin\OperationsController;
use App\Http\Controllers\Admin\ResidentsController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\CommunityController;
use App\Http\Controllers\ContentController;
use App\Http\Controllers\DeviceController;
use App\Http\Controllers\DuesBookController;
use App\Http\Controllers\DuesConfirmationController;
use App\Http\Controllers\EmergencyController;
use App\Http\Controllers\FinanceController;
use App\Http\Controllers\FinanceReportController;
use App\Http\Controllers\FlexibleFinanceController;
use App\Http\Controllers\HouseholdController;
use App\Http\Controllers\ReportsController;
use App\Http\Controllers\ServiceInfoController;
use App\Http\Controllers\SettingsController;
use Illuminate\Support\Facades\Route;

/*
| API v1, prefix /api/v1. Setiap route wajib tercantum di docs/openapi.yaml (x-status: implemented);
| OpenApiContractTest memeriksa kesesuaiannya. Middleware:
|   auth:sanctum + akun           → akun aktif
|   auth:sanctum + akun:menunggu  → akun aktif atau menunggu persetujuan
|   auth:sanctum + akun:pengurus  → pengurus aktif (semua pengurus setara)
| Tidak ada endpoint pembayaran online, checkout, QRIS, atau webhook pembayaran.
*/

Route::get('/', ServiceInfoController::class)->name('api.v1.info');

// Konten publik M13: hanya snapshot terbit, tanpa akun.
Route::middleware('throttle:120,1')->prefix('public')->group(function () {
    foreach (array_keys(Contents::TYPES) as $type) {
        Route::get($type, [ContentController::class, 'publicIndex'])->defaults('type', $type);
        Route::get("$type/{slug}", [ContentController::class, 'publicShow'])->defaults('type', $type)->where('slug', '[a-z0-9-]{1,120}');
    }
    Route::get('site-profile', [ContentController::class, 'publicProfile']);
    // ADR43: kontak resmi Ketua RT untuk halaman Kontak website (nomor dari pengaturan, bukan Git).
    Route::get('contacts', [SettingsController::class, 'publicContacts']);
    Route::get('media/{id}', [ContentController::class, 'publicMedia'])->whereUuid('id');
});

// Unduhan dokumen usulan lewat tautan bertanda tangan relatif (5 menit) yang dibuat untuk pengusul/pengurus;
// dipakai aplikasi untuk membuka PDF/TXT di browser tanpa token. Tanda tangan salah/kedaluwarsa 403.
Route::get('activity-proposals/documents/{documentId}/download', [ActivityProposalController::class, 'signedDocument'])
    ->whereUuid('documentId')->middleware('throttle:60,1')->name('activity-proposals.document.signed');

// Publik terbatas dengan rate limit.
Route::prefix('auth')->group(function () {
    Route::post('register', [AuthController::class, 'register'])->middleware('throttle:registrasi');
    Route::post('additional-register', [AuthController::class, 'additionalRegister'])->middleware('throttle:registrasi');
    Route::post('mobile-login', [AuthController::class, 'mobileLogin'])->middleware('throttle:login');
    Route::post('forgot-password', [AuthController::class, 'forgotPassword'])->middleware('throttle:lupa-password');
    Route::post('reset-password', [AuthController::class, 'resetPassword'])->middleware('throttle:reset-password');
});

// Akun aktif atau menunggu persetujuan: hanya profil, status permohonan, logout.
Route::middleware(['auth:sanctum', 'akun:menunggu'])->group(function () {
    Route::get('auth/me', [AuthController::class, 'me']);
    Route::post('auth/logout', [AuthController::class, 'logout']);
    Route::get('auth/additional-account-status', [AuthController::class, 'additionalAccountStatus']);
    Route::post('auth/privacy-consent', [AuthController::class, 'privacyConsent']);
    Route::patch('auth/additional-account-request', [AuthController::class, 'reviseAdditionalRequest'])->middleware('throttle:registrasi');
    // Push perangkat (M10): akun menunggu boleh mendaftar agar menerima kabar persetujuan.
    Route::put('devices/{device_identifier}', [DeviceController::class, 'upsert'])->middleware('throttle:30,1');
    Route::delete('devices/{device_identifier}', [DeviceController::class, 'destroy']);
});

// Warga aktif (termasuk pengurus).
Route::middleware(['auth:sanctum', 'akun'])->group(function () {
    Route::post('auth/logout-all', [AuthController::class, 'logoutAll']);
    Route::patch('auth/password', [AuthController::class, 'changePassword']);

    Route::get('household', [HouseholdController::class, 'show']);
    Route::patch('household', [HouseholdController::class, 'update']);
    Route::put('household/avatar', [HouseholdController::class, 'updateAvatar']);
    Route::post('household/members', [HouseholdController::class, 'addMember']);
    Route::patch('household/members/{id}', [HouseholdController::class, 'updateMember'])->whereUuid('id');
    Route::delete('household/members/{id}', [HouseholdController::class, 'endMember'])->whereUuid('id');

    Route::get('complaint-categories', [ReportsController::class, 'categories']);
    Route::get('complaints', [ReportsController::class, 'complaints']);
    Route::post('complaints', [ReportsController::class, 'storeComplaint'])->middleware('throttle:laporan');
    Route::get('complaints/{id}', [ReportsController::class, 'showComplaint'])->whereUuid('id');
    Route::patch('complaints/{id}', [ReportsController::class, 'updateComplaint'])->whereUuid('id');
    Route::get('complaints/{id}/history', [ReportsController::class, 'complaintHistory'])->whereUuid('id');
    Route::get('complaints/{id}/photos/{photoId}', [ReportsController::class, 'complaintPhoto'])->whereUuid(['id', 'photoId']);
    // UAT M15: pemilik menambah/menghapus foto selama pengaduan diajukan; batas unggah per jam sama dengan buat laporan.
    Route::post('complaints/{id}/photos', [ReportsController::class, 'addComplaintPhotos'])->whereUuid('id')->middleware('throttle:laporan');
    Route::delete('complaints/{id}/photos/{photoId}', [ReportsController::class, 'removeComplaintPhoto'])->whereUuid(['id', 'photoId']);

    Route::get('aspirations', [ReportsController::class, 'aspirations']);
    Route::post('aspirations', [ReportsController::class, 'storeAspiration'])->middleware('throttle:laporan');
    Route::get('aspirations/{id}', [ReportsController::class, 'showAspiration'])->whereUuid('id');
    Route::patch('aspirations/{id}', [ReportsController::class, 'updateAspiration'])->whereUuid('id');
    Route::get('aspirations/{id}/history', [ReportsController::class, 'aspirationHistory'])->whereUuid('id');

    Route::get('activity-proposals', [ActivityProposalController::class, 'index']);
    Route::post('activity-proposals', [ActivityProposalController::class, 'store'])->middleware('throttle:laporan');
    Route::get('activity-proposals/{id}', [ActivityProposalController::class, 'show'])->whereUuid('id');
    Route::patch('activity-proposals/{id}', [ActivityProposalController::class, 'update'])->whereUuid('id');
    Route::get('activity-proposals/{id}/history', [ActivityProposalController::class, 'history'])->whereUuid('id');
    Route::get('activity-proposals/{id}/documents/{documentId}', [ActivityProposalController::class, 'document'])->whereUuid(['id', 'documentId']);
    Route::post('activity-proposals/{id}/documents/{documentId}/link', [ActivityProposalController::class, 'documentLink'])->whereUuid(['id', 'documentId']);

    Route::get('emergencies/status', [EmergencyController::class, 'status']);
    Route::get('emergencies', [EmergencyController::class, 'index']);
    Route::get('emergencies/{id}', [EmergencyController::class, 'show'])->whereUuid('id');
    Route::post('emergencies', [EmergencyController::class, 'store']);
    Route::post('emergencies/{id}/jenis', [EmergencyController::class, 'setKind'])->whereUuid('id');
    Route::post('emergencies/{id}/cancel', [EmergencyController::class, 'cancel'])->whereUuid('id');
    Route::get('agendas', [CommunityController::class, 'agendas']);
    Route::get('agendas/{id}', [CommunityController::class, 'agenda'])->whereUuid('id');
    Route::get('agendas/{id}/calendar', [CommunityController::class, 'agendaCalendar'])->whereUuid('id');
    Route::get('announcements', [CommunityController::class, 'announcements']);
    Route::get('announcements/{id}', [CommunityController::class, 'announcement'])->whereUuid('id');
    Route::get('notifications', [CommunityController::class, 'notifications']);
    Route::patch('notifications/{id}/read', [CommunityController::class, 'readNotification'])->whereUuid('id');
    Route::post('notifications/read-all', [CommunityController::class, 'readAllNotifications']);
    Route::get('notification-preferences', [CommunityController::class, 'preferences']);
    Route::patch('notification-preferences', [CommunityController::class, 'updatePreferences']);

    Route::get('dues/my', [FinanceController::class, 'my']);
    Route::get('cash/summary', [FinanceController::class, 'residentCash']);
    Route::get('dues/transparency', [FinanceController::class, 'transparency']);
    // ADR35: bukti transfer iuran dan kontak bendahara untuk tombol WhatsApp.
    Route::get('dues/confirmations', [DuesConfirmationController::class, 'mine']);
    Route::post('dues/confirmations', [DuesConfirmationController::class, 'store'])->middleware('throttle:laporan');
    Route::get('dues/confirmations/{id}/photo', [DuesConfirmationController::class, 'photo'])->whereUuid('id');
    Route::get('settings/contacts', [SettingsController::class, 'contacts']);
});

// Pengurus.
Route::middleware(['auth:sanctum', 'akun:pengurus'])->prefix('admin')->group(function () {
    Route::get('dashboard', [OperationsController::class, 'dashboard']);
    Route::get('audit-logs', [OperationsController::class, 'auditLogs']);
    Route::post('emergencies/settings', [EmergencyController::class, 'configure']);
    Route::post('emergencies/{id}/resolve', [EmergencyController::class, 'resolve'])->whereUuid('id');
    Route::post('emergencies/{id}/misuse-correction', [EmergencyController::class, 'correctMisuse'])->whereUuid('id');
    Route::get('exports/{jenis}', [OperationsController::class, 'export'])->whereIn('jenis', ['iuran', 'kas', 'rumah', 'pembayaran']);
    Route::get('finance-reports', [FinanceReportController::class, 'show']);
    Route::get('exports/keuangan.csv', [FinanceReportController::class, 'csv']);
    Route::get('exports/keuangan.xlsx', [FinanceReportController::class, 'xlsx']);

    Route::get('registration-token', [ResidentsController::class, 'token']);
    Route::post('registration-token/rotate', [ResidentsController::class, 'rotateToken']);

    Route::get('houses', [ResidentsController::class, 'houses']);
    Route::post('houses', [ResidentsController::class, 'storeHouse']);
    Route::get('houses/{id}', [ResidentsController::class, 'showHouse'])->whereUuid('id');
    Route::patch('houses/{id}', [ResidentsController::class, 'updateHouse'])->whereUuid('id');
    Route::post('houses/{id}/archive', [ResidentsController::class, 'archiveHouse'])->whereUuid('id');
    Route::post('houses/{id}/restore', [ResidentsController::class, 'restoreHouse'])->whereUuid('id');
    Route::get('houses/{id}/dues', [FinanceController::class, 'houseDues'])->whereUuid('id');
    Route::get('families', [ResidentsController::class, 'families']);
    Route::post('families', [ResidentsController::class, 'storeFamily']);
    Route::get('families/{id}', [ResidentsController::class, 'showFamily'])->whereUuid('id');
    Route::patch('families/{id}', [ResidentsController::class, 'updateFamily'])->whereUuid('id');
    Route::post('families/{id}/verify', [ResidentsController::class, 'verifyFamily'])->whereUuid('id');
    Route::post('families/{id}/archive', [ResidentsController::class, 'archiveFamily'])->whereUuid('id');
    Route::post('families/{id}/restore', [ResidentsController::class, 'restoreFamily'])->whereUuid('id');
    Route::post('families/{id}/members', [ResidentsController::class, 'addFamilyMember'])->whereUuid('id');
    Route::post('families/{id}/primary-account', [ResidentsController::class, 'transferPrimary'])->whereUuid('id');
    // ADR42: statistik kelompok umur warga.
    Route::get('age-stats', [AgeStatsController::class, 'index']);
    Route::get('residents/{id}', [ResidentsController::class, 'showResident'])->whereUuid('id');
    Route::patch('residents/{id}', [ResidentsController::class, 'updateResident'])->whereUuid('id');
    Route::post('residents/{id}/end', [ResidentsController::class, 'endResident'])->whereUuid('id');
    Route::post('residents/{id}/move', [ResidentsController::class, 'moveResident'])->whereUuid('id');
    Route::post('occupancies', [ResidentsController::class, 'storeOccupancy']);
    Route::post('occupancies/{id}/end', [ResidentsController::class, 'endOccupancy'])->whereUuid('id');
    Route::post('occupancies/{id}/move', [ResidentsController::class, 'moveOccupancy'])->whereUuid('id');
    Route::get('accounts', [ResidentsController::class, 'accounts']);
    Route::get('accounts/{id}', [ResidentsController::class, 'showAccount'])->whereUuid('id');
    Route::patch('accounts/{id}', [ResidentsController::class, 'updateAccount'])->whereUuid('id');
    Route::post('accounts/{id}/archive', [ResidentsController::class, 'archiveAccount'])->whereUuid('id');
    Route::post('accounts/{id}/restore', [ResidentsController::class, 'restoreAccount'])->whereUuid('id');
    Route::post('accounts/{id}/role', [ResidentsController::class, 'setRole'])->whereUuid('id');
    Route::get('additional-account-requests', [ResidentsController::class, 'requests']);
    Route::post('additional-account-requests/{id}/approve', [ResidentsController::class, 'approve'])->whereUuid('id');
    Route::post('additional-account-requests/{id}/reject', [ResidentsController::class, 'reject'])->whereUuid('id');
    Route::post('additional-account-requests/{id}/revision', [ResidentsController::class, 'requestRevision'])->whereUuid('id');

    Route::post('complaints/{id}/status', [ReportsController::class, 'changeComplaintStatus'])->whereUuid('id');
    Route::post('complaints/{id}/archive', [ReportsController::class, 'archiveComplaint'])->whereUuid('id');
    Route::post('aspirations/{id}/status', [ReportsController::class, 'changeAspirationStatus'])->whereUuid('id');
    Route::post('aspirations/{id}/archive', [ReportsController::class, 'archiveAspiration'])->whereUuid('id');

    Route::post('activity-proposals/{id}/status', [ActivityProposalController::class, 'changeStatus'])->whereUuid('id');

    Route::post('agendas', [CommunityController::class, 'storeAgenda']);
    Route::put('agendas/{id}', [CommunityController::class, 'updateAgenda'])->whereUuid('id');
    Route::post('agendas/{id}/archive', [CommunityController::class, 'archiveAgenda'])->whereUuid('id');
    Route::post('announcements', [CommunityController::class, 'storeAnnouncement']);
    Route::put('announcements/{id}', [CommunityController::class, 'updateAnnouncement'])->whereUuid('id');
    Route::post('announcements/{id}/archive', [CommunityController::class, 'archiveAnnouncement'])->whereUuid('id');

    Route::get('dues-confirmations', [DuesConfirmationController::class, 'index']);
    Route::post('dues-confirmations/{id}/process', [DuesConfirmationController::class, 'process'])->whereUuid('id');
    Route::put('settings/contacts', [SettingsController::class, 'updateContacts']);

    Route::get('dues-rates', [FinanceController::class, 'rates']);
    Route::post('dues-rates', [FinanceController::class, 'storeRate']);
    Route::post('dues-rates/{id}/correct', [FlexibleFinanceController::class, 'correctRate'])->whereUuid('id');
    Route::post('dues/generate', [FinanceController::class, 'generate']);
    // Konten publik M13: draf/terbit/arsip dengan versi.
    foreach (array_keys(Contents::TYPES) as $type) {
        Route::get($type, [ContentController::class, 'index'])->defaults('type', $type);
        Route::post($type, [ContentController::class, 'store'])->defaults('type', $type);
        Route::get("$type/{id}", [ContentController::class, 'show'])->defaults('type', $type)->whereUuid('id');
        Route::put("$type/{id}", [ContentController::class, 'update'])->defaults('type', $type)->whereUuid('id');
        Route::post("$type/{id}/publish", [ContentController::class, 'publish'])->defaults('type', $type)->whereUuid('id');
        Route::post("$type/{id}/archive", [ContentController::class, 'archive'])->defaults('type', $type)->whereUuid('id');
        Route::post("$type/{id}/restore", [ContentController::class, 'restore'])->defaults('type', $type)->whereUuid('id');
    }
    Route::get('site-profile', [ContentController::class, 'profile']);
    Route::put('site-profile', [ContentController::class, 'updateProfile']);
    Route::post('content-media', [ContentController::class, 'uploadMedia'])->middleware('throttle:60,1');
    Route::get('content-media/{id}/file', [ContentController::class, 'mediaFile'])->whereUuid('id');

    Route::get('dues-charges', [FinanceController::class, 'charges']);
    Route::get('dues-recap', [FinanceController::class, 'recap']);
    Route::get('dues-payments', [FinanceController::class, 'payments']);
    Route::post('dues-payments/preview', [FlexibleFinanceController::class, 'preview']);
    Route::post('dues-confirmations/{id}/approve', [FlexibleFinanceController::class, 'approve'])->whereUuid('id');
    Route::get('dues-obligations', [FlexibleFinanceController::class, 'obligations']);
    // ADR64: tab Iuran di web pengurus.
    Route::get('dues-book', [DuesBookController::class, 'show']);
    Route::post('dues-payments/batch', [DuesBookController::class, 'store']);
    Route::post('dues-payments/batch-reverse', [DuesBookController::class, 'reverse']);
    Route::post('year-closings', [DuesBookController::class, 'close']);
    Route::post('year-closings/{id}/reopen', [DuesBookController::class, 'reopen'])->whereUuid('id');
    Route::get('houses/{id}/dues-rates', [FlexibleFinanceController::class, 'rates'])->whereUuid('id');
    Route::post('houses/{id}/dues-rates', [FlexibleFinanceController::class, 'storeRate'])->whereUuid('id');
    Route::post('houses/{id}/dues-rates/{rateId}/correct', [FlexibleFinanceController::class, 'storeRate'])->whereUuid(['id', 'rateId']);
    Route::get('houses/{id}/deposits', [FlexibleFinanceController::class, 'deposits'])->whereUuid('id');
    Route::post('deposit-usages', [FlexibleFinanceController::class, 'useDeposit']);
    Route::post('deposit-usages/{id}/reverse', [FlexibleFinanceController::class, 'reverseDeposit'])->whereUuid('id');
    Route::post('deposit-usages/{id}/correct', [FlexibleFinanceController::class, 'correctDeposit'])->whereUuid('id');
    Route::post('dues-charges/{id}/reliefs', [FlexibleFinanceController::class, 'relief'])->whereUuid('id');
    Route::post('dues-charges/{id}/adjustments', [FlexibleFinanceController::class, 'adjustment'])->whereUuid('id');
    Route::post('dues-reliefs/{id}/reverse', [FlexibleFinanceController::class, 'reverseRelief'])->whereUuid('id');
    Route::post('old-book-settlements/{id}/cancel', [FlexibleFinanceController::class, 'cancelOldBook'])->whereUuid('id');
    Route::post('dues-reliefs/{id}/correct', [FlexibleFinanceController::class, 'correctRelief'])->whereUuid('id');
    Route::post('dues-adjustments/{id}/reverse', [FlexibleFinanceController::class, 'reverseAdjustment'])->whereUuid('id');
    Route::post('dues-adjustments/{id}/correct', [FlexibleFinanceController::class, 'correctAdjustment'])->whereUuid('id');
    Route::post('dues-payments', [FinanceController::class, 'storePayment']);
    Route::get('dues-payments/{id}', [FinanceController::class, 'payment'])->whereUuid('id');
    Route::post('dues-payments/{id}/reverse', [FinanceController::class, 'reversePayment'])->whereUuid('id');
    Route::post('dues-payments/{id}/correct', [FinanceController::class, 'correctPayment'])->whereUuid('id');
    // Ringkasan kas hanya pengurus (keputusan pemilik 17 Oktober 2026, ADR26); warga melihat iuran sendiri + transparansi.
    Route::get('cash/summary', [FinanceController::class, 'cashSummary']);
    Route::get('cash-transactions', [FinanceController::class, 'cash']);
    Route::post('cash-transactions', [FinanceController::class, 'storeCash']);
    Route::post('cash-transactions/{id}/reverse', [FinanceController::class, 'reverseCash'])->whereUuid('id');
    Route::post('cash-transactions/{id}/correct', [FlexibleFinanceController::class, 'correctCash'])->whereUuid('id');
});
