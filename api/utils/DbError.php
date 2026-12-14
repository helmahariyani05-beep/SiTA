<?php

declare(strict_types=1);

namespace SiTA\Utils;

use PDOException;
use Throwable;

final class DbError
{
    public static function driverCode(Throwable $exception): int
    {
        if (!$exception instanceof PDOException) {
            return 0;
        }

        return (int) ($exception->errorInfo[1] ?? 0);
    }

    public static function isDuplicate(Throwable $exception): bool
    {
        return $exception instanceof PDOException
            && ($exception->getCode() === '23000' || $exception->getCode() === 23000)
            && self::driverCode($exception) === 1062;
    }

    public static function duplicateConstraint(Throwable $exception): ?string
    {
        if (!self::isDuplicate($exception)) {
            return null;
        }

        $knownConstraints = [
            'uq_users_username',
            'uq_students_nim',
            'uq_lecturers_nidn',
            'uq_submissions_active_student',
        ];

        foreach ($knownConstraints as $constraint) {
            if (str_contains($exception->getMessage(), $constraint)) {
                return $constraint;
            }
        }

        return 'unknown';
    }

    public static function isCheckConstraint(Throwable $exception): bool
    {
        return in_array(self::driverCode($exception), [3819, 4025], true);
    }

    public static function isForeignKey(Throwable $exception): bool
    {
        return in_array(self::driverCode($exception), [1451, 1452], true);
    }

    public static function isDeadlock(Throwable $exception): bool
    {
        return self::driverCode($exception) === 1213
            || ($exception instanceof PDOException && $exception->getCode() === '40001');
    }

    public static function isLockWaitTimeout(Throwable $exception): bool
    {
        return self::driverCode($exception) === 1205;
    }

    public static function isTransactionConflict(Throwable $exception): bool
    {
        return self::isDeadlock($exception) || self::isLockWaitTimeout($exception);
    }
}
