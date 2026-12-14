<?php

declare(strict_types=1);

namespace SiTA\Repositories;

use PDO;

final class StudentRepository
{
    public function __construct(private readonly PDO $pdo)
    {
    }

    public function findByUserId(int $userId): ?array
    {
        $statement = $this->pdo->prepare(
            'SELECT s.id, s.user_id, s.nim, s.name, s.study_program, s.photo_path,
                    u.username, u.is_active, u.created_at
             FROM students AS s
             JOIN users AS u ON u.id = s.user_id
             WHERE s.user_id = ?
             LIMIT 1'
        );
        $statement->execute([$userId]);

        $student = $statement->fetch();

        return $student === false ? null : $student;
    }

    public function findById(int $id): ?array
    {
        $statement = $this->pdo->prepare(
            'SELECT s.id, s.user_id, s.nim, s.name, s.study_program, s.photo_path,
                    u.username, u.is_active, u.created_at
             FROM students AS s
             JOIN users AS u ON u.id = s.user_id
             WHERE s.id = ?
             LIMIT 1'
        );
        $statement->execute([$id]);

        $student = $statement->fetch();

        return $student === false ? null : $student;
    }

    public function findByNim(string $nim): ?array
    {
        $statement = $this->pdo->prepare(
            'SELECT s.id, s.user_id, s.nim, s.name, s.study_program, s.photo_path,
                    u.username, u.password_hash, u.role, u.is_active
             FROM students AS s
             JOIN users AS u ON u.id = s.user_id
             WHERE s.nim = ?
             LIMIT 1'
        );
        $statement->execute([$nim]);

        $student = $statement->fetch();

        return $student === false ? null : $student;
    }

    public function listAll(): array
    {
        $statement = $this->pdo->query(
            'SELECT s.id, s.user_id, s.nim, s.name, s.study_program, s.photo_path,
                    u.username, u.is_active, u.created_at
             FROM students AS s
             JOIN users AS u ON u.id = s.user_id
             ORDER BY s.nim ASC'
        );

        return $statement->fetchAll();
    }

    public function create(int $userId, string $nim, string $name, string $studyProgram): int
    {
        $statement = $this->pdo->prepare(
            'INSERT INTO students (user_id, nim, name, study_program)
             VALUES (?, ?, ?, ?)'
        );
        $statement->execute([$userId, $nim, $name, $studyProgram]);

        return (int) $this->pdo->lastInsertId();
    }

    public function update(int $id, string $nim, string $name, string $studyProgram): void
    {
        $statement = $this->pdo->prepare(
            'UPDATE students
             SET nim = ?, name = ?, study_program = ?
             WHERE id = ?'
        );
        $statement->execute([$nim, $name, $studyProgram, $id]);
    }

    public function updateProfile(int $id, string $name, string $studyProgram): void
    {
        $statement = $this->pdo->prepare(
            'UPDATE students
             SET name = ?, study_program = ?
             WHERE id = ?'
        );
        $statement->execute([$name, $studyProgram, $id]);
    }

    public function updatePhoto(int $id, ?string $photoPath): void
    {
        $statement = $this->pdo->prepare(
            'UPDATE students
             SET photo_path = ?
             WHERE id = ?'
        );
        $statement->execute([$photoPath, $id]);
    }

    public function existsNim(string $nim, ?int $excludeId = null): bool
    {
        if ($excludeId === null) {
            $statement = $this->pdo->prepare('SELECT id FROM students WHERE nim = ? LIMIT 1');
            $statement->execute([$nim]);
        } else {
            $statement = $this->pdo->prepare('SELECT id FROM students WHERE nim = ? AND id <> ? LIMIT 1');
            $statement->execute([$nim, $excludeId]);
        }

        return $statement->fetch() !== false;
    }

    public function countAll(): int
    {
        return (int) $this->pdo->query('SELECT COUNT(*) FROM students')->fetchColumn();
    }
}
