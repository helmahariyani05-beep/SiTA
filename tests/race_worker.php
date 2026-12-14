<?php

declare(strict_types=1);

require __DIR__ . '/bootstrap_test.php';

use SiTA\Utils\ApiException;

$submissionId = (int) ($argv[1] ?? 0);
$barrierFile = $argv[2] ?? '';

// Barrier sederhana agar seluruh worker memulai approval hampir bersamaan.
if ($barrierFile !== '') {
    $deadline = microtime(true) + 15.0;
    while (!is_file($barrierFile)) {
        if (microtime(true) > $deadline) {
            break;
        }
        usleep(5000);
    }
}

$service = sitaSubmissionService(sitaTestDatabase());

try {
    $result = $service->approve($submissionId, 1);
    echo json_encode([
        'submission_id' => $submissionId,
        'ok' => true,
        'status' => $result['status'] ?? null,
    ], JSON_UNESCAPED_UNICODE) . "\n";
    exit(0);
} catch (ApiException $exception) {
    echo json_encode([
        'submission_id' => $submissionId,
        'ok' => false,
        'code' => $exception->getErrorCode(),
        'data' => $exception->getErrorData(),
    ], JSON_UNESCAPED_UNICODE) . "\n";
    exit(0);
} catch (Throwable $exception) {
    echo json_encode([
        'submission_id' => $submissionId,
        'ok' => false,
        'code' => 'UNEXPECTED',
        'message' => $exception->getMessage(),
    ], JSON_UNESCAPED_UNICODE) . "\n";
    exit(1);
}
