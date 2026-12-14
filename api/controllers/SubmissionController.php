<?php

declare(strict_types=1);

namespace SiTA\Controllers;

use SiTA\Middleware\AuthMiddleware;
use SiTA\Services\SubmissionService;
use SiTA\Utils\ApiException;
use SiTA\Utils\Request;
use SiTA\Utils\Response;
use SiTA\Utils\Validator;

final class SubmissionController
{
    public function __construct(
        private readonly SubmissionService $service,
        private readonly AuthMiddleware $auth
    ) {
    }

    public function store(): void
    {
        $user = $this->auth->requireRole('MAHASISWA');
        $data = Request::json();

        Validator::rejectFields(
            $data,
            ['student_id', 'period_id', 'status', 'rejection_reason'],
            'Field student_id, period_id, status, dan rejection_reason ditetapkan oleh server.'
        );

        $title = Validator::requiredString($data, 'title', 255);
        $description = Validator::requiredString($data, 'description', 10000);
        $lecturerId = Validator::requiredInt($data, 'lecturer_id', 1, PHP_INT_MAX);

        $submission = $this->service->createForStudent(
            (int) $user['id'],
            $title,
            $description,
            $lecturerId
        );

        Response::success('Pengajuan berhasil dibuat.', $submission, 201);
    }

    public function my(): void
    {
        $user = $this->auth->requireRole('MAHASISWA');

        Response::success(
            'Daftar pengajuan berhasil diambil.',
            $this->service->listMine((int) $user['id'])
        );
    }

    public function indexForKaprodi(): void
    {
        $this->auth->requireRole('KAPRODI');
        $status = Validator::optionalSubmissionStatus(Request::query('status'));

        Response::success(
            'Daftar pengajuan berhasil diambil.',
            $this->service->listForKaprodi($status)
        );
    }

    public function approve(array $params): void
    {
        $user = $this->auth->requireRole('KAPRODI');
        $submissionId = Validator::routeId($params['id'] ?? '');
        $data = Request::json();

        if ($data !== []) {
            throw new ApiException(
                400,
                'VALIDATION_ERROR',
                'Endpoint persetujuan tidak menerima body request.'
            );
        }

        $submission = $this->service->approve($submissionId, (int) $user['id']);

        Response::success('Pengajuan berhasil disetujui.', $submission);
    }

    public function reject(array $params): void
    {
        $user = $this->auth->requireRole('KAPRODI');
        $submissionId = Validator::routeId($params['id'] ?? '');
        $data = Request::json();
        $reason = Validator::requiredString($data, 'rejection_reason', 500);

        $submission = $this->service->reject($submissionId, (int) $user['id'], $reason);

        Response::success('Pengajuan berhasil ditolak.', $submission);
    }
}
