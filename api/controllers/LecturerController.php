<?php

declare(strict_types=1);

namespace SiTA\Controllers;

use SiTA\Middleware\AuthMiddleware;
use SiTA\Services\LecturerService;
use SiTA\Utils\ApiException;
use SiTA\Utils\Request;
use SiTA\Utils\Response;
use SiTA\Utils\Validator;

final class LecturerController
{
    public function __construct(
        private readonly LecturerService $service,
        private readonly AuthMiddleware $auth
    ) {
    }

    public function indexForStudents(): void
    {
        $this->auth->requireRole('MAHASISWA');

        Response::success('Daftar dosen berhasil diambil.', $this->service->listForStudents());
    }

    public function indexForKaprodi(): void
    {
        $this->auth->requireRole('KAPRODI');

        Response::success('Daftar dosen berhasil diambil.', $this->service->listForKaprodi());
    }

    public function store(): void
    {
        $this->auth->requireRole('KAPRODI');
        $data = Request::json();

        $this->rejectQuotaField($data);

        $name = Validator::requiredString($data, 'name', 100);
        $nidn = Validator::nidn($data);
        $expertise = Validator::requiredString($data, 'expertise', 150);
        $isActive = Validator::optionalBoolean($data, 'is_active', true);

        $lecturer = $this->service->create($name, $nidn, $expertise, $isActive);

        Response::success('Dosen berhasil ditambahkan.', $lecturer, 201);
    }

    public function update(array $params): void
    {
        $this->auth->requireRole('KAPRODI');
        $lecturerId = Validator::routeId($params['id'] ?? '');
        $data = Request::json();

        $this->rejectQuotaField($data);

        if (!array_key_exists('is_active', $data)) {
            throw new ApiException(400, 'VALIDATION_ERROR', 'Field is_active wajib diisi.');
        }

        $name = Validator::requiredString($data, 'name', 100);
        $nidn = Validator::nidn($data);
        $expertise = Validator::requiredString($data, 'expertise', 150);
        $isActive = Validator::optionalBoolean($data, 'is_active', true);

        $lecturer = $this->service->update($lecturerId, $name, $nidn, $expertise, $isActive);

        Response::success('Data dosen berhasil diperbarui.', $lecturer);
    }

    public function updateQuota(array $params): void
    {
        $this->auth->requireRole('KAPRODI');
        $lecturerId = Validator::routeId($params['id'] ?? '');
        $data = Request::json();
        $quota = Validator::requiredInt($data, 'quota', 0, 2147483647);

        $result = $this->service->updateQuota($lecturerId, $quota);

        Response::success('Kuota dosen berhasil diperbarui.', $result);
    }

    private function rejectQuotaField(array $data): void
    {
        Validator::rejectFields(
            $data,
            ['quota'],
            'Kuota tidak dapat diubah melalui endpoint data dosen. Gunakan endpoint kuota.'
        );
    }
}
