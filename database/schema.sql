-- =====================================================================
-- SiTA (Sistem Tugas Akhir) - Skema Database
-- Target  : MySQL 8.0.16+ / MariaDB 10.2+
-- Engine  : InnoDB
-- Charset : utf8mb4
--
-- Catatan:
-- 1. Periode aktif hanya boleh satu baris. Dijamin oleh generated column
--    periods.active_period_key + UNIQUE.
-- 2. Satu mahasiswa hanya boleh memiliki satu pengajuan aktif
--    (PENDING atau APPROVED) per periode. Dijamin oleh generated column
--    submissions.active_student_key + UNIQUE (period_id, active_student_key).
-- 3. Pengajuan REJECTED menghasilkan active_student_key NULL sehingga
--    mahasiswa dapat mengajukan ulang pada periode yang sama.
-- 4. Validasi kuota terhadap jumlah APPROVED dan status aktif dosen
--    dilakukan oleh backend dalam transaksi (lihat architecture.md).
--    Database menjaga quota tidak negatif, keunikan kuota per dosen/periode,
--    dan integritas relasi.
-- =====================================================================

CREATE DATABASE IF NOT EXISTS `sita`
    DEFAULT CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE `sita`;

SET NAMES utf8mb4;

-- Hapus tabel lama agar skema dapat dijalankan ulang pada lingkungan development.
SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS `submission_history`;
DROP TABLE IF EXISTS `submissions`;
DROP TABLE IF EXISTS `lecturer_quotas`;
DROP TABLE IF EXISTS `periods`;
DROP TABLE IF EXISTS `lecturers`;
DROP TABLE IF EXISTS `students`;
DROP TABLE IF EXISTS `users`;

SET FOREIGN_KEY_CHECKS = 1;

-- =====================================================================
-- 1. USERS
-- =====================================================================
CREATE TABLE `users` (
    `id`            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `username`      VARCHAR(50)     NOT NULL,
    `nip_nidn`      VARCHAR(30)     NULL,
    `full_name`     VARCHAR(100)    NULL,
    `photo_path`    VARCHAR(255)    NULL,
    `password_hash` VARCHAR(255)    NOT NULL,
    `role`          ENUM('MAHASISWA', 'KAPRODI') NOT NULL,
    `is_active`     TINYINT(1)      NOT NULL DEFAULT 1,
    `created_at`    TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (`id`),
    UNIQUE KEY `uq_users_username` (`username`),
    UNIQUE KEY `uq_users_nip_nidn` (`nip_nidn`),

    CONSTRAINT `chk_users_role`
        CHECK (`role` IN ('MAHASISWA', 'KAPRODI')),
    CONSTRAINT `chk_users_is_active`
        CHECK (`is_active` IN (0, 1))
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci;

-- =====================================================================
-- 2. STUDENTS
-- =====================================================================
CREATE TABLE `students` (
    `id`            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `user_id`       BIGINT UNSIGNED NOT NULL,
    `nim`           VARCHAR(20)     NOT NULL,
    `name`          VARCHAR(100)    NOT NULL,
    `study_program` VARCHAR(100)    NOT NULL,
    `photo_path`    VARCHAR(255)    NULL,

    PRIMARY KEY (`id`),
    UNIQUE KEY `uq_students_user_id` (`user_id`),
    UNIQUE KEY `uq_students_nim` (`nim`),

    CONSTRAINT `fk_students_user`
        FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
        ON DELETE RESTRICT
        ON UPDATE RESTRICT
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci;

-- =====================================================================
-- 3. LECTURERS
-- =====================================================================
CREATE TABLE `lecturers` (
    `id`         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `name`       VARCHAR(100)    NOT NULL,
    `nidn`       VARCHAR(20)     NOT NULL,
    `expertise`  VARCHAR(150)    NOT NULL,
    `is_active`  TINYINT(1)      NOT NULL DEFAULT 1,

    PRIMARY KEY (`id`),
    UNIQUE KEY `uq_lecturers_nidn` (`nidn`),

    CONSTRAINT `chk_lecturers_is_active`
        CHECK (`is_active` IN (0, 1))
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci;

-- =====================================================================
-- 4. PERIODS
-- =====================================================================
CREATE TABLE `periods` (
    `id`                 BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `code`               VARCHAR(30)     NOT NULL,
    `name`               VARCHAR(100)    NOT NULL,
    `start_date`         DATE            NOT NULL,
    `end_date`           DATE            NOT NULL,
    `is_active`          TINYINT(1)      NOT NULL DEFAULT 0,
    `active_period_key`  TINYINT(1)
        GENERATED ALWAYS AS (
            CASE WHEN `is_active` = 1 THEN 1 ELSE NULL END
        ) STORED,
    `created_at`         TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at`         TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (`id`),
    UNIQUE KEY `uq_periods_code` (`code`),
    UNIQUE KEY `uq_periods_active_period_key` (`active_period_key`),

    CONSTRAINT `chk_periods_is_active`
        CHECK (`is_active` IN (0, 1)),
    CONSTRAINT `chk_periods_dates`
        CHECK (`start_date` <= `end_date`)
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci;

-- =====================================================================
-- 5. LECTURER_QUOTAS
-- Kuota disimpan per dosen per periode, bukan di tabel lecturers.
-- =====================================================================
CREATE TABLE `lecturer_quotas` (
    `id`          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `lecturer_id` BIGINT UNSIGNED NOT NULL,
    `period_id`   BIGINT UNSIGNED NOT NULL,
    `quota`       INT             NOT NULL,
    `created_at`  TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at`  TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (`id`),
    UNIQUE KEY `uq_lecturer_quotas_lecturer_period` (`lecturer_id`, `period_id`),
    KEY `idx_lecturer_quotas_period` (`period_id`),

    CONSTRAINT `chk_lecturer_quotas_quota`
        CHECK (`quota` >= 0),

    CONSTRAINT `fk_lecturer_quotas_lecturer`
        FOREIGN KEY (`lecturer_id`) REFERENCES `lecturers` (`id`)
        ON DELETE RESTRICT
        ON UPDATE RESTRICT,
    CONSTRAINT `fk_lecturer_quotas_period`
        FOREIGN KEY (`period_id`) REFERENCES `periods` (`id`)
        ON DELETE RESTRICT
        ON UPDATE RESTRICT
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci;

-- =====================================================================
-- 6. SUBMISSIONS
-- active_student_key:
--   - student_id  -> status PENDING atau APPROVED (pengajuan aktif)
--   - NULL        -> status REJECTED (tidak menghalangi pengajuan ulang)
-- =====================================================================
CREATE TABLE `submissions` (
    `id`                 BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `student_id`         BIGINT UNSIGNED NOT NULL,
    `lecturer_id`        BIGINT UNSIGNED NOT NULL,
    `period_id`          BIGINT UNSIGNED NOT NULL,
    `title`              VARCHAR(255)    NOT NULL,
    `description`        TEXT            NOT NULL,
    `status`             ENUM('PENDING', 'APPROVED', 'REJECTED') NOT NULL
        DEFAULT 'PENDING',
    `rejection_reason`   VARCHAR(500)    NULL,
    `active_student_key` BIGINT UNSIGNED
        GENERATED ALWAYS AS (
            CASE
                WHEN `status` IN ('PENDING', 'APPROVED') THEN `student_id`
                ELSE NULL
            END
        ) STORED,
    `submitted_at`       TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at`         TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (`id`),

    -- Satu pengajuan aktif per mahasiswa per periode.
    UNIQUE KEY `uq_submissions_active_student`
        (`period_id`, `active_student_key`),

    -- Mendukung perhitungan pemakaian kuota dosen per periode.
    KEY `idx_submissions_lecturer_period_status`
        (`lecturer_id`, `period_id`, `status`),

    -- Mendukung validasi pengajuan aktif mahasiswa per periode.
    KEY `idx_submissions_student_period_status`
        (`student_id`, `period_id`, `status`),

    CONSTRAINT `chk_submissions_status`
        CHECK (`status` IN ('PENDING', 'APPROVED', 'REJECTED')),

    -- REJECTED wajib memiliki alasan; status lain tidak boleh memiliki alasan.
    CONSTRAINT `chk_submissions_rejection_reason`
        CHECK (
            (
                `status` = 'REJECTED'
                AND `rejection_reason` IS NOT NULL
                AND CHAR_LENGTH(TRIM(`rejection_reason`)) > 0
            )
            OR
            (
                `status` <> 'REJECTED'
                AND `rejection_reason` IS NULL
            )
        ),

    CONSTRAINT `fk_submissions_student`
        FOREIGN KEY (`student_id`) REFERENCES `students` (`id`)
        ON DELETE RESTRICT
        ON UPDATE RESTRICT,
    CONSTRAINT `fk_submissions_lecturer`
        FOREIGN KEY (`lecturer_id`) REFERENCES `lecturers` (`id`)
        ON DELETE RESTRICT
        ON UPDATE RESTRICT,
    CONSTRAINT `fk_submissions_period`
        FOREIGN KEY (`period_id`) REFERENCES `periods` (`id`)
        ON DELETE RESTRICT
        ON UPDATE RESTRICT
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci;

-- =====================================================================
-- 7. SUBMISSION_HISTORY
-- old_status NULL digunakan untuk riwayat pembuatan pengajuan.
-- =====================================================================
CREATE TABLE `submission_history` (
    `id`            BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `submission_id` BIGINT UNSIGNED NOT NULL,
    `old_status`    ENUM('PENDING', 'APPROVED', 'REJECTED') NULL,
    `new_status`    ENUM('PENDING', 'APPROVED', 'REJECTED') NOT NULL,
    `changed_by`    BIGINT UNSIGNED NOT NULL,
    `note`          VARCHAR(500)    NULL,
    `created_at`    TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (`id`),
    KEY `idx_submission_history_submission` (`submission_id`),
    KEY `idx_submission_history_changed_by` (`changed_by`),

    CONSTRAINT `chk_submission_history_old_status`
        CHECK (
            `old_status` IS NULL
            OR `old_status` IN ('PENDING', 'APPROVED', 'REJECTED')
        ),
    CONSTRAINT `chk_submission_history_new_status`
        CHECK (`new_status` IN ('PENDING', 'APPROVED', 'REJECTED')),

    -- Riwayat hanya boleh mencatat pembuatan (NULL -> PENDING) atau
    -- transisi PENDING -> APPROVED / REJECTED.
    CONSTRAINT `chk_submission_history_transition`
        CHECK (
            (
                `old_status` IS NULL
                AND `new_status` = 'PENDING'
            )
            OR
            (
                `old_status` = 'PENDING'
                AND `new_status` IN ('APPROVED', 'REJECTED')
            )
        ),

    CONSTRAINT `fk_submission_history_submission`
        FOREIGN KEY (`submission_id`) REFERENCES `submissions` (`id`)
        ON DELETE RESTRICT
        ON UPDATE RESTRICT,
    CONSTRAINT `fk_submission_history_changed_by`
        FOREIGN KEY (`changed_by`) REFERENCES `users` (`id`)
        ON DELETE RESTRICT
        ON UPDATE RESTRICT
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci;
