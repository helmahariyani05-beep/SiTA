<?php

declare(strict_types=1);

return [
    ['GET', '/lecturers', [$lecturerController, 'indexForStudents']],
    ['GET', '/kaprodi/lecturers', [$lecturerController, 'indexForKaprodi']],
    ['POST', '/kaprodi/lecturers', [$lecturerController, 'store']],
    ['PUT', '/kaprodi/lecturers/{id}', [$lecturerController, 'update']],
    ['PUT', '/kaprodi/lecturers/{id}/quota', [$lecturerController, 'updateQuota']],
];
