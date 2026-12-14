<?php

declare(strict_types=1);

namespace SiTA\Controllers;

use SiTA\Middleware\AuthMiddleware;
use SiTA\Services\ProfileService;
use SiTA\Utils\Request;
use SiTA\Utils\Response;
use SiTA\Utils\Validator;

final class ProfileController
{
    public function __construct(
        private readonly ProfileService $service,
        private readonly AuthMiddleware $auth
    ) {
    }

    public function show(): void
    {
        $session = $this->auth->student();

        Response::success('Profil berhasil diambil.', $this->service->get((int) $session['user']['id']));
    }

    public function update(): void
    {
        $session = $this->auth->student();
        $data = Request::json();

        Validator::rejectFields(
            $data,
            ['nim', 'username', 'password', 'role', 'user_id', 'is_active', 'password_hash', 'photo', 'photo_path'],
            'Endpoint ini hanya mengubah nama dan program studi.'
        );

        $name = Validator::requiredString($data, 'name', 100);
        $studyProgram = Validator::requiredString($data, 'study_program', 100);

        Response::success(
            'Profil berhasil diperbarui.',
            $this->service->update((int) $session['user']['id'], $name, $studyProgram)
        );
    }

    public function uploadPhoto(): void
    {
        $session = $this->auth->student();

        Response::success(
            'Foto profil berhasil diperbarui.',
            $this->service->uploadPhoto((int) $session['user']['id'], $_FILES['photo'] ?? null)
        );
    }

    public function deletePhoto(): void
    {
        $session = $this->auth->student();

        Response::success(
            'Foto profil berhasil dihapus.',
            $this->service->deletePhoto((int) $session['user']['id'])
        );
    }

    public function uploadKaprodiPhoto(): void
    {
        $user = $this->auth->requireRole('KAPRODI');

        Response::success(
            'Foto profil Kaprodi berhasil diperbarui.',
            $this->service->uploadKaprodiPhoto((int) $user['id'], $_FILES['photo'] ?? null)
        );
    }

    public function deleteKaprodiPhoto(): void
    {
        $user = $this->auth->requireRole('KAPRODI');

        Response::success(
            'Foto profil Kaprodi berhasil dihapus.',
            $this->service->deleteKaprodiPhoto((int) $user['id'])
        );
    }
}
