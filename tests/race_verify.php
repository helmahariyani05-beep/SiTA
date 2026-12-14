<?php

declare(strict_types=1);

require __DIR__ . '/bootstrap_test.php';

$mode = $argv[1] ?? 'three';
$pdo = sitaTestDatabase()->pdo();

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

$periodId = (int) $pdo->query('SELECT id FROM periods WHERE is_active = 1 LIMIT 1')->fetchColumn();
$budiId = (int) $pdo->query('SELECT id FROM lecturers WHERE nidn = \'0011018501\' LIMIT 1')->fetchColumn();
$quota = (int) countQuery($pdo, 'SELECT quota FROM lecturer_quotas WHERE lecturer_id = ? AND period_id = ?', [$budiId, $periodId]);
$approvedTotal = countQuery(
    $pdo,
    'SELECT COUNT(*) FROM submissions WHERE lecturer_id = ? AND period_id = ? AND status = \'APPROVED\'',
    [$budiId, $periodId]
);
$pendingTotal = countQuery(
    $pdo,
    'SELECT COUNT(*) FROM submissions WHERE lecturer_id = ? AND period_id = ? AND status = \'PENDING\'',
    [$budiId, $periodId]
);

$ids = array_map('intval', array_slice($argv, 2));

if ($mode === 'three') {
    echo "=== Race Condition Test: 3 approval bersamaan, kuota 5/4, 1 slot tersisa ===\n";
    check('Setup: 3 pengajuan diuji', count($ids) === 3, 'jumlah: ' . count($ids));

    $statuses = [];
    foreach ($ids as $id) {
        $statuses[$id] = (string) $pdo->query('SELECT status FROM submissions WHERE id = ' . $id)->fetchColumn();
    }

    $approvedAmong = count(array_filter($statuses, static fn (string $s): bool => $s === 'APPROVED'));
    $rejectedAmong = count(array_filter($statuses, static fn (string $s): bool => $s === 'REJECTED'));
    $pendingAmong = count(array_filter($statuses, static fn (string $s): bool => $s === 'PENDING'));

    check('Hanya satu pengajuan yang berhasil APPROVED', $approvedAmong === 1, json_encode($statuses));
    check('Tidak ada pengajuan yang tertinggal PENDING', $pendingAmong === 0, json_encode($statuses));
    check('Dua pengajuan lainnya REJECTED', $rejectedAmong === 2, json_encode($statuses));
    check('Total APPROVED dosen menjadi tepat 5 (kuota)', $approvedTotal === $quota, "approved={$approvedTotal}, quota={$quota}");
    check('Total APPROVED tidak pernah melebihi kuota', $approvedTotal <= $quota, "approved={$approvedTotal}, quota={$quota}");
    check('Tidak ada PENDING tersisa pada dosen', $pendingTotal === 0, 'pending=' . $pendingTotal);

    $approvedHistory = countQuery(
        $pdo,
        'SELECT COUNT(*) FROM submission_history
         WHERE old_status = \'PENDING\' AND new_status = \'APPROVED\'
           AND submission_id IN (' . implode(',', $ids) . ')'
    );
    $rejectedHistory = countQuery(
        $pdo,
        'SELECT COUNT(*) FROM submission_history
         WHERE old_status = \'PENDING\' AND new_status = \'REJECTED\'
           AND submission_id IN (' . implode(',', $ids) . ')'
    );

    check('Riwayat APPROVED bertambah tepat satu', $approvedHistory === 1, 'count=' . $approvedHistory);
    check('Riwayat auto-REJECTED bertambah tepat dua', $rejectedHistory === 2, 'count=' . $rejectedHistory);
} elseif ($mode === 'same') {
    echo "=== Race Condition Test: 2 approval untuk pengajuan yang sama ===\n";
    $target = (int) ($ids[0] ?? 0);
    $targetStatus = (string) $pdo->query('SELECT status FROM submissions WHERE id = ' . $target)->fetchColumn();
    $targetApprovedHistory = countQuery(
        $pdo,
        'SELECT COUNT(*) FROM submission_history
         WHERE submission_id = ? AND old_status = \'PENDING\' AND new_status = \'APPROVED\'',
        [$target]
    );

    check('Pengajuan target berstatus APPROVED', $targetStatus === 'APPROVED', $targetStatus);
    check('Total APPROVED dosen menjadi tepat 5', $approvedTotal === $quota, "approved={$approvedTotal}, quota={$quota}");
    check('Total APPROVED tidak melebihi kuota', $approvedTotal <= $quota, "approved={$approvedTotal}, quota={$quota}");
    check('Riwayat APPROVED pengajuan target hanya satu', $targetApprovedHistory === 1, 'count=' . $targetApprovedHistory);
    check('PENDING lain otomatis ditolak setelah kuota penuh', $pendingTotal === 0, 'pending=' . $pendingTotal);
} else {
    fwrite(STDERR, "Mode tidak dikenal: {$mode}\n");
    exit(2);
}

echo "\n=== Ringkasan race: {$passed} PASS, {$failed} FAIL ===\n";

exit($failed === 0 ? 0 : 1);
