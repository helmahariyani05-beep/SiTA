<?php

declare(strict_types=1);

namespace SiTA\Repositories;

use PDO;

final class LecturerRepository
{
    public function __construct(private readonly PDO $pdo)
    {
    }

    public function findById(int $id, bool $forUpdate = false): ?array
    {
        $sql = 'SELECT id, name, nidn, expertise, is_active
                FROM lecturers
                WHERE id = ?
                LIMIT 1';

        if ($forUpdate) {
            $sql .= ' FOR UPDATE';
        }

        $statement = $this->pdo->prepare($sql);
        $statement->execute([$id]);

        $lecturer = $statement->fetch();

        return $lecturer === false ? null : $lecturer;
    }

    public function create(string $name, string $nidn, string $expertise, bool $isActive): int
    {
        $statement = $this->pdo->prepare(
            'INSERT INTO lecturers (name, nidn, expertise, is_active)
             VALUES (?, ?, ?, ?)'
        );
        $statement->execute([$name, $nidn, $expertise, $isActive ? 1 : 0]);

        return (int) $this->pdo->lastInsertId();
    }

    public function update(int $id, string $name, string $nidn, string $expertise, bool $isActive): void
    {
        $statement = $this->pdo->prepare(
            'UPDATE lecturers
             SET name = ?, nidn = ?, expertise = ?, is_active = ?
             WHERE id = ?'
        );
        $statement->execute([$name, $nidn, $expertise, $isActive ? 1 : 0, $id]);
    }

    public function existsNidn(string $nidn, ?int $excludeId = null): bool
    {
        if ($excludeId === null) {
            $statement = $this->pdo->prepare('SELECT id FROM lecturers WHERE nidn = ? LIMIT 1');
            $statement->execute([$nidn]);
        } else {
            $statement = $this->pdo->prepare('SELECT id FROM lecturers WHERE nidn = ? AND id <> ? LIMIT 1');
            $statement->execute([$nidn, $excludeId]);
        }

        return $statement->fetch() !== false;
    }

    public function listWithUsage(int $periodId, bool $onlyActive): array
    {
        $statement = $this->pdo->prepare(
            'SELECT l.id, l.name, l.nidn, l.expertise, l.is_active,
                    COALESCE(lq.quota, 0) AS quota,
                    COALESCE(SUM(CASE WHEN s.status = \'APPROVED\' THEN 1 ELSE 0 END), 0) AS approved_count,
                    COALESCE(SUM(CASE WHEN s.status = \'PENDING\' THEN 1 ELSE 0 END), 0) AS pending_count
             FROM lecturers AS l
             LEFT JOIN lecturer_quotas AS lq
                ON lq.lecturer_id = l.id AND lq.period_id = ?
             LEFT JOIN submissions AS s
                ON s.lecturer_id = l.id AND s.period_id = ?
             WHERE (? = 0 OR l.is_active = 1)
             GROUP BY l.id, l.name, l.nidn, l.expertise, l.is_active, lq.quota
             ORDER BY l.name ASC'
        );
        $statement->execute([$periodId, $periodId, $onlyActive ? 1 : 0]);

        return $statement->fetchAll();
    }

    public function countActive(): int
    {
        return (int) $this->pdo->query('SELECT COUNT(*) FROM lecturers WHERE is_active = 1')->fetchColumn();
    }

    public function countAll(): int
    {
        return (int) $this->pdo->query('SELECT COUNT(*) FROM lecturers')->fetchColumn();
    }
}
