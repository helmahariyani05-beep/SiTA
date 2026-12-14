<?php

declare(strict_types=1);

namespace SiTA\Utils;

use PDO;
use RuntimeException;
use Throwable;

final class Database
{
    private PDO $pdo;

    public function __construct(array $config)
    {
        $dsn = sprintf(
            'mysql:host=%s;port=%d;dbname=%s;charset=%s',
            $config['host'],
            $config['port'],
            $config['database'],
            $config['charset']
        );

        $this->pdo = new PDO($dsn, $config['username'], $config['password'], [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
            PDO::ATTR_PERSISTENT => false,
        ]);
    }

    public function pdo(): PDO
    {
        return $this->pdo;
    }

    /**
     * Menjalankan callback dalam satu transaksi READ COMMITTED.
     * Deadlock dapat dicoba ulang secara terbatas; lock timeout tidak diulang.
     */
    public function transaction(callable $callback, int $maxAttempts = 1): mixed
    {
        if ($this->pdo->inTransaction()) {
            throw new RuntimeException('Nested transaction tidak didukung.');
        }

        $attempt = 0;
        $maxAttempts = max(1, $maxAttempts);

        while (true) {
            $attempt++;

            try {
                $this->pdo->exec('SET TRANSACTION ISOLATION LEVEL READ COMMITTED');
                $this->pdo->beginTransaction();

                $result = $callback($this->pdo);

                $this->pdo->commit();

                return $result;
            } catch (Throwable $exception) {
                if ($this->pdo->inTransaction()) {
                    $this->pdo->rollBack();
                }

                if (DbError::isDeadlock($exception) && $attempt < $maxAttempts) {
                    continue;
                }

                throw $exception;
            }
        }
    }
}
