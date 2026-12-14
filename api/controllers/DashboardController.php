<?php

declare(strict_types=1);

namespace SiTA\Controllers;

use SiTA\Middleware\AuthMiddleware;
use SiTA\Services\DashboardService;
use SiTA\Utils\Response;

final class DashboardController
{
    public function __construct(
        private readonly DashboardService $service,
        private readonly AuthMiddleware $auth
    ) {
    }

    public function index(): void
    {
        $this->auth->requireRole('KAPRODI');

        Response::success('Statistik dashboard berhasil diambil.', $this->service->getSummary());
    }
}
