<?php

declare(strict_types=1);

namespace SiTA\Repositories;

use PDO;

final class SubmissionRepository
{
    public function __construct(private readonly PDO $pdo)
    {
    }

    public function create(
        int $studentId,
        int $lecturerId,
        int $periodId,
        string $title,
        string $description
    ): int {
        $statement = $this->pdo->prepare(
            'INSERT INTO submissions
                (student_id, lecturer_id, period_id, title, description, status)
             VALUES (?, ?, ?, ?, ?, \'PENDING\')'
        );
        $statement->execute([$studentId, $lecturerId, $periodId, $title, $description]);

        return (int) $this->pdo->lastInsertId();
    }

    public function findById(int $id): ?array
    {
        $statement = $this->pdo->prepare(
            'SELECT id, student_id, lecturer_id, period_id, title, description,
                    status, rejection_reason, submitted_at, updated_at
             FROM submissions
             WHERE id = ?
             LIMIT 1'
        );
        $statement->execute([$id]);

        $submission = $statement->fetch();

        return $submission === false ? null : $submission;
    }

    public function findByIdForUpdate(int $id): ?array
    {
        $statement = $this->pdo->prepare(
            'SELECT id, student_id, lecturer_id, period_id, title, description,
                    status, rejection_reason, submitted_at, updated_at
             FROM submissions
             WHERE id = ?
             LIMIT 1
             FOR UPDATE'
        );
        $statement->execute([$id]);

        $submission = $statement->fetch();

        return $submission === false ? null : $submission;
    }

    public function findDetailedById(int $id): ?array
    {
        $statement = $this->pdo->prepare($this->detailedSelectSql() . ' WHERE s.id = ? LIMIT 1');
        $statement->execute([$id]);

        $submission = $statement->fetch();

        return $submission === false ? null : $submission;
    }

    public function findActiveByStudentPeriod(int $studentId, int $periodId): ?array
    {
        $statement = $this->pdo->prepare(
            'SELECT id, student_id, lecturer_id, period_id, status
             FROM submissions
             WHERE student_id = ?
               AND period_id = ?
               AND status IN (\'PENDING\', \'APPROVED\')
             LIMIT 1'
        );
        $statement->execute([$studentId, $periodId]);

        $submission = $statement->fetch();

        return $submission === false ? null : $submission;
    }

    /**
     * Mencari pengajuan PENDING lain yang lebih awal (FCFS) pada dosen dan
     * periode yang sama. Urutan memakai submitted_at lalu id.
     */
    public function findEarlierPendingId(
        int $lecturerId,
        int $periodId,
        string $submittedAt,
        int $excludeId
    ): ?int {
        $statement = $this->pdo->prepare(
            'SELECT id
             FROM submissions
             WHERE lecturer_id = ?
               AND period_id = ?
               AND status = \'PENDING\'
               AND id <> ?
               AND (
                   submitted_at < ?
                   OR (submitted_at = ? AND id < ?)
               )
             ORDER BY submitted_at ASC, id ASC
             LIMIT 1'
        );
        $statement->execute([
            $lecturerId,
            $periodId,
            $excludeId,
            $submittedAt,
            $submittedAt,
            $excludeId,
        ]);

        $id = $statement->fetchColumn();

        return $id === false ? null : (int) $id;
    }

    /**
     * Mengunci seluruh pengajuan PENDING lain pada dosen dan periode yang
     * sama untuk ditolak otomatis ketika kuota menjadi penuh.
     *
     * @return int[]
     */
    public function findPendingIdsForUpdate(
        int $lecturerId,
        int $periodId,
        int $excludeId
    ): array {
        $statement = $this->pdo->prepare(
            'SELECT id
             FROM submissions
             WHERE lecturer_id = ?
               AND period_id = ?
               AND status = \'PENDING\'
               AND id <> ?
             ORDER BY submitted_at ASC, id ASC
             FOR UPDATE'
        );
        $statement->execute([$lecturerId, $periodId, $excludeId]);

        return array_map(
            static fn (array $row): int => (int) $row['id'],
            $statement->fetchAll()
        );
    }

    public function findApprovedOther(int $studentId, int $periodId, int $excludeId): ?array
    {
        $statement = $this->pdo->prepare(
            'SELECT id
             FROM submissions
             WHERE student_id = ?
               AND period_id = ?
               AND status = \'APPROVED\'
               AND id <> ?
             LIMIT 1'
        );
        $statement->execute([$studentId, $periodId, $excludeId]);

        $submission = $statement->fetch();

        return $submission === false ? null : $submission;
    }

    public function findDetailedByStudent(int $studentId): array
    {
        $statement = $this->pdo->prepare(
            $this->detailedSelectSql() . '
             WHERE s.student_id = ?
             ORDER BY p.start_date DESC, s.submitted_at DESC, s.id DESC'
        );
        $statement->execute([$studentId]);

        return $statement->fetchAll();
    }

    public function listDetailedByPeriod(int $periodId, ?string $status = null): array
    {
        $sql = $this->detailedSelectSql() . '
                WHERE s.period_id = ?';
        $params = [$periodId];

        if ($status !== null) {
            $sql .= ' AND s.status = ?';
            $params[] = $status;
        }

        // PENDING diurutkan paling awal (FCFS: submitted_at lalu id) agar
        // antrean yang ditampilkan sesuai prioritas persetujuan.
        $sql .= ' ORDER BY
                    CASE s.status
                        WHEN \'PENDING\' THEN 1
                        WHEN \'APPROVED\' THEN 2
                        ELSE 3
                    END,
                    CASE WHEN s.status = \'PENDING\' THEN s.submitted_at END ASC,
                    CASE WHEN s.status = \'PENDING\' THEN s.id END ASC,
                    s.submitted_at DESC,
                    s.id DESC';

        $statement = $this->pdo->prepare($sql);
        $statement->execute($params);

        return $statement->fetchAll();
    }

    public function countApprovedByLecturerPeriod(int $lecturerId, int $periodId): int
    {
        $statement = $this->pdo->prepare(
            'SELECT COUNT(*)
             FROM submissions
             WHERE lecturer_id = ?
               AND period_id = ?
               AND status = \'APPROVED\''
        );
        $statement->execute([$lecturerId, $periodId]);

        return (int) $statement->fetchColumn();
    }

    public function approve(int $id): bool
    {
        $statement = $this->pdo->prepare(
            'UPDATE submissions
             SET status = \'APPROVED\', rejection_reason = NULL
             WHERE id = ? AND status = \'PENDING\''
        );
        $statement->execute([$id]);

        return $statement->rowCount() === 1;
    }

    public function reject(int $id, string $reason): bool
    {
        $statement = $this->pdo->prepare(
            'UPDATE submissions
             SET status = \'REJECTED\', rejection_reason = ?
             WHERE id = ? AND status = \'PENDING\''
        );
        $statement->execute([$reason, $id]);

        return $statement->rowCount() === 1;
    }

    /**
     * @return array<string, int>
     */
    public function countByStatusForPeriod(int $periodId): array
    {
        $statement = $this->pdo->prepare(
            'SELECT status, COUNT(*) AS total
             FROM submissions
             WHERE period_id = ?
             GROUP BY status'
        );
        $statement->execute([$periodId]);

        $counts = [];

        foreach ($statement->fetchAll() as $row) {
            $counts[(string) $row['status']] = (int) $row['total'];
        }

        return $counts;
    }

    private function detailedSelectSql(): string
    {
        return 'SELECT
                    s.id,
                    s.student_id,
                    s.lecturer_id,
                    s.period_id,
                    s.title,
                    s.description,
                    s.status,
                    s.rejection_reason,
                    s.submitted_at,
                    s.updated_at,
                    st.nim AS student_nim,
                    st.name AS student_name,
                    st.user_id AS student_user_id,
                    st.photo_path AS student_photo_path,
                    l.name AS lecturer_name,
                    l.nidn AS lecturer_nidn,
                    l.is_active AS lecturer_is_active,
                    p.code AS period_code,
                    p.name AS period_name,
                    p.is_active AS period_is_active
                FROM submissions AS s
                JOIN students AS st ON st.id = s.student_id
                JOIN lecturers AS l ON l.id = s.lecturer_id
                JOIN periods AS p ON p.id = s.period_id';
    }
}
