<?php

declare(strict_types=1);

return [
    ['GET', '/kaprodi/students', [$studentController, 'index']],
    ['POST', '/kaprodi/students', [$studentController, 'store']],
    ['PUT', '/kaprodi/students/{id}', [$studentController, 'update']],
];
