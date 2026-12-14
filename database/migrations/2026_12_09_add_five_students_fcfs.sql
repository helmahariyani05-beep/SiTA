-- =====================================================================
-- SiTA - Migration additive: 5 akun mahasiswa baru + pengajuan FCFS
-- Periode : 2026-2027-GANJIL
--
-- Mahasiswa baru (password: mahasiswa123):
--   mahasiswa16 - Draco Malfoy      (NIM 20260016)
--   mahasiswa17 - Kaz Brekker       (NIM 20260017)
--   mahasiswa18 - Jo March          (NIM 20260018)
--   mahasiswa19 - Aegon Targaryen   (NIM 20260019)
--   mahasiswa20 - Elizabeth Bennet  (NIM 20260020)
--
-- Pengajuan:
--   Draco, Kaz, Jo -> Dr. Andi Pratama, M.Kom. (NIDN 0012088501)
--   Aegon          -> Sari Dewi, S.Kom., M.Sc. (NIDN 0022028801)
--   Elizabeth      -> belum mengajukan
--
-- Sifat migration:
-- - Additive: hanya menambah baris yang belum ada.
-- - Idempotent: aman dijalankan berulang tanpa duplikasi.
-- - Natural key: username, NIM, dan judul pengajuan (bukan ID tetap).
-- - Mengikuti aturan FCFS + auto-rejection: pengajuan dibuat PENDING,
--   lalu langsung REJECTED bila kuota dosen sudah penuh saat dibuat.
-- - Tidak mengubah data dosen, kuota, pengajuan, atau riwayat lama.
--
-- Jalankan pada database `sita`:
--   mysql -u root sita < database/migrations/2026_12_09_add_five_students_fcfs.sql
-- =====================================================================

USE `sita`;

SET NAMES utf8mb4;

START TRANSACTION;

-- ---------------------------------------------------------------------
-- 1. Referensi periode aktif dan dosen tujuan
-- ---------------------------------------------------------------------
SET @period_id := (
    SELECT `id` FROM `periods`
    WHERE `code` = '2026-2027-GANJIL'
    LIMIT 1
);

SET @andi_id := (
    SELECT `id` FROM `lecturers`
    WHERE `nidn` = '0012088501'
    LIMIT 1
);

SET @sari_id := (
    SELECT `id` FROM `lecturers`
    WHERE `nidn` = '0022028801'
    LIMIT 1
);

-- Status kuota saat migration dijalankan. Hanya APPROVED yang memakai
-- kuota; PENDING tidak. Bila kuota sudah penuh, pengajuan baru langsung
-- ditolak otomatis (mirip perilaku SubmissionService::createForStudent).
SET @auto_reject_reason :=
    'Ditolak otomatis: kuota dosen pada periode ini sudah penuh.';

SET @andi_quota := (
    SELECT `quota` FROM `lecturer_quotas`
    WHERE `lecturer_id` = @andi_id AND `period_id` = @period_id
    LIMIT 1
);

SET @andi_approved := (
    SELECT COUNT(*) FROM `submissions`
    WHERE `lecturer_id` = @andi_id
      AND `period_id` = @period_id
      AND `status` = 'APPROVED'
);

SET @andi_full := IF(@andi_quota IS NULL OR @andi_approved >= @andi_quota, 1, 0);

SET @sari_quota := (
    SELECT `quota` FROM `lecturer_quotas`
    WHERE `lecturer_id` = @sari_id AND `period_id` = @period_id
    LIMIT 1
);

SET @sari_approved := (
    SELECT COUNT(*) FROM `submissions`
    WHERE `lecturer_id` = @sari_id
      AND `period_id` = @period_id
      AND `status` = 'APPROVED'
);

SET @sari_full := IF(@sari_quota IS NULL OR @sari_approved >= @sari_quota, 1, 0);

-- ---------------------------------------------------------------------
-- 2. Akun pengguna mahasiswa baru
-- ---------------------------------------------------------------------
INSERT INTO `users` (`username`, `password_hash`, `role`, `is_active`)
SELECT 'mahasiswa16', '$2y$10$NgAmHqlbR649AH7JANY/ZubbmE.K4gh8050tVi3ZYofBVTUqSkzCW', 'MAHASISWA', 1
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM `users` WHERE `username` = 'mahasiswa16');

INSERT INTO `users` (`username`, `password_hash`, `role`, `is_active`)
SELECT 'mahasiswa17', '$2y$10$NgAmHqlbR649AH7JANY/ZubbmE.K4gh8050tVi3ZYofBVTUqSkzCW', 'MAHASISWA', 1
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM `users` WHERE `username` = 'mahasiswa17');

INSERT INTO `users` (`username`, `password_hash`, `role`, `is_active`)
SELECT 'mahasiswa18', '$2y$10$NgAmHqlbR649AH7JANY/ZubbmE.K4gh8050tVi3ZYofBVTUqSkzCW', 'MAHASISWA', 1
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM `users` WHERE `username` = 'mahasiswa18');

INSERT INTO `users` (`username`, `password_hash`, `role`, `is_active`)
SELECT 'mahasiswa19', '$2y$10$NgAmHqlbR649AH7JANY/ZubbmE.K4gh8050tVi3ZYofBVTUqSkzCW', 'MAHASISWA', 1
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM `users` WHERE `username` = 'mahasiswa19');

INSERT INTO `users` (`username`, `password_hash`, `role`, `is_active`)
SELECT 'mahasiswa20', '$2y$10$NgAmHqlbR649AH7JANY/ZubbmE.K4gh8050tVi3ZYofBVTUqSkzCW', 'MAHASISWA', 1
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM `users` WHERE `username` = 'mahasiswa20');

-- ---------------------------------------------------------------------
-- 3. Profil mahasiswa baru
-- ---------------------------------------------------------------------
INSERT INTO `students` (`user_id`, `nim`, `name`, `study_program`)
SELECT `u`.`id`, '20260016', 'Draco Malfoy', 'Teknik Informatika'
FROM `users` AS `u`
WHERE `u`.`username` = 'mahasiswa16'
  AND NOT EXISTS (
      SELECT 1 FROM `students` AS `s`
      WHERE `s`.`nim` = '20260016' OR `s`.`user_id` = `u`.`id`
  );

INSERT INTO `students` (`user_id`, `nim`, `name`, `study_program`)
SELECT `u`.`id`, '20260017', 'Kaz Brekker', 'Sistem Informasi'
FROM `users` AS `u`
WHERE `u`.`username` = 'mahasiswa17'
  AND NOT EXISTS (
      SELECT 1 FROM `students` AS `s`
      WHERE `s`.`nim` = '20260017' OR `s`.`user_id` = `u`.`id`
  );

INSERT INTO `students` (`user_id`, `nim`, `name`, `study_program`)
SELECT `u`.`id`, '20260018', 'Jo March', 'Teknik Informatika'
FROM `users` AS `u`
WHERE `u`.`username` = 'mahasiswa18'
  AND NOT EXISTS (
      SELECT 1 FROM `students` AS `s`
      WHERE `s`.`nim` = '20260018' OR `s`.`user_id` = `u`.`id`
  );

INSERT INTO `students` (`user_id`, `nim`, `name`, `study_program`)
SELECT `u`.`id`, '20260019', 'Aegon Targaryen', 'Sistem Informasi'
FROM `users` AS `u`
WHERE `u`.`username` = 'mahasiswa19'
  AND NOT EXISTS (
      SELECT 1 FROM `students` AS `s`
      WHERE `s`.`nim` = '20260019' OR `s`.`user_id` = `u`.`id`
  );

INSERT INTO `students` (`user_id`, `nim`, `name`, `study_program`)
SELECT `u`.`id`, '20260020', 'Elizabeth Bennet', 'Teknik Informatika'
FROM `users` AS `u`
WHERE `u`.`username` = 'mahasiswa20'
  AND NOT EXISTS (
      SELECT 1 FROM `students` AS `s`
      WHERE `s`.`nim` = '20260020' OR `s`.`user_id` = `u`.`id`
  );

-- ---------------------------------------------------------------------
-- 4. Pengajuan mahasiswa
--    submitted_at dibuat meningkat agar urutan FCFS eksplisit:
--    Draco < Kaz < Jo. Aegon berada pada dosen berbeda.
--    Status awal PENDING; langsung REJECTED jika kuota dosen penuh.
-- ---------------------------------------------------------------------

-- Draco Malfoy -> Dr. Andi Pratama
INSERT INTO `submissions`
    (`student_id`, `lecturer_id`, `period_id`, `title`, `description`,
     `status`, `rejection_reason`, `submitted_at`, `updated_at`)
SELECT
    `s`.`id`, @andi_id, @period_id,
    'Klasifikasi Citra Medis Menggunakan Convolutional Neural Network',
    'Pengembangan model deep learning untuk mengklasifikasikan citra medis guna mendukung diagnosis awal.',
    CASE WHEN @andi_full = 1 THEN 'REJECTED' ELSE 'PENDING' END,
    CASE WHEN @andi_full = 1 THEN @auto_reject_reason ELSE NULL END,
    '2026-09-14 08:00:00', '2026-09-14 08:00:00'
FROM `students` AS `s`
WHERE `s`.`nim` = '20260016'
  AND @andi_id IS NOT NULL
  AND @period_id IS NOT NULL
  AND NOT EXISTS (
      SELECT 1 FROM `submissions` AS `x`
      WHERE `x`.`student_id` = `s`.`id`
        AND `x`.`period_id` = @period_id
        AND (
            `x`.`title` = 'Klasifikasi Citra Medis Menggunakan Convolutional Neural Network'
            OR `x`.`status` IN ('PENDING', 'APPROVED')
        )
  );

-- Kaz Brekker -> Dr. Andi Pratama
INSERT INTO `submissions`
    (`student_id`, `lecturer_id`, `period_id`, `title`, `description`,
     `status`, `rejection_reason`, `submitted_at`, `updated_at`)
SELECT
    `s`.`id`, @andi_id, @period_id,
    'Prediksi Permintaan Stok Barang Menggunakan Long Short-Term Memory',
    'Penerapan model LSTM untuk memprediksi permintaan stok barang berdasarkan data penjualan historis.',
    CASE WHEN @andi_full = 1 THEN 'REJECTED' ELSE 'PENDING' END,
    CASE WHEN @andi_full = 1 THEN @auto_reject_reason ELSE NULL END,
    '2026-09-14 08:10:00', '2026-09-14 08:10:00'
FROM `students` AS `s`
WHERE `s`.`nim` = '20260017'
  AND @andi_id IS NOT NULL
  AND @period_id IS NOT NULL
  AND NOT EXISTS (
      SELECT 1 FROM `submissions` AS `x`
      WHERE `x`.`student_id` = `s`.`id`
        AND `x`.`period_id` = @period_id
        AND (
            `x`.`title` = 'Prediksi Permintaan Stok Barang Menggunakan Long Short-Term Memory'
            OR `x`.`status` IN ('PENDING', 'APPROVED')
        )
  );

-- Jo March -> Dr. Andi Pratama
INSERT INTO `submissions`
    (`student_id`, `lecturer_id`, `period_id`, `title`, `description`,
     `status`, `rejection_reason`, `submitted_at`, `updated_at`)
SELECT
    `s`.`id`, @andi_id, @period_id,
    'Sistem Deteksi Ujaran Kebencian Berbasis Natural Language Processing',
    'Pembangunan sistem deteksi ujaran kebencian pada media sosial menggunakan pemrosesan bahasa alami.',
    CASE WHEN @andi_full = 1 THEN 'REJECTED' ELSE 'PENDING' END,
    CASE WHEN @andi_full = 1 THEN @auto_reject_reason ELSE NULL END,
    '2026-09-14 08:20:00', '2026-09-14 08:20:00'
FROM `students` AS `s`
WHERE `s`.`nim` = '20260018'
  AND @andi_id IS NOT NULL
  AND @period_id IS NOT NULL
  AND NOT EXISTS (
      SELECT 1 FROM `submissions` AS `x`
      WHERE `x`.`student_id` = `s`.`id`
        AND `x`.`period_id` = @period_id
        AND (
            `x`.`title` = 'Sistem Deteksi Ujaran Kebencian Berbasis Natural Language Processing'
            OR `x`.`status` IN ('PENDING', 'APPROVED')
        )
  );

-- Aegon Targaryen -> Sari Dewi
INSERT INTO `submissions`
    (`student_id`, `lecturer_id`, `period_id`, `title`, `description`,
     `status`, `rejection_reason`, `submitted_at`, `updated_at`)
SELECT
    `s`.`id`, @sari_id, @period_id,
    'Analisis Klasterisasi Pelanggan Menggunakan Algoritma K-Means',
    'Segmentasi pelanggan berdasarkan perilaku transaksi menggunakan algoritma K-Means untuk strategi pemasaran.',
    CASE WHEN @sari_full = 1 THEN 'REJECTED' ELSE 'PENDING' END,
    CASE WHEN @sari_full = 1 THEN @auto_reject_reason ELSE NULL END,
    '2026-09-14 08:30:00', '2026-09-14 08:30:00'
FROM `students` AS `s`
WHERE `s`.`nim` = '20260019'
  AND @sari_id IS NOT NULL
  AND @period_id IS NOT NULL
  AND NOT EXISTS (
      SELECT 1 FROM `submissions` AS `x`
      WHERE `x`.`student_id` = `s`.`id`
        AND `x`.`period_id` = @period_id
        AND (
            `x`.`title` = 'Analisis Klasterisasi Pelanggan Menggunakan Algoritma K-Means'
            OR `x`.`status` IN ('PENDING', 'APPROVED')
        )
  );

-- ---------------------------------------------------------------------
-- 5. Riwayat pembuatan pengajuan (NULL -> PENDING)
-- ---------------------------------------------------------------------
INSERT INTO `submission_history`
    (`submission_id`, `old_status`, `new_status`, `changed_by`, `note`, `created_at`)
SELECT `sub`.`id`, NULL, 'PENDING', `u`.`id`,
       'Pengajuan dibuat oleh mahasiswa.', `sub`.`submitted_at`
FROM `submissions` AS `sub`
JOIN `students` AS `s` ON `s`.`id` = `sub`.`student_id`
JOIN `users` AS `u` ON `u`.`id` = `s`.`user_id`
WHERE `sub`.`period_id` = @period_id
  AND `sub`.`title` IN (
      'Klasifikasi Citra Medis Menggunakan Convolutional Neural Network',
      'Prediksi Permintaan Stok Barang Menggunakan Long Short-Term Memory',
      'Sistem Deteksi Ujaran Kebencian Berbasis Natural Language Processing',
      'Analisis Klasterisasi Pelanggan Menggunakan Algoritma K-Means'
  )
  AND NOT EXISTS (
      SELECT 1 FROM `submission_history` AS `h`
      WHERE `h`.`submission_id` = `sub`.`id`
        AND `h`.`old_status` IS NULL
        AND `h`.`new_status` = 'PENDING'
  );

-- ---------------------------------------------------------------------
-- 6. Riwayat penolakan otomatis (PENDING -> REJECTED)
--    Hanya untuk pengajuan yang dibuat saat kuota sudah penuh.
-- ---------------------------------------------------------------------
INSERT INTO `submission_history`
    (`submission_id`, `old_status`, `new_status`, `changed_by`, `note`, `created_at`)
SELECT `sub`.`id`, 'PENDING', 'REJECTED', `u`.`id`,
       @auto_reject_reason, `sub`.`submitted_at`
FROM `submissions` AS `sub`
JOIN `students` AS `s` ON `s`.`id` = `sub`.`student_id`
JOIN `users` AS `u` ON `u`.`id` = `s`.`user_id`
WHERE `sub`.`period_id` = @period_id
  AND `sub`.`status` = 'REJECTED'
  AND `sub`.`title` IN (
      'Klasifikasi Citra Medis Menggunakan Convolutional Neural Network',
      'Prediksi Permintaan Stok Barang Menggunakan Long Short-Term Memory',
      'Sistem Deteksi Ujaran Kebencian Berbasis Natural Language Processing',
      'Analisis Klasterisasi Pelanggan Menggunakan Algoritma K-Means'
  )
  AND NOT EXISTS (
      SELECT 1 FROM `submission_history` AS `h`
      WHERE `h`.`submission_id` = `sub`.`id`
        AND `h`.`old_status` = 'PENDING'
        AND `h`.`new_status` = 'REJECTED'
  );

COMMIT;

-- ---------------------------------------------------------------------
-- 7. Verifikasi hasil migration
-- ---------------------------------------------------------------------
SELECT 'MAHASISWA BARU' AS `section`;
SELECT `s`.`nim`, `s`.`name`, `u`.`username`, `u`.`role`, `u`.`is_active`
FROM `students` AS `s`
JOIN `users` AS `u` ON `u`.`id` = `s`.`user_id`
WHERE `s`.`nim` IN ('20260016', '20260017', '20260018', '20260019', '20260020')
ORDER BY `s`.`nim`;

SELECT 'PENGAJUAN MAHASISWA BARU' AS `section`;
SELECT `s`.`nim`, `s`.`name`, `l`.`name` AS `lecturer`,
       `sub`.`status`, `sub`.`rejection_reason`, `sub`.`submitted_at`
FROM `submissions` AS `sub`
JOIN `students` AS `s` ON `s`.`id` = `sub`.`student_id`
JOIN `lecturers` AS `l` ON `l`.`id` = `sub`.`lecturer_id`
WHERE `s`.`nim` IN ('20260016', '20260017', '20260018', '20260019', '20260020')
ORDER BY `sub`.`submitted_at`, `sub`.`id`;

SELECT 'STATUS KUOTA DOSEN' AS `section`;
SELECT `l`.`name`, `lq`.`quota`,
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
WHERE `l`.`nidn` IN ('0012088501', '0022028801')
GROUP BY `l`.`id`, `l`.`name`, `lq`.`quota`
ORDER BY `l`.`id`;

SELECT 'RIWAYAT PENGAJUAN BARU' AS `section`;
SELECT `s`.`nim`, `h`.`old_status`, `h`.`new_status`, `h`.`note`, `h`.`created_at`
FROM `submission_history` AS `h`
JOIN `submissions` AS `sub` ON `sub`.`id` = `h`.`submission_id`
JOIN `students` AS `s` ON `s`.`id` = `sub`.`student_id`
WHERE `s`.`nim` IN ('20260016', '20260017', '20260018', '20260019', '20260020')
ORDER BY `s`.`nim`, `h`.`id`;
