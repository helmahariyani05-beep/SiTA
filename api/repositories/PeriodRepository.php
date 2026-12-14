<?php

declare(strict_types=1);

namespace SiTA\Repositories;

use PDO;

final class PeriodRepository
{
    public function __construct(private readonly PDO $pdo)
    {
    }

    public function findActive(): ?array
    {
        $statement = $this->pdo->query(
            'SELECT id, code, name, start_date, end_date, is_active
             FROM periods
             WHERE is_active = 1
             LIMIT 1'
        );

        $period = $statement->fetch();

        return $period === false ? null : $period;
    }

    public function findById(int $id): ?array
    {
        $statement = $this->pdo->prepare(
            'SELECT id, code, name, start_date, end_date, is_active
             FROM periods
             WHERE id = ?
             LIMIT 1'
        );
        $statement->execute([$id]);

        $period = $statement->fetch();

        return $period === false ? null : $period;
    }
}
