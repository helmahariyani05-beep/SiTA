<?php

declare(strict_types=1);

namespace SiTA\Repositories;

use PDO;

final class HistoryRepository
{
    public function __construct(private readonly PDO $pdo)
    {
    }

    public function create(
        int $submissionId,
        ?string $oldStatus,
        string $newStatus,
        int $changedBy,
        ?string $note
    ): int {
        $statement = $this->pdo->prepare(
            'INSERT INTO submission_history
                (submission_id, old_status, new_status, changed_by, note)
             VALUES (?, ?, ?, ?, ?)'
        );
        $statement->execute([$submissionId, $oldStatus, $newStatus, $changedBy, $note]);

        return (int) $this->pdo->lastInsertId();
    }

    public function findBySubmissionId(int $submissionId): array
    {
        $statement = $this->pdo->prepare(
            'SELECT h.id, h.submission_id, h.old_status, h.new_status,
                    h.changed_by, u.username AS changed_by_username,
                    h.note, h.created_at
             FROM submission_history AS h
             JOIN users AS u ON u.id = h.changed_by
             WHERE h.submission_id = ?
             ORDER BY h.created_at ASC, h.id ASC'
        );
        $statement->execute([$submissionId]);

        return $statement->fetchAll();
    }

    /**
     * @param int[] $submissionIds
     * @return array<int, array<int, array>>
     */
    public function findBySubmissionIds(array $submissionIds): array
    {
        if ($submissionIds === []) {
            return [];
        }

        $ids = array_values(array_map('intval', $submissionIds));
        $placeholders = implode(', ', array_fill(0, count($ids), '?'));

        $statement = $this->pdo->prepare(
            'SELECT h.id, h.submission_id, h.old_status, h.new_status,
                    h.changed_by, u.username AS changed_by_username,
                    h.note, h.created_at
             FROM submission_history AS h
             JOIN users AS u ON u.id = h.changed_by
             WHERE h.submission_id IN (' . $placeholders . ')
             ORDER BY h.submission_id ASC, h.created_at ASC, h.id ASC'
        );
        $statement->execute($ids);

        $grouped = [];

        foreach ($statement->fetchAll() as $history) {
            $grouped[(int) $history['submission_id']][] = $history;
        }

        return $grouped;
    }
}
