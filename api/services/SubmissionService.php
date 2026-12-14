<?php

declare(strict_types=1);

namespace SiTA\Services;

use PDOException;
use SiTA\Repositories\HistoryRepository;
use SiTA\Repositories\LecturerRepository;
use SiTA\Repositories\PeriodRepository;
use SiTA\Repositories\QuotaRepository;
use SiTA\Repositories\StudentRepository;
use SiTA\Repositories\SubmissionRepository;
use SiTA\Utils\ApiException;
use SiTA\Utils\Database;
use SiTA\Utils\DbError;

final class SubmissionService
{
    private const AUTO_REJECT_QUOTA_FULL =
        'Ditolak otomatis: kuota dosen pada periode ini sudah penuh.';

    public function __construct(
        private readonly Database $database,
        private readonly StudentRepository $students,
        private readonly PeriodRepository $periods,
        private readonly LecturerRepository $lecturers,
        private readonly QuotaRepository $quotas,
        private readonly SubmissionRepository $submissions,
        private readonly HistoryRepository $history
    ) {
    }

    public function createForStudent(
        int $userId,
        string $title,
        string $description,
        int $lecturerId
    ): array {
        $student = $this->studentOrFail($userId);

        try {
            $submissionId = $this->database->transaction(function () use (
                $student,
                $userId,
                $title,
                $description,
                $lecturerId
            ): int {
                $period = $this->periods->findActive();

                if ($period === null) {
                    throw new ApiException(409, 'NO_ACTIVE_PERIOD', 'Tidak ada periode tugas akhir yang aktif.');
                }

                // Kunci baris dosen agar pemeriksaan kuota saat pembuatan
                // konsisten dengan proses persetujuan yang juga mengunci dosen.
                $lecturer = $this->lecturers->findById($lecturerId, true);

                if ($lecturer === null) {
                    throw new ApiException(404, 'NOT_FOUND', 'Dosen tidak ditemukan.');
                }

                if ((int) $lecturer['is_active'] !== 1) {
                    throw new ApiException(409, 'LECTURER_INACTIVE', 'Dosen yang dipilih sedang tidak aktif.');
                }

                $activeSubmission = $this->submissions->findActiveByStudentPeriod(
                    (int) $student['id'],
                    (int) $period['id']
                );

                if ($activeSubmission !== null) {
                    throw new ApiException(
                        409,
                        'ACTIVE_SUBMISSION_EXISTS',
                        'Mahasiswa sudah memiliki pengajuan aktif pada periode ini.'
                    );
                }

                $quotaRow = $this->quotas->findByLecturerAndPeriod(
                    $lecturerId,
                    (int) $period['id']
                );
                $quota = $quotaRow === null ? 0 : (int) $quotaRow['quota'];
                $approvedCount = $this->submissions->countApprovedByLecturerPeriod(
                    $lecturerId,
                    (int) $period['id']
                );

                $submissionId = $this->submissions->create(
                    (int) $student['id'],
                    $lecturerId,
                    (int) $period['id'],
                    $title,
                    $description
                );

                $this->history->create(
                    $submissionId,
                    null,
                    'PENDING',
                    $userId,
                    'Pengajuan dibuat oleh mahasiswa.'
                );

                // FCFS: jika kuota sudah penuh saat pengajuan dibuat,
                // pengajuan langsung ditolak otomatis.
                if ($approvedCount >= $quota) {
                    $this->submissions->reject($submissionId, self::AUTO_REJECT_QUOTA_FULL);
                    $this->history->create(
                        $submissionId,
                        'PENDING',
                        'REJECTED',
                        $userId,
                        self::AUTO_REJECT_QUOTA_FULL
                    );
                }

                return $submissionId;
            });
        } catch (PDOException $exception) {
            throw $this->mapSubmissionWriteException($exception);
        }

        return $this->detailOrFail($submissionId);
    }

    public function listMine(int $userId): array
    {
        $student = $this->studentOrFail($userId);
        $rows = $this->submissions->findDetailedByStudent((int) $student['id']);
        $histories = $this->history->findBySubmissionIds(
            array_map(static fn (array $row): int => (int) $row['id'], $rows)
        );

        return array_map(
            fn (array $row): array => $this->normalizeDetail(
                $row,
                $histories[(int) $row['id']] ?? []
            ),
            $rows
        );
    }

    public function listForKaprodi(?string $status): array
    {
        $period = $this->requireActivePeriod();
        $rows = $this->submissions->listDetailedByPeriod((int) $period['id'], $status);
        $histories = $this->history->findBySubmissionIds(
            array_map(static fn (array $row): int => (int) $row['id'], $rows)
        );

        return array_map(
            fn (array $row): array => $this->normalizeDetail(
                $row,
                $histories[(int) $row['id']] ?? []
            ),
            $rows
        );
    }

    public function approve(int $submissionId, int $kaprodiUserId): array
    {
        try {
            $this->database->transaction(function () use ($submissionId, $kaprodiUserId): void {
                // Pembacaan awal hanya untuk menentukan dosen. Semua validasi
                // diulang setelah lock dosen dan lock pengajuan diperoleh.
                $preview = $this->submissions->findById($submissionId);

                if ($preview === null) {
                    throw new ApiException(404, 'NOT_FOUND', 'Pengajuan tidak ditemukan.');
                }

                $lecturer = $this->lecturers->findById((int) $preview['lecturer_id'], true);

                if ($lecturer === null) {
                    throw new ApiException(404, 'NOT_FOUND', 'Dosen pembimbing tidak ditemukan.');
                }

                if ((int) $lecturer['is_active'] !== 1) {
                    throw new ApiException(409, 'LECTURER_INACTIVE', 'Dosen pembimbing sedang tidak aktif.');
                }

                $submission = $this->submissions->findByIdForUpdate($submissionId);

                if ($submission === null) {
                    throw new ApiException(404, 'NOT_FOUND', 'Pengajuan tidak ditemukan.');
                }

                if ((int) $submission['lecturer_id'] !== (int) $lecturer['id']) {
                    throw new ApiException(
                        409,
                        'TRANSACTION_CONFLICT',
                        'Data pengajuan berubah saat diproses. Silakan coba lagi.'
                    );
                }

                if ($submission['status'] !== 'PENDING') {
                    throw new ApiException(
                        409,
                        'SUBMISSION_ALREADY_PROCESSED',
                        'Pengajuan sudah diproses sebelumnya.'
                    );
                }

                $period = $this->periods->findActive();

                if ($period === null) {
                    throw new ApiException(409, 'NO_ACTIVE_PERIOD', 'Tidak ada periode tugas akhir yang aktif.');
                }

                if ((int) $submission['period_id'] !== (int) $period['id']) {
                    throw new ApiException(
                        409,
                        'PERIOD_NOT_ACTIVE',
                        'Pengajuan tidak berada pada periode yang aktif.'
                    );
                }

                $otherApproved = $this->submissions->findApprovedOther(
                    (int) $submission['student_id'],
                    (int) $submission['period_id'],
                    $submissionId
                );

                if ($otherApproved !== null) {
                    throw new ApiException(
                        409,
                        'ACTIVE_SUBMISSION_EXISTS',
                        'Mahasiswa sudah memiliki pengajuan yang disetujui pada periode ini.'
                    );
                }

                // FCFS: pengajuan yang lebih baru tidak boleh disetujui
                // selama masih ada pengajuan PENDING yang lebih awal untuk
                // dosen dan periode yang sama.
                $earlierPendingId = $this->submissions->findEarlierPendingId(
                    (int) $submission['lecturer_id'],
                    (int) $submission['period_id'],
                    (string) $submission['submitted_at'],
                    $submissionId
                );

                if ($earlierPendingId !== null) {
                    throw new ApiException(
                        409,
                        'FCFS_ORDER_VIOLATION',
                        'Masih ada pengajuan yang lebih awal menunggu diproses untuk dosen ini.',
                        ['blocking_submission_id' => $earlierPendingId]
                    );
                }

                $approvedCount = $this->submissions->countApprovedByLecturerPeriod(
                    (int) $submission['lecturer_id'],
                    (int) $submission['period_id']
                );

                $quotaRow = $this->quotas->findByLecturerAndPeriod(
                    (int) $submission['lecturer_id'],
                    (int) $submission['period_id']
                );
                $quota = $quotaRow === null ? 0 : (int) $quotaRow['quota'];

                if ($approvedCount >= $quota) {
                    throw new ApiException(
                        409,
                        'QUOTA_FULL',
                        'Kuota dosen sudah penuh.',
                        [
                            'lecturer_id' => (int) $submission['lecturer_id'],
                            'quota' => $quota,
                            'approved_count' => $approvedCount,
                        ]
                    );
                }

                if (!$this->submissions->approve($submissionId)) {
                    throw new ApiException(
                        409,
                        'SUBMISSION_ALREADY_PROCESSED',
                        'Pengajuan sudah diproses sebelumnya.'
                    );
                }

                $this->history->create(
                    $submissionId,
                    'PENDING',
                    'APPROVED',
                    $kaprodiUserId,
                    'Pengajuan disetujui oleh Kaprodi.'
                );

                // Jika persetujuan ini membuat kuota penuh, seluruh
                // pengajuan PENDING lain pada dosen dan periode yang sama
                // ditolak otomatis.
                if ($approvedCount + 1 >= $quota) {
                    $this->autoRejectPendingForLecturer(
                        (int) $submission['lecturer_id'],
                        (int) $submission['period_id'],
                        $submissionId,
                        $kaprodiUserId
                    );
                }
            }, 2);
        } catch (PDOException $exception) {
            throw $this->mapSubmissionWriteException($exception);
        }

        return $this->detailOrFail($submissionId);
    }

    public function reject(int $submissionId, int $kaprodiUserId, string $reason): array
    {
        try {
            $this->database->transaction(function () use (
                $submissionId,
                $kaprodiUserId,
                $reason
            ): void {
                // Penolakan tidak mengunci dosen karena tidak mengubah kuota.
                $submission = $this->submissions->findByIdForUpdate($submissionId);

                if ($submission === null) {
                    throw new ApiException(404, 'NOT_FOUND', 'Pengajuan tidak ditemukan.');
                }

                if ($submission['status'] !== 'PENDING') {
                    throw new ApiException(
                        409,
                        'SUBMISSION_ALREADY_PROCESSED',
                        'Pengajuan sudah diproses sebelumnya.'
                    );
                }

                $period = $this->periods->findActive();

                if ($period === null) {
                    throw new ApiException(409, 'NO_ACTIVE_PERIOD', 'Tidak ada periode tugas akhir yang aktif.');
                }

                if ((int) $submission['period_id'] !== (int) $period['id']) {
                    throw new ApiException(
                        409,
                        'PERIOD_NOT_ACTIVE',
                        'Pengajuan tidak berada pada periode yang aktif.'
                    );
                }

                if (!$this->submissions->reject($submissionId, $reason)) {
                    throw new ApiException(
                        409,
                        'SUBMISSION_ALREADY_PROCESSED',
                        'Pengajuan sudah diproses sebelumnya.'
                    );
                }

                $this->history->create(
                    $submissionId,
                    'PENDING',
                    'REJECTED',
                    $kaprodiUserId,
                    $reason
                );
            }, 2);
        } catch (PDOException $exception) {
            throw $this->mapSubmissionWriteException($exception);
        }

        return $this->detailOrFail($submissionId);
    }

    /**
     * Menolak otomatis seluruh pengajuan PENDING lain pada dosen dan periode
     * yang sama setelah kuota menjadi penuh. Setiap penolakan dicatat pada
     * submission_history dalam transaksi yang sama.
     */
    private function autoRejectPendingForLecturer(
        int $lecturerId,
        int $periodId,
        int $excludeSubmissionId,
        int $changedBy
    ): void {
        $pendingIds = $this->submissions->findPendingIdsForUpdate(
            $lecturerId,
            $periodId,
            $excludeSubmissionId
        );

        foreach ($pendingIds as $pendingId) {
            if ($this->submissions->reject($pendingId, self::AUTO_REJECT_QUOTA_FULL)) {
                $this->history->create(
                    $pendingId,
                    'PENDING',
                    'REJECTED',
                    $changedBy,
                    self::AUTO_REJECT_QUOTA_FULL
                );
            }
        }
    }

    private function studentOrFail(int $userId): array
    {
        $student = $this->students->findByUserId($userId);

        if ($student === null) {
            throw new ApiException(403, 'FORBIDDEN', 'Profil mahasiswa tidak ditemukan.');
        }

        return $student;
    }

    private function requireActivePeriod(): array
    {
        $period = $this->periods->findActive();

        if ($period === null) {
            throw new ApiException(409, 'NO_ACTIVE_PERIOD', 'Tidak ada periode tugas akhir yang aktif.');
        }

        return $period;
    }

    private function detailOrFail(int $submissionId): array
    {
        $submission = $this->submissions->findDetailedById($submissionId);

        if ($submission === null) {
            throw new ApiException(500, 'INTERNAL_ERROR', 'Data pengajuan tidak ditemukan setelah diproses.');
        }

        return $this->normalizeDetail(
            $submission,
            $this->history->findBySubmissionId($submissionId)
        );
    }

    private function normalizeDetail(array $submission, array $history): array
    {
        $studentPhoto = $submission['student_photo_path'] ?? null;

        return [
            'id' => (int) $submission['id'],
            'student' => [
                'id' => (int) $submission['student_id'],
                'user_id' => (int) $submission['student_user_id'],
                'nim' => (string) $submission['student_nim'],
                'name' => (string) $submission['student_name'],
                'photo' => is_string($studentPhoto) && $studentPhoto !== '' ? basename($studentPhoto) : null,
            ],
            'lecturer' => [
                'id' => (int) $submission['lecturer_id'],
                'name' => (string) $submission['lecturer_name'],
                'nidn' => (string) $submission['lecturer_nidn'],
                'is_active' => (bool) $submission['lecturer_is_active'],
            ],
            'period' => [
                'id' => (int) $submission['period_id'],
                'code' => (string) $submission['period_code'],
                'name' => (string) $submission['period_name'],
                'is_active' => (bool) $submission['period_is_active'],
            ],
            'title' => (string) $submission['title'],
            'description' => (string) $submission['description'],
            'status' => (string) $submission['status'],
            'rejection_reason' => $submission['rejection_reason'] === null
                ? null
                : (string) $submission['rejection_reason'],
            'submitted_at' => (string) $submission['submitted_at'],
            'updated_at' => (string) $submission['updated_at'],
            'history' => array_map(
                static fn (array $row): array => [
                    'id' => (int) $row['id'],
                    'old_status' => $row['old_status'] === null ? null : (string) $row['old_status'],
                    'new_status' => (string) $row['new_status'],
                    'changed_by' => (int) $row['changed_by'],
                    'changed_by_username' => (string) $row['changed_by_username'],
                    'note' => $row['note'] === null ? null : (string) $row['note'],
                    'created_at' => (string) $row['created_at'],
                ],
                $history
            ),
        ];
    }

    private function mapSubmissionWriteException(PDOException $exception): ApiException
    {
        if (DbError::isDuplicate($exception)) {
            if (DbError::duplicateConstraint($exception) === 'uq_submissions_active_student') {
                return new ApiException(
                    409,
                    'ACTIVE_SUBMISSION_EXISTS',
                    'Mahasiswa sudah memiliki pengajuan aktif pada periode ini.'
                );
            }

            return new ApiException(409, 'TRANSACTION_CONFLICT', 'Terjadi konflik data. Silakan coba lagi.');
        }

        if (DbError::isTransactionConflict($exception)) {
            return new ApiException(409, 'TRANSACTION_CONFLICT', 'Transaksi sedang bertabrakan. Silakan coba lagi.');
        }

        if (DbError::isCheckConstraint($exception) || DbError::isForeignKey($exception)) {
            return new ApiException(400, 'VALIDATION_ERROR', 'Data pengajuan tidak valid.');
        }

        error_log('[SiTA] Gagal memproses pengajuan: ' . $exception->getMessage());

        return new ApiException(500, 'INTERNAL_ERROR', 'Pengajuan gagal diproses.');
    }
}
