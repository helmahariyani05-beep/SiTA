<?php

declare(strict_types=1);

return [
    ['POST', '/auth/login', [$authController, 'login']],
    ['POST', '/auth/logout', [$authController, 'logout']],
    ['GET', '/auth/me', [$authController, 'me']],
];
