<?php

declare(strict_types=1);

namespace SiTA\Services;

use PDOException;
use SiTA\Repositories\LecturerRepository;
use SiTA\Repositories\PeriodRepository;
use SiTA\Repositories\QuotaRepository;
use SiTA\Repositories\SubmissionRepository;
use SiTA\Utils\ApiException;
use SiTA\Utils\Database;
use SiTA\Utils\DbError;

final class LecturerService
{
    public function __construct(
        private readonly Database $database,
        private readonly LecturerRepository $lecturers,
        private readonly PeriodRepository $periods,
        private readonly QuotaRepository $quotas,
        private readonly SubmissionRepository $submissions
    ) {
    }

    public function listForStudents(): array
    {
        return $this->listWithActivePeriod(true);
    }

    public function listForKaprodi(): array
    {
        return $this->listWithActivePeriod(false);
    }

    private function listWithActivePeriod(bool $onlyActive): array
    {
        $period = $this->requireActivePeriod();

        return [
            'period' => [
                'id' => (int) $period['id'],
                'code' => (string) $period['code'],
                'name' => (string) $period['name'],
                'start_date' => (string) $period['start_date'],
                'end_date' => (string) $period['end_date'],
            ],
            'lecturers' => array_map(
                fn (array $lecturer): array => $this->normalizeUsage($lecturer),
                $this->lecturers->listWithUsage((int) $period['id'], $onlyActive)
            ),
        ];
    }

    public function create(string $name, string $nidn, string $expertise, bool $isActive): array
    {
        if ($this->lecturers->existsNidn($nidn)) {
            throw new ApiException(409, 'NIDN_TAKEN', 'NIDN sudah digunakan.');
        }

        try {
            $lecturerId = $this->lecturers->create($name, $nidn, $expertise, $isActive);
        } catch (PDOException $exception) {
            throw $this->mapLecturerWriteException($exception);
        }

        return $this->findLecturerOrFail($lecturerId);
    }

    public function update(
        int $lecturerId,
        string $name,
        string $nidn,
        string $expertise,
        bool $isActive
    ): array {
        try {
            $this->database->transaction(function () use (
                $lecturerId,
                $name,
                $nidn,
                $expertise,
                $isActive
            ): void {
                $lecturer = $this->lecturers->findById($lecturerId, true);

                if ($lecturer === null) {
                    throw new ApiException(404, 'NOT_FOUND', 'Dosen tidak ditemukan.');
                }

                if ($this->lecturers->existsNidn($nidn, $lecturerId)) {
                    throw new ApiException(409, 'NIDN_TAKEN', 'NIDN sudah digunakan.');
                }

                // Baris dosen tetap dikunci saat perubahan status aktif agar
                // tidak berjalan bersamaan dengan approval atau perubahan kuota.
                $this->lecturers->update($lecturerId, $name, $nidn, $expertise, $isActive);
            }, 2);
        } catch (PDOException $exception) {
            throw $this->mapLecturerWriteException($exception);
        }

        return $this->findLecturerOrFail($lecturerId);
    }

    public function updateQuota(int $lecturerId, int $quota): array
    {
        try {
            $result = $this->database->transaction(function () use ($lecturerId, $quota): array {
                $period = $this->periods->findActive();

                if ($period === null) {
                    throw new ApiException(409, 'NO_ACTIVE_PERIOD', 'Tidak ada periode tugas akhir yang aktif.');
                }

                $lecturer = $this->lecturers->findById($lecturerId, true);

                if ($lecturer === null) {
                    throw new ApiException(404, 'NOT_FOUND', 'Dosen tidak ditemukan.');
                }

                $approvedCount = $this->submissions->countApprovedByLecturerPeriod(
                    $lecturerId,
                    (int) $period['id']
                );

                if ($quota < $approvedCount) {
                    throw new ApiException(
                        409,
                        'QUOTA_BELOW_APPROVED',
                        'Kuota tidak boleh lebih kecil dari jumlah pengajuan yang sudah disetujui.',
                        [
                            'approved_count' => $approvedCount,
                            'requested_quota' => $quota,
                        ]
                    );
                }

                $this->quotas->upsert($lecturerId, (int) $period['id'], $quota);

                return [
                    'lecturer_id' => $lecturerId,
                    'period_id' => (int) $period['id'],
                    'quota' => $quota,
                    'approved_count' => $approvedCount,
                    'remaining_quota' => $quota - $approvedCount,
                ];
            }, 2);
        } catch (PDOException $exception) {
            throw $this->mapLecturerWriteException($exception);
        }

        return $result;
    }

    private function findLecturerOrFail(int $lecturerId): array
    {
        $lecturer = $this->lecturers->findById($lecturerId);

        if ($lecturer === null) {
            throw new ApiException(404, 'NOT_FOUND', 'Dosen tidak ditemukan.');
        }

        return $this->normalizeLecturer($lecturer);
    }

    private function requireActivePeriod(): array
    {
        $period = $this->periods->findActive();

        if ($period === null) {
            throw new ApiException(409, 'NO_ACTIVE_PERIOD', 'Tidak ada periode tugas akhir yang aktif.');
        }

        return $period;
    }

    private function normalizeLecturer(array $lecturer): array
    {
        return [
            'id' => (int) $lecturer['id'],
            'name' => (string) $lecturer['name'],
            'nidn' => (string) $lecturer['nidn'],
            'expertise' => (string) $lecturer['expertise'],
            'is_active' => (bool) $lecturer['is_active'],
        ];
    }

    private function normalizeUsage(array $lecturer): array
    {
        $quota = (int) $lecturer['quota'];
        $approvedCount = (int) $lecturer['approved_count'];

        return [
            'id' => (int) $lecturer['id'],
            'name' => (string) $lecturer['name'],
            'nidn' => (string) $lecturer['nidn'],
            'expertise' => (string) $lecturer['expertise'],
            'is_active' => (bool) $lecturer['is_active'],
            'quota' => $quota,
            'approved_count' => $approvedCount,
            'pending_count' => (int) $lecturer['pending_count'],
            'remaining_quota' => max(0, $quota - $approvedCount),
        ];
    }

    private function mapLecturerWriteException(PDOException $exception): ApiException
    {
        if (DbError::isDuplicate($exception)) {
            return new ApiException(409, 'NIDN_TAKEN', 'NIDN sudah digunakan.');
        }

        if (DbError::isTransactionConflict($exception)) {
            return new ApiException(409, 'TRANSACTION_CONFLICT', 'Transaksi sedang bertabrakan. Silakan coba lagi.');
        }

        if (DbError::isCheckConstraint($exception) || DbError::isForeignKey($exception)) {
            return new ApiException(400, 'VALIDATION_ERROR', 'Data dosen tidak valid.');
        }

        error_log('[SiTA] Gagal memproses data dosen: ' . $exception->getMessage());

        return new ApiException(500, 'INTERNAL_ERROR', 'Data dosen gagal diproses.');
    }
}
