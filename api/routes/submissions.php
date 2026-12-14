<?php

declare(strict_types=1);

return [
    ['POST', '/submissions', [$submissionController, 'store']],
    ['GET', '/submissions/my', [$submissionController, 'my']],
    ['GET', '/kaprodi/submissions', [$submissionController, 'indexForKaprodi']],
    ['PUT', '/kaprodi/submissions/{id}/approve', [$submissionController, 'approve']],
    ['PUT', '/kaprodi/submissions/{id}/reject', [$submissionController, 'reject']],
];
