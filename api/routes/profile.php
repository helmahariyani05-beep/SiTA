<?php

declare(strict_types=1);

return [
    ['GET', '/profile', [$profileController, 'show']],
    ['PUT', '/profile', [$profileController, 'update']],
    ['POST', '/profile/photo', [$profileController, 'uploadPhoto']],
    ['DELETE', '/profile/photo', [$profileController, 'deletePhoto']],
    ['POST', '/kaprodi/profile/photo', [$profileController, 'uploadKaprodiPhoto']],
    ['DELETE', '/kaprodi/profile/photo', [$profileController, 'deleteKaprodiPhoto']],
];
