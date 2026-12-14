-- =====================================================================
-- SiTA - Migration additive: Dosen pengujian FCFS
-- Dosen : Dr. Andi Pratama, M.Kom. (NIDN 0012088501)
-- Kuota : 5 pada periode 2026-2027-GANJIL
-- Data  : 3 mahasiswa APPROVED, 0 PENDING
--
-- Sifat migration:
-- - Additive: hanya menambah baris yang belum ada.
-- - Idempotent: aman dijalankan berulang tanpa membuat duplikasi.
-- - Tidak menggunakan ID tetap; memakai natural key (NIDN/username/NIM/judul).
-- - Tidak mengubah dosen, kuota dosen lain, pengajuan, atau riwayat lain.
--
-- Jalankan pada database `sita`:
--   mysql -u root sita < database/migrations/2026_12_09_add_andi_pratama_fcfs.sql
-- =====================================================================

USE `sita`;

SET NAMES utf8mb4;

START TRANSACTION;

-- ---------------------------------------------------------------------
-- 1. Referensi periode dan Kaprodi
-- ---------------------------------------------------------------------
SET @period_id := (
    SELECT `id` FROM `periods`
    WHERE `code` = '2026-2027-GANJIL'
    LIMIT 1
);

SET @kaprodi_id := (
    SELECT `id` FROM `users`
    WHERE `username` = 'kaprodi' AND `role` = 'KAPRODI'
    LIMIT 1
);

-- ---------------------------------------------------------------------
-- 2. Dosen pengujian FCFS
-- ---------------------------------------------------------------------
INSERT INTO `lecturers` (`name`, `nidn`, `expertise`, `is_active`)
SELECT 'Dr. Andi Pratama, M.Kom.', '0012088501', 'Kecerdasan Buatan', 1
FROM DUAL
WHERE NOT EXISTS (
    SELECT 1 FROM `lecturers` WHERE `nidn` = '0012088501'
);

SET @andi_id := (
    SELECT `id` FROM `lecturers`
    WHERE `nidn` = '0012088501'
    LIMIT 1
);

-- Kuota 5 untuk periode aktif 2026-2027-GANJIL.
-- ON DUPLICATE KEY hanya menyentuh baris dosen ini pada periode tersebut.
INSERT INTO `lecturer_quotas` (`lecturer_id`, `period_id`, `quota`)
VALUES (@andi_id, @period_id, 5)
ON DUPLICATE KEY UPDATE `quota` = 5;

-- ---------------------------------------------------------------------
-- 3. Akun mahasiswa fixture
-- ---------------------------------------------------------------------
INSERT INTO `users` (`username`, `password_hash`, `role`, `is_active`)
SELECT 'mahasiswa13', '$2y$10$NgAmHqlbR649AH7JANY/ZubbmE.K4gh8050tVi3ZYofBVTUqSkzCW', 'MAHASISWA', 1
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM `users` WHERE `username` = 'mahasiswa13');

INSERT INTO `users` (`username`, `password_hash`, `role`, `is_active`)
SELECT 'mahasiswa14', '$2y$10$NgAmHqlbR649AH7JANY/ZubbmE.K4gh8050tVi3ZYofBVTUqSkzCW', 'MAHASISWA', 1
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM `users` WHERE `username` = 'mahasiswa14');

INSERT INTO `users` (`username`, `password_hash`, `role`, `is_active`)
SELECT 'mahasiswa15', '$2y$10$NgAmHqlbR649AH7JANY/ZubbmE.K4gh8050tVi3ZYofBVTUqSkzCW', 'MAHASISWA', 1
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM `users` WHERE `username` = 'mahasiswa15');

-- ---------------------------------------------------------------------
-- 4. Profil mahasiswa fixture
-- ---------------------------------------------------------------------
INSERT INTO `students` (`user_id`, `nim`, `name`, `study_program`)
SELECT `u`.`id`, '20260013', 'Lestari Wulandari', 'Teknik Informatika'
FROM `users` AS `u`
WHERE `u`.`username` = 'mahasiswa13'
  AND NOT EXISTS (
      SELECT 1 FROM `students` AS `s`
      WHERE `s`.`nim` = '20260013' OR `s`.`user_id` = `u`.`id`
  );

INSERT INTO `students` (`user_id`, `nim`, `name`, `study_program`)
SELECT `u`.`id`, '20260014', 'Muhammad Rizki Pratama', 'Sistem Informasi'
FROM `users` AS `u`
WHERE `u`.`username` = 'mahasiswa14'
  AND NOT EXISTS (
      SELECT 1 FROM `students` AS `s`
      WHERE `s`.`nim` = '20260014' OR `s`.`user_id` = `u`.`id`
  );

INSERT INTO `students` (`user_id`, `nim`, `name`, `study_program`)
SELECT `u`.`id`, '20260015', 'Nadia Ayu Safitri', 'Teknik Informatika'
FROM `users` AS `u`
WHERE `u`.`username` = 'mahasiswa15'
  AND NOT EXISTS (
      SELECT 1 FROM `students` AS `s`
      WHERE `s`.`nim` = '20260015' OR `s`.`user_id` = `u`.`id`
  );

-- ---------------------------------------------------------------------
-- 5. Pengajuan APPROVED pada dosen fixture
-- ---------------------------------------------------------------------
INSERT INTO `submissions`
    (`student_id`, `lecturer_id`, `period_id`, `title`, `description`,
     `status`, `rejection_reason`, `submitted_at`, `updated_at`)
SELECT
    `s`.`id`, @andi_id, @period_id,
    'Deteksi Dini Penyakit Daun Padi Menggunakan Convolutional Neural Network',
    'Pengembangan model computer vision untuk mendeteksi penyakit daun padi secara dini berdasarkan citra daun.',
    'APPROVED', NULL, '2026-09-12 08:00:00', '2026-09-13 09:00:00'
FROM `students` AS `s`
WHERE `s`.`nim` = '20260013'
  AND NOT EXISTS (
      SELECT 1 FROM `submissions` AS `x`
      WHERE `x`.`student_id` = `s`.`id`
        AND `x`.`period_id` = @period_id
        AND (
            `x`.`title` = 'Deteksi Dini Penyakit Daun Padi Menggunakan Convolutional Neural Network'
            OR `x`.`status` IN ('PENDING', 'APPROVED')
        )
  );

INSERT INTO `submissions`
    (`student_id`, `lecturer_id`, `period_id`, `title`, `description`,
     `status`, `rejection_reason`, `submitted_at`, `updated_at`)
SELECT
    `s`.`id`, @andi_id, @period_id,
    'Chatbot Layanan Akademik Berbasis Natural Language Processing',
    'Pembuatan chatbot untuk menjawab pertanyaan layanan akademik mahasiswa menggunakan pemrosesan bahasa alami.',
    'APPROVED', NULL, '2026-09-12 08:30:00', '2026-09-13 09:05:00'
FROM `students` AS `s`
WHERE `s`.`nim` = '20260014'
  AND NOT EXISTS (
      SELECT 1 FROM `submissions` AS `x`
      WHERE `x`.`student_id` = `s`.`id`
        AND `x`.`period_id` = @period_id
        AND (
            `x`.`title` = 'Chatbot Layanan Akademik Berbasis Natural Language Processing'
            OR `x`.`status` IN ('PENDING', 'APPROVED')
        )
  );

INSERT INTO `submissions`
    (`student_id`, `lecturer_id`, `period_id`, `title`, `description`,
     `status`, `rejection_reason`, `submitted_at`, `updated_at`)
SELECT
    `s`.`id`, @andi_id, @period_id,
    'Sistem Rekomendasi Topik Tugas Akhir Menggunakan Content-Based Filtering',
    'Implementasi sistem rekomendasi topik tugas akhir berdasarkan minat dan riwayat bidang keahlian mahasiswa.',
    'APPROVED', NULL, '2026-09-12 09:00:00', '2026-09-13 09:10:00'
FROM `students` AS `s`
WHERE `s`.`nim` = '20260015'
  AND NOT EXISTS (
      SELECT 1 FROM `submissions` AS `x`
      WHERE `x`.`student_id` = `s`.`id`
        AND `x`.`period_id` = @period_id
        AND (
            `x`.`title` = 'Sistem Rekomendasi Topik Tugas Akhir Menggunakan Content-Based Filtering'
            OR `x`.`status` IN ('PENDING', 'APPROVED')
        )
  );

-- ---------------------------------------------------------------------
-- 6. Riwayat pembuatan (NULL -> PENDING)
-- ---------------------------------------------------------------------
INSERT INTO `submission_history`
    (`submission_id`, `old_status`, `new_status`, `changed_by`, `note`, `created_at`)
SELECT `sub`.`id`, NULL, 'PENDING', `u`.`id`, 'Pengajuan dibuat oleh mahasiswa.', '2026-09-12 08:00:00'
FROM `submissions` AS `sub`
JOIN `students` AS `s` ON `s`.`id` = `sub`.`student_id`
JOIN `users` AS `u` ON `u`.`id` = `s`.`user_id`
WHERE `sub`.`lecturer_id` = @andi_id
  AND `sub`.`period_id` = @period_id
  AND `sub`.`title` = 'Deteksi Dini Penyakit Daun Padi Menggunakan Convolutional Neural Network'
  AND NOT EXISTS (
      SELECT 1 FROM `submission_history` AS `h`
      WHERE `h`.`submission_id` = `sub`.`id`
        AND `h`.`old_status` IS NULL
        AND `h`.`new_status` = 'PENDING'
  );

INSERT INTO `submission_history`
    (`submission_id`, `old_status`, `new_status`, `changed_by`, `note`, `created_at`)
SELECT `sub`.`id`, NULL, 'PENDING', `u`.`id`, 'Pengajuan dibuat oleh mahasiswa.', '2026-09-12 08:30:00'
FROM `submissions` AS `sub`
JOIN `students` AS `s` ON `s`.`id` = `sub`.`student_id`
JOIN `users` AS `u` ON `u`.`id` = `s`.`user_id`
WHERE `sub`.`lecturer_id` = @andi_id
  AND `sub`.`period_id` = @period_id
  AND `sub`.`title` = 'Chatbot Layanan Akademik Berbasis Natural Language Processing'
  AND NOT EXISTS (
      SELECT 1 FROM `submission_history` AS `h`
      WHERE `h`.`submission_id` = `sub`.`id`
        AND `h`.`old_status` IS NULL
        AND `h`.`new_status` = 'PENDING'
  );

INSERT INTO `submission_history`
    (`submission_id`, `old_status`, `new_status`, `changed_by`, `note`, `created_at`)
SELECT `sub`.`id`, NULL, 'PENDING', `u`.`id`, 'Pengajuan dibuat oleh mahasiswa.', '2026-09-12 09:00:00'
FROM `submissions` AS `sub`
JOIN `students` AS `s` ON `s`.`id` = `sub`.`student_id`
JOIN `users` AS `u` ON `u`.`id` = `s`.`user_id`
WHERE `sub`.`lecturer_id` = @andi_id
  AND `sub`.`period_id` = @period_id
  AND `sub`.`title` = 'Sistem Rekomendasi Topik Tugas Akhir Menggunakan Content-Based Filtering'
  AND NOT EXISTS (
      SELECT 1 FROM `submission_history` AS `h`
      WHERE `h`.`submission_id` = `sub`.`id`
        AND `h`.`old_status` IS NULL
        AND `h`.`new_status` = 'PENDING'
  );

-- ---------------------------------------------------------------------
-- 7. Riwayat persetujuan (PENDING -> APPROVED)
-- ---------------------------------------------------------------------
INSERT INTO `submission_history`
    (`submission_id`, `old_status`, `new_status`, `changed_by`, `note`, `created_at`)
SELECT `sub`.`id`, 'PENDING', 'APPROVED', @kaprodi_id, 'Pengajuan disetujui oleh Kaprodi.', '2026-09-13 09:00:00'
FROM `submissions` AS `sub`
WHERE `sub`.`lecturer_id` = @andi_id
  AND `sub`.`period_id` = @period_id
  AND `sub`.`status` = 'APPROVED'
  AND `sub`.`title` = 'Deteksi Dini Penyakit Daun Padi Menggunakan Convolutional Neural Network'
  AND NOT EXISTS (
      SELECT 1 FROM `submission_history` AS `h`
      WHERE `h`.`submission_id` = `sub`.`id`
        AND `h`.`old_status` = 'PENDING'
        AND `h`.`new_status` = 'APPROVED'
  );

INSERT INTO `submission_history`
    (`submission_id`, `old_status`, `new_status`, `changed_by`, `note`, `created_at`)
SELECT `sub`.`id`, 'PENDING', 'APPROVED', @kaprodi_id, 'Pengajuan disetujui oleh Kaprodi.', '2026-09-13 09:05:00'
FROM `submissions` AS `sub`
WHERE `sub`.`lecturer_id` = @andi_id
  AND `sub`.`period_id` = @period_id
  AND `sub`.`status` = 'APPROVED'
  AND `sub`.`title` = 'Chatbot Layanan Akademik Berbasis Natural Language Processing'
  AND NOT EXISTS (
      SELECT 1 FROM `submission_history` AS `h`
      WHERE `h`.`submission_id` = `sub`.`id`
        AND `h`.`old_status` = 'PENDING'
        AND `h`.`new_status` = 'APPROVED'
  );

INSERT INTO `submission_history`
    (`submission_id`, `old_status`, `new_status`, `changed_by`, `note`, `created_at`)
SELECT `sub`.`id`, 'PENDING', 'APPROVED', @kaprodi_id, 'Pengajuan disetujui oleh Kaprodi.', '2026-09-13 09:10:00'
FROM `submissions` AS `sub`
WHERE `sub`.`lecturer_id` = @andi_id
  AND `sub`.`period_id` = @period_id
  AND `sub`.`status` = 'APPROVED'
  AND `sub`.`title` = 'Sistem Rekomendasi Topik Tugas Akhir Menggunakan Content-Based Filtering'
  AND NOT EXISTS (
      SELECT 1 FROM `submission_history` AS `h`
      WHERE `h`.`submission_id` = `sub`.`id`
        AND `h`.`old_status` = 'PENDING'
        AND `h`.`new_status` = 'APPROVED'
  );

COMMIT;

-- ---------------------------------------------------------------------
-- 8. Verifikasi hasil migration
-- ---------------------------------------------------------------------
SELECT
    `l`.`id` AS `lecturer_id`,
    `l`.`name` AS `lecturer_name`,
    `l`.`nidn`,
    `lq`.`quota`,
    SUM(CASE WHEN `s`.`status` = 'APPROVED' THEN 1 ELSE 0 END) AS `approved_count`,
    SUM(CASE WHEN `s`.`status` = 'PENDING'  THEN 1 ELSE 0 END) AS `pending_count`,
    SUM(CASE WHEN `s`.`status` = 'REJECTED' THEN 1 ELSE 0 END) AS `rejected_count`,
    `lq`.`quota` - SUM(CASE WHEN `s`.`status` = 'APPROVED' THEN 1 ELSE 0 END) AS `remaining_quota`
FROM `lecturers` AS `l`
JOIN `lecturer_quotas` AS `lq`
    ON `lq`.`lecturer_id` = `l`.`id`
    AND `lq`.`period_id` = @period_id
LEFT JOIN `submissions` AS `s`
    ON `s`.`lecturer_id` = `l`.`id`
    AND `s`.`period_id` = `lq`.`period_id`
WHERE `l`.`nidn` = '0012088501'
GROUP BY `l`.`id`, `l`.`name`, `l`.`nidn`, `lq`.`quota`;
