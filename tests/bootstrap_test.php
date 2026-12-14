<?php

declare(strict_types=1);

require __DIR__ . '/../api/bootstrap.php';

use SiTA\Repositories\HistoryRepository;
use SiTA\Repositories\LecturerRepository;
use SiTA\Repositories\PeriodRepository;
use SiTA\Repositories\QuotaRepository;
use SiTA\Repositories\StudentRepository;
use SiTA\Repositories\SubmissionRepository;
use SiTA\Services\SubmissionService;
use SiTA\Utils\Database;

/**
 * Database uji diambil dari environment SITA_DB_NAME sehingga pengujian
 * tidak pernah menyentuh database utama `sita`.
 */
function sitaTestDatabase(): Database
{
    $name = getenv('SITA_DB_NAME');

    if ($name === false || $name === '' || $name === 'sita') {
        fwrite(STDERR, "SITA_DB_NAME harus diisi dengan database uji (bukan 'sita').\n");
        exit(2);
    }

    return new Database(require __DIR__ . '/../api/config/database.php');
}

function sitaSubmissionService(Database $database): SubmissionService
{
    $pdo = $database->pdo();

    return new SubmissionService(
        $database,
        new StudentRepository($pdo),
        new PeriodRepository($pdo),
        new LecturerRepository($pdo),
        new QuotaRepository($pdo),
        new SubmissionRepository($pdo),
        new HistoryRepository($pdo)
    );
}
