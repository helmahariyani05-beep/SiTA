<?php

declare(strict_types=1);

namespace SiTA\Controllers;

use SiTA\Middleware\AuthMiddleware;
use SiTA\Services\StudentManagementService;
use SiTA\Utils\Request;
use SiTA\Utils\Response;
use SiTA\Utils\Validator;

final class StudentManagementController
{
    public function __construct(
        private readonly StudentManagementService $service,
        private readonly AuthMiddleware $auth
    ) {
    }

    public function index(): void
    {
        $this->auth->requireRole('KAPRODI');

        Response::success('Daftar mahasiswa berhasil diambil.', $this->service->list());
    }

    public function store(): void
    {
        $this->auth->requireRole('KAPRODI');
        $data = Request::json();

        Validator::rejectFields(
            $data,
            ['role', 'user_id', 'is_active', 'password_hash'],
            'Field role, user_id, is_active, dan password_hash ditetapkan oleh server.'
        );

        $username = Validator::username($data);
        $password = Validator::newPassword($data);
        $nim = Validator::nim($data);
        $name = Validator::requiredString($data, 'name', 100);
        $studyProgram = Validator::requiredString($data, 'study_program', 100);

        $student = $this->service->create(
            $username,
            $password,
            $nim,
            $name,
            $studyProgram
        );

        Response::success('Akun mahasiswa berhasil dibuat.', $student, 201);
    }

    public function update(array $params): void
    {
        $this->auth->requireRole('KAPRODI');
        $studentId = Validator::routeId($params['id'] ?? '');
        $data = Request::json();

        Validator::rejectFields(
            $data,
            ['username', 'password', 'role', 'user_id', 'is_active', 'password_hash'],
            'Endpoint ini hanya mengubah data akademik mahasiswa (nim, name, study_program).'
        );

        $nim = Validator::nim($data);
        $name = Validator::requiredString($data, 'name', 100);
        $studyProgram = Validator::requiredString($data, 'study_program', 100);

        $student = $this->service->update($studentId, $nim, $name, $studyProgram);

        Response::success('Data mahasiswa berhasil diperbarui.', $student);
    }
}
