<?php

declare(strict_types=1);

require __DIR__ . '/bootstrap_test.php';

use SiTA\Utils\ApiException;

$database = sitaTestDatabase();
$pdo = $database->pdo();
$service = sitaSubmissionService($database);

$passed = 0;
$failed = 0;

function check(string $name, bool $condition, string $detail = ''): void
{
    global $passed, $failed;

    if ($condition) {
        $passed++;
        echo "PASS  {$name}\n";
        return;
    }

    $failed++;
    echo "FAIL  {$name}" . ($detail !== '' ? " -> {$detail}" : '') . "\n";
}

function countQuery(PDO $pdo, string $sql, array $params = []): int
{
    $statement = $pdo->prepare($sql);
    $statement->execute($params);

    return (int) $statement->fetchColumn();
}

function scalarQuery(PDO $pdo, string $sql, array $params = [])
{
    $statement = $pdo->prepare($sql);
    $statement->execute($params);

    return $statement->fetchColumn();
}

function statusOf(PDO $pdo, int $submissionId): string
{
    return (string) scalarQuery($pdo, 'SELECT status FROM submissions WHERE id = ?', [$submissionId]);
}

function createStudent(PDO $pdo, string $username, string $nim, string $name): array
{
    $pdo->prepare(
        'INSERT INTO users (username, password_hash, role, is_active)
         VALUES (?, ?, \'MAHASISWA\', 1)'
    )->execute([$username, password_hash('rahasia123', PASSWORD_BCRYPT)]);

    $userId = (int) $pdo->lastInsertId();

    $pdo->prepare(
        'INSERT INTO students (user_id, nim, name, study_program)
         VALUES (?, ?, ?, \'Teknik Informatika\')'
    )->execute([$userId, $nim, $name]);

    return [
        'user_id' => $userId,
        'student_id' => (int) $pdo->lastInsertId(),
    ];
}

function insertSubmission(
    PDO $pdo,
    int $studentId,
    int $lecturerId,
    int $periodId,
    string $title,
    string $status,
    string $submittedAt,
    ?string $reason = null
): int {
    $pdo->prepare(
        'INSERT INTO submissions
            (student_id, lecturer_id, period_id, title, description,
             status, rejection_reason, submitted_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    )->execute([
        $studentId,
        $lecturerId,
        $periodId,
        $title,
        'Deskripsi pengujian FCFS.',
        $status,
        $reason,
        $submittedAt,
        $submittedAt,
    ]);

    return (int) $pdo->lastInsertId();
}

function captureApiError(callable $callback): ?ApiException
{
    try {
        $callback();
    } catch (ApiException $exception) {
        return $exception;
    }

    return null;
}

$periodId = (int) scalarQuery($pdo, 'SELECT id FROM periods WHERE is_active = 1 LIMIT 1');
$kaprodiId = (int) scalarQuery($pdo, 'SELECT id FROM users WHERE username = \'kaprodi\' LIMIT 1');
$budiId = (int) scalarQuery($pdo, 'SELECT id FROM lecturers WHERE nidn = \'0011018501\' LIMIT 1');
$sariId = (int) scalarQuery($pdo, 'SELECT id FROM lecturers WHERE nidn = \'0022028801\' LIMIT 1');
$agusId = (int) scalarQuery($pdo, 'SELECT id FROM lecturers WHERE nidn = \'0033037901\' LIMIT 1');
$andiId = (int) scalarQuery($pdo, 'SELECT id FROM lecturers WHERE nidn = \'0012088501\' LIMIT 1');

echo "=== Regression + FCFS Test (Budi: kuota 5, 4 APPROVED, 3 PENDING) ===\n";

// Antrean Budi dari seed, urut FCFS (submitted_at lalu id).
$budiPending = $pdo->query(
    'SELECT id FROM submissions
     WHERE lecturer_id = ' . $budiId . '
       AND period_id = ' . $periodId . '
       AND status = \'PENDING\'
     ORDER BY submitted_at ASC, id ASC'
)->fetchAll(PDO::FETCH_COLUMN);

check('Setup: Budi memiliki 3 PENDING', count($budiPending) === 3, 'aktual: ' . count($budiPending));

$firstId = (int) ($budiPending[0] ?? 0);
$secondId = (int) ($budiPending[1] ?? 0);
$thirdId = (int) ($budiPending[2] ?? 0);

// A. Approval out-of-order harus ditolak.
$historyBefore = countQuery($pdo, 'SELECT COUNT(*) FROM submission_history');
$error = captureApiError(fn () => $service->approve($secondId, $kaprodiId));

check('A. Approval out-of-order ditolak', $error !== null && $error->getErrorCode() === 'FCFS_ORDER_VIOLATION',
    $error === null ? 'tidak ada error' : 'kode: ' . $error->getErrorCode());
check('A. Error memuat blocking_submission_id pengajuan lebih awal',
    $error !== null && (int) ($error->getErrorData()['blocking_submission_id'] ?? 0) === $firstId,
    json_encode($error === null ? null : $error->getErrorData()));
check('A. Pengajuan kedua tetap PENDING', statusOf($pdo, $secondId) === 'PENDING');
check('A. Pengajuan pertama tetap PENDING', statusOf($pdo, $firstId) === 'PENDING');
check('A. History tidak bertambah saat ditolak',
    countQuery($pdo, 'SELECT COUNT(*) FROM submission_history') === $historyBefore);

// B. Approve yang paling awal -> kuota penuh -> PENDING lain ditolak otomatis.
$result = $service->approve($firstId, $kaprodiId);

check('B. Pengajuan paling awal berhasil APPROVED', ($result['status'] ?? '') === 'APPROVED');
check('B. Jumlah APPROVED Budi menjadi 5',
    countQuery($pdo, 'SELECT COUNT(*) FROM submissions WHERE lecturer_id = ? AND period_id = ? AND status = \'APPROVED\'',
        [$budiId, $periodId]) === 5);
check('B. Tidak ada PENDING tersisa pada Budi',
    countQuery($pdo, 'SELECT COUNT(*) FROM submissions WHERE lecturer_id = ? AND period_id = ? AND status = \'PENDING\'',
        [$budiId, $periodId]) === 0);
check('B. Pengajuan kedua REJECTED otomatis', statusOf($pdo, $secondId) === 'REJECTED');
check('B. Pengajuan ketiga REJECTED otomatis', statusOf($pdo, $thirdId) === 'REJECTED');

$autoReason = (string) scalarQuery($pdo, 'SELECT rejection_reason FROM submissions WHERE id = ?', [$secondId]);
check('B. Alasan penolakan otomatis terisi',
    str_contains($autoReason, 'kuota dosen') && str_contains($autoReason, 'penuh'), $autoReason);

check('B. Riwayat APPROVED tercatat tepat satu kali',
    countQuery($pdo, 'SELECT COUNT(*) FROM submission_history WHERE submission_id = ? AND old_status = \'PENDING\' AND new_status = \'APPROVED\'',
        [$firstId]) === 1);
check('B. Riwayat auto-REJECTED pengajuan kedua tercatat tepat satu kali',
    countQuery($pdo, 'SELECT COUNT(*) FROM submission_history WHERE submission_id = ? AND old_status = \'PENDING\' AND new_status = \'REJECTED\'',
        [$secondId]) === 1);
check('B. Riwayat auto-REJECTED pengajuan ketiga tercatat tepat satu kali',
    countQuery($pdo, 'SELECT COUNT(*) FROM submission_history WHERE submission_id = ? AND old_status = \'PENDING\' AND new_status = \'REJECTED\'',
        [$thirdId]) === 1);

// C. Pengajuan yang sudah diproses tidak bisa diproses lagi.
$error = captureApiError(fn () => $service->approve($firstId, $kaprodiId));
check('C. Approve ulang pengajuan APPROVED ditolak',
    $error !== null && $error->getErrorCode() === 'SUBMISSION_ALREADY_PROCESSED');
$error = captureApiError(fn () => $service->approve($secondId, $kaprodiId));
check('C. Approve pengajuan yang sudah REJECTED ditolak',
    $error !== null && $error->getErrorCode() === 'SUBMISSION_ALREADY_PROCESSED');

// D. Kuota penuh saat pembuatan -> langsung REJECTED.
$student = createStudent($pdo, 'uji_full', '20990001', 'Mahasiswa Kuota Penuh');
$created = $service->createForStudent(
    $student['user_id'],
    'Pengajuan Saat Kuota Penuh',
    'Pengajuan ini dibuat ketika kuota dosen sudah penuh.',
    $budiId
);
check('D. Pengajuan baru saat kuota penuh langsung REJECTED', ($created['status'] ?? '') === 'REJECTED');
check('D. Alasan penolakan otomatis tercatat pada data',
    str_contains((string) ($created['rejection_reason'] ?? ''), 'kuota dosen'));
check('D. Riwayat pembuatan dan penolakan otomatis tercatat',
    countQuery($pdo, 'SELECT COUNT(*) FROM submission_history WHERE submission_id = ? AND old_status IS NULL AND new_status = \'PENDING\'', [$created['id']]) === 1
    && countQuery($pdo, 'SELECT COUNT(*) FROM submission_history WHERE submission_id = ? AND old_status = \'PENDING\' AND new_status = \'REJECTED\'', [$created['id']]) === 1);
check('D. Mahasiswa tetap boleh mengajukan ulang setelah REJECTED',
    countQuery($pdo, 'SELECT COUNT(*) FROM submissions WHERE student_id = ? AND period_id = ? AND status IN (\'PENDING\', \'APPROVED\')',
        [$student['student_id'], $periodId]) === 0);

$createdAgain = $service->createForStudent(
    $student['user_id'],
    'Pengajuan Ulang Saat Kuota Penuh',
    'Pengajuan ulang setelah penolakan otomatis.',
    $budiId
);
check('D. Pengajuan ulang diterima lalu ditolak otomatis lagi', ($createdAgain['status'] ?? '') === 'REJECTED');

// E. Kuota masih tersedia -> pembuatan normal tetap PENDING.
$andiStudent = createStudent($pdo, 'uji_normal', '20990002', 'Mahasiswa Kuota Tersedia');
$normal = $service->createForStudent(
    $andiStudent['user_id'],
    'Pengajuan Normal Kuota Tersedia',
    'Pengajuan dibuat saat kuota dosen masih tersedia.',
    $andiId
);
check('E. Pembuatan saat kuota tersedia tetap PENDING', ($normal['status'] ?? '') === 'PENDING');

// F. Tolak manual pengajuan terdahulu -> antrean berikutnya bisa disetujui.
$sariFirst = createStudent($pdo, 'uji_sari1', '20990003', 'Mahasiswa Sari Satu');
$sariSecond = createStudent($pdo, 'uji_sari2', '20990004', 'Mahasiswa Sari Dua');

$sariPendingFirst = insertSubmission(
    $pdo, $sariFirst['student_id'], $sariId, $periodId,
    'Antrean Sari Pertama', 'PENDING', '2026-10-01 08:00:00'
);
$sariPendingSecond = insertSubmission(
    $pdo, $sariSecond['student_id'], $sariId, $periodId,
    'Antrean Sari Kedua', 'PENDING', '2026-10-01 09:00:00'
);

$error = captureApiError(fn () => $service->approve($sariPendingSecond, $kaprodiId));
check('F. Approval pengajuan kedua sebelum yang pertama ditolak',
    $error !== null && $error->getErrorCode() === 'FCFS_ORDER_VIOLATION');

$rejected = $service->reject($sariPendingFirst, $kaprodiId, 'Ditolak manual untuk pengujian FCFS.');
check('F. Penolakan manual pengajuan pertama berhasil', ($rejected['status'] ?? '') === 'REJECTED');

$approved = $service->approve($sariPendingSecond, $kaprodiId);
check('F. Setelah penolakan manual, pengajuan berikutnya dapat disetujui',
    ($approved['status'] ?? '') === 'APPROVED');

// G. Regresi kuota penuh: APPROVED sudah sama dengan kuota.
$quotaLecturer = (int) scalarQuery($pdo, 'SELECT id FROM lecturers WHERE nidn = \'0099990001\'');
if ($quotaLecturer === 0) {
    $pdo->prepare(
        'INSERT INTO lecturers (name, nidn, expertise, is_active)
         VALUES (\'Dosen Uji Kuota\', \'0099990001\', \'Pengujian\', 1)'
    )->execute();
    $quotaLecturer = (int) $pdo->lastInsertId();
    $pdo->prepare('INSERT INTO lecturer_quotas (lecturer_id, period_id, quota) VALUES (?, ?, 1)')
        ->execute([$quotaLecturer, $periodId]);
}
$quotaA = createStudent($pdo, 'uji_quota_a', '20990005', 'Mahasiswa Kuota A');
$quotaB = createStudent($pdo, 'uji_quota_b', '20990006', 'Mahasiswa Kuota B');
insertSubmission($pdo, $quotaA['student_id'], $quotaLecturer, $periodId,
    'Approved Uji Kuota', 'APPROVED', '2026-10-02 08:00:00');
$quotaPending = insertSubmission($pdo, $quotaB['student_id'], $quotaLecturer, $periodId,
    'Pending Uji Kuota', 'PENDING', '2026-10-02 09:00:00');

$error = captureApiError(fn () => $service->approve($quotaPending, $kaprodiId));
check('G. Approval saat kuota penuh ditolak QUOTA_FULL',
    $error !== null && $error->getErrorCode() === 'QUOTA_FULL');
check('G. Pengajuan tetap PENDING setelah QUOTA_FULL', statusOf($pdo, $quotaPending) === 'PENDING');

// H. Regresi dosen nonaktif.
$agusPending = (int) scalarQuery(
    $pdo,
    'SELECT id FROM submissions WHERE lecturer_id = ? AND period_id = ? AND status = \'PENDING\' LIMIT 1',
    [$agusId, $periodId]
);
$error = captureApiError(fn () => $service->approve($agusPending, $kaprodiId));
check('H. Approval dosen nonaktif ditolak LECTURER_INACTIVE',
    $error !== null && $error->getErrorCode() === 'LECTURER_INACTIVE');
check('H. Pengajuan dosen nonaktif tetap PENDING', statusOf($pdo, $agusPending) === 'PENDING');

// I. Regresi satu pengajuan aktif per mahasiswa.
$mahasiswa01UserId = (int) scalarQuery($pdo, 'SELECT id FROM users WHERE username = \'mahasiswa01\' LIMIT 1');
$error = captureApiError(fn () => $service->createForStudent(
    $mahasiswa01UserId,
    'Pengajuan Kedua Mahasiswa Aktif',
    'Pengajuan kedua saat masih ada pengajuan aktif.',
    $sariId
));
check('I. Pembuatan pengajuan kedua ditolak ACTIVE_SUBMISSION_EXISTS',
    $error !== null && $error->getErrorCode() === 'ACTIVE_SUBMISSION_EXISTS');

// J. Regresi pembuatan ke dosen nonaktif.
$inactiveStudent = createStudent($pdo, 'uji_nonaktif', '20990007', 'Mahasiswa Dosen Nonaktif');
$error = captureApiError(fn () => $service->createForStudent(
    $inactiveStudent['user_id'],
    'Pengajuan Dosen Nonaktif',
    'Pengajuan ke dosen yang sedang nonaktif.',
    $agusId
));
check('J. Pembuatan ke dosen nonaktif ditolak LECTURER_INACTIVE',
    $error !== null && $error->getErrorCode() === 'LECTURER_INACTIVE');

// K. Regresi baris kuota tidak ada -> anggap 0.
$pdo->prepare(
    'INSERT INTO lecturers (name, nidn, expertise, is_active)
     VALUES (\'Dosen Tanpa Kuota\', \'0099990002\', \'Pengujian\', 1)'
)->execute();
$noQuotaLecturer = (int) $pdo->lastInsertId();
$noQuotaStudent = createStudent($pdo, 'uji_nokuota', '20990008', 'Mahasiswa Tanpa Kuota');
$noQuotaPending = insertSubmission($pdo, $noQuotaStudent['student_id'], $noQuotaLecturer, $periodId,
    'Pending Tanpa Kuota', 'PENDING', '2026-10-03 08:00:00');

$error = captureApiError(fn () => $service->approve($noQuotaPending, $kaprodiId));
check('K. Approval tanpa baris kuota ditolak QUOTA_FULL',
    $error !== null && $error->getErrorCode() === 'QUOTA_FULL');

// L. Kuota tidak pernah terlampaui.
$budiApproved = countQuery(
    $pdo,
    'SELECT COUNT(*) FROM submissions WHERE lecturer_id = ? AND period_id = ? AND status = \'APPROVED\'',
    [$budiId, $periodId]
);
$budiQuota = (int) scalarQuery(
    $pdo,
    'SELECT quota FROM lecturer_quotas WHERE lecturer_id = ? AND period_id = ?',
    [$budiId, $periodId]
);
check('L. Jumlah APPROVED Budi tidak melebihi kuota', $budiApproved <= $budiQuota,
    "approved={$budiApproved}, quota={$budiQuota}");

echo "\n=== Ringkasan: {$passed} PASS, {$failed} FAIL ===\n";

exit($failed === 0 ? 0 : 1);
