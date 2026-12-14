<?php

declare(strict_types=1);

namespace SiTA\Repositories;

use PDO;

final class UserRepository
{
    public function __construct(private readonly PDO $pdo)
    {
    }

    public function findByUsername(string $username): ?array
    {
        $statement = $this->pdo->prepare(
            'SELECT id, username, nip_nidn, full_name, photo_path, password_hash, role, is_active, created_at
             FROM users
             WHERE username = ?
             LIMIT 1'
        );
        $statement->execute([$username]);

        $user = $statement->fetch();

        return $user === false ? null : $user;
    }

    public function findByNipNidn(string $nipNidn): ?array
    {
        $statement = $this->pdo->prepare(
            'SELECT id, username, nip_nidn, full_name, photo_path, password_hash, role, is_active, created_at
             FROM users
             WHERE nip_nidn = ?
             LIMIT 1'
        );
        $statement->execute([$nipNidn]);

        $user = $statement->fetch();

        return $user === false ? null : $user;
    }

    public function findById(int $id): ?array
    {
        $statement = $this->pdo->prepare(
            'SELECT id, username, nip_nidn, full_name, photo_path, password_hash, role, is_active, created_at
             FROM users
             WHERE id = ?
             LIMIT 1'
        );
        $statement->execute([$id]);

        $user = $statement->fetch();

        return $user === false ? null : $user;
    }

    public function create(string $username, string $passwordHash, string $role): int
    {
        $statement = $this->pdo->prepare(
            'INSERT INTO users (username, password_hash, role, is_active)
             VALUES (?, ?, ?, 1)'
        );
        $statement->execute([$username, $passwordHash, $role]);

        return (int) $this->pdo->lastInsertId();
    }

    public function updatePhoto(int $id, ?string $photoPath): void
    {
        $statement = $this->pdo->prepare(
            'UPDATE users
             SET photo_path = ?
             WHERE id = ?'
        );
        $statement->execute([$photoPath, $id]);
    }
}
