<?php

declare(strict_types=1);

namespace SiTA\Repositories;

use PDO;

final class QuotaRepository
{
    public function __construct(private readonly PDO $pdo)
    {
    }

    public function findByLecturerAndPeriod(int $lecturerId, int $periodId): ?array
    {
        $statement = $this->pdo->prepare(
            'SELECT id, lecturer_id, period_id, quota
             FROM lecturer_quotas
             WHERE lecturer_id = ? AND period_id = ?
             LIMIT 1'
        );
        $statement->execute([$lecturerId, $periodId]);

        $quota = $statement->fetch();

        return $quota === false ? null : $quota;
    }

    public function upsert(int $lecturerId, int $periodId, int $quota): void
    {
        $statement = $this->pdo->prepare(
            'INSERT INTO lecturer_quotas (lecturer_id, period_id, quota)
             VALUES (?, ?, ?)
             ON DUPLICATE KEY UPDATE quota = ?'
        );
        $statement->execute([$lecturerId, $periodId, $quota, $quota]);
    }

    public function sumForPeriod(int $periodId): int
    {
        $statement = $this->pdo->prepare(
            'SELECT COALESCE(SUM(quota), 0)
             FROM lecturer_quotas
             WHERE period_id = ?'
        );
        $statement->execute([$periodId]);

        return (int) $statement->fetchColumn();
    }
}
