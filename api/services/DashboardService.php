<?php

declare(strict_types=1);

namespace SiTA\Services;

use SiTA\Repositories\LecturerRepository;
use SiTA\Repositories\PeriodRepository;
use SiTA\Repositories\QuotaRepository;
use SiTA\Repositories\StudentRepository;
use SiTA\Repositories\SubmissionRepository;
use SiTA\Utils\ApiException;

final class DashboardService
{
    public function __construct(
        private readonly StudentRepository $students,
        private readonly LecturerRepository $lecturers,
        private readonly PeriodRepository $periods,
        private readonly QuotaRepository $quotas,
        private readonly SubmissionRepository $submissions
    ) {
    }

    public function getSummary(): array
    {
        $period = $this->periods->findActive();

        if ($period === null) {
            throw new ApiException(409, 'NO_ACTIVE_PERIOD', 'Tidak ada periode tugas akhir yang aktif.');
        }

        $periodId = (int) $period['id'];
        $statusCounts = $this->submissions->countByStatusForPeriod($periodId);
        $pending = $statusCounts['PENDING'] ?? 0;
        $approved = $statusCounts['APPROVED'] ?? 0;
        $rejected = $statusCounts['REJECTED'] ?? 0;
        $totalQuota = $this->quotas->sumForPeriod($periodId);

        return [
            'period' => [
                'id' => $periodId,
                'code' => (string) $period['code'],
                'name' => (string) $period['name'],
                'start_date' => (string) $period['start_date'],
                'end_date' => (string) $period['end_date'],
            ],
            'students' => [
                'total' => $this->students->countAll(),
            ],
            'lecturers' => [
                'total' => $this->lecturers->countAll(),
                'active' => $this->lecturers->countActive(),
            ],
            'submissions' => [
                'total' => array_sum($statusCounts),
                'pending' => $pending,
                'approved' => $approved,
                'rejected' => $rejected,
            ],
            'quota' => [
                'total' => $totalQuota,
                'used' => $approved,
                'remaining' => max(0, $totalQuota - $approved),
            ],
        ];
    }
}
