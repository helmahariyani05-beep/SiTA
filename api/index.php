<?php

declare(strict_types=1);

use SiTA\Controllers\AuthController;
use SiTA\Controllers\DashboardController;
use SiTA\Controllers\LecturerController;
use SiTA\Controllers\ProfileController;
use SiTA\Controllers\StudentManagementController;
use SiTA\Controllers\SubmissionController;
use SiTA\Middleware\AuthMiddleware;
use SiTA\Repositories\HistoryRepository;
use SiTA\Repositories\LecturerRepository;
use SiTA\Repositories\PeriodRepository;
use SiTA\Repositories\QuotaRepository;
use SiTA\Repositories\StudentRepository;
use SiTA\Repositories\SubmissionRepository;
use SiTA\Repositories\UserRepository;
use SiTA\Services\AuthService;
use SiTA\Services\DashboardService;
use SiTA\Services\LecturerService;
use SiTA\Services\ProfileService;
use SiTA\Services\StudentManagementService;
use SiTA\Services\SubmissionService;
use SiTA\Utils\Database;
use SiTA\Utils\Request;
use SiTA\Utils\Router;

require __DIR__ . '/bootstrap.php';
require __DIR__ . '/config/session.php';

$database = new Database(require __DIR__ . '/config/database.php');
$pdo = $database->pdo();

$users = new UserRepository($pdo);
$students = new StudentRepository($pdo);
$lecturers = new LecturerRepository($pdo);
$periods = new PeriodRepository($pdo);
$quotas = new QuotaRepository($pdo);
$submissions = new SubmissionRepository($pdo);
$history = new HistoryRepository($pdo);

$auth = new AuthMiddleware($users, $students);

$authService = new AuthService($users, $students);
$profileService = new ProfileService($students, $users);
$studentService = new StudentManagementService($database, $users, $students);
$lecturerService = new LecturerService($database, $lecturers, $periods, $quotas, $submissions);
$submissionService = new SubmissionService(
    $database,
    $students,
    $periods,
    $lecturers,
    $quotas,
    $submissions,
    $history
);
$dashboardService = new DashboardService($students, $lecturers, $periods, $quotas, $submissions);

$authController = new AuthController($authService, $auth);
$profileController = new ProfileController($profileService, $auth);
$studentController = new StudentManagementController($studentService, $auth);
$lecturerController = new LecturerController($lecturerService, $auth);
$submissionController = new SubmissionController($submissionService, $auth);
$dashboardController = new DashboardController($dashboardService, $auth);

$routeDefinitions = array_merge(
    require __DIR__ . '/routes/auth.php',
    require __DIR__ . '/routes/profile.php',
    require __DIR__ . '/routes/students.php',
    require __DIR__ . '/routes/lecturers.php',
    require __DIR__ . '/routes/submissions.php',
    require __DIR__ . '/routes/dashboard.php'
);

$router = new Router();

foreach ($routeDefinitions as [$method, $path, $handler]) {
    $router->add($method, $path, $handler);
}

$router->dispatch(Request::method(), Request::path());
