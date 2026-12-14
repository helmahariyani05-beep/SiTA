-- =====================================================================
-- SiTA - Skrip Verifikasi Database (read-only)
-- Jalankan setelah database/schema.sql dan database/seed.sql.
-- Skrip ini tidak mengubah data.
-- =====================================================================

USE `sita`;

-- 1. Periode aktif harus tepat satu.
SELECT '1. Periode aktif' AS bagian;
SELECT `id`, `code`, `name`, `start_date`, `end_date`
FROM `periods`
WHERE `is_active` = 1;

SELECT '2. Jumlah periode aktif (harus 1)' AS bagian;
SELECT COUNT(*) AS `active_period_count`
FROM `periods`
WHERE `is_active` = 1;

-- 3. Pemakaian kuota dosen pada periode aktif.
SELECT '3. Pemakaian kuota periode aktif' AS bagian;
SELECT
    `l`.`id` AS `lecturer_id`,
    `l`.`name` AS `lecturer_name`,
    `l`.`is_active` AS `lecturer_active`,
    `lq`.`quota`,
    SUM(CASE WHEN `s`.`status` = 'APPROVED' THEN 1 ELSE 0 END) AS `approved_count`,
    SUM(CASE WHEN `s`.`status` = 'PENDING'  THEN 1 ELSE 0 END) AS `pending_count`,
    `lq`.`quota`
        - SUM(CASE WHEN `s`.`status` = 'APPROVED' THEN 1 ELSE 0 END) AS `remaining_quota`
FROM `lecturers` AS `l`
JOIN `lecturer_quotas` AS `lq`
    ON `lq`.`lecturer_id` = `l`.`id`
    AND `lq`.`period_id` = (SELECT `id` FROM `periods` WHERE `is_active` = 1)
LEFT JOIN `submissions` AS `s`
    ON `s`.`lecturer_id` = `l`.`id`
    AND `s`.`period_id` = `lq`.`period_id`
GROUP BY `l`.`id`, `l`.`name`, `l`.`is_active`, `lq`.`quota`
ORDER BY `l`.`id`;

-- 4. Tidak boleh ada mahasiswa dengan lebih dari satu pengajuan aktif
--    pada periode yang sama. Hasil harus kosong.
SELECT '4. Duplikasi pengajuan aktif (harus kosong)' AS bagian;
SELECT
    `student_id`,
    `period_id`,
    COUNT(*) AS `active_count`
FROM `submissions`
WHERE `status` IN ('PENDING', 'APPROVED')
GROUP BY `student_id`, `period_id`
HAVING COUNT(*) > 1;

-- 5. Pengajuan REJECTED tetap tersimpan dan tidak menghalangi pengajuan ulang.
SELECT '5. Pengajuan REJECTED' AS bagian;
SELECT
    `id`,
    `student_id`,
    `lecturer_id`,
    `period_id`,
    `status`,
    `rejection_reason`
FROM `submissions`
WHERE `status` = 'REJECTED'
ORDER BY `id`;

-- 6. Pengajuan PENDING yang masih menempel pada dosen nonaktif.
SELECT '6. PENDING pada dosen nonaktif' AS bagian;
SELECT
    `s`.`id` AS `submission_id`,
    `s`.`student_id`,
    `s`.`lecturer_id`,
    `l`.`name` AS `lecturer_name`,
    `s`.`status`
FROM `submissions` AS `s`
JOIN `lecturers` AS `l` ON `l`.`id` = `s`.`lecturer_id`
WHERE `s`.`status` = 'PENDING'
  AND `l`.`is_active` = 0
ORDER BY `s`.`id`;

-- 7. Semua tabel harus menggunakan InnoDB.
SELECT '7. Engine tabel (harus InnoDB)' AS bagian;
SELECT `table_name`, `engine`
FROM `information_schema`.`tables`
WHERE `table_schema` = 'sita'
  AND `table_type` = 'BASE TABLE'
ORDER BY `table_name`;

-- 8. Index penting untuk validasi pengajuan aktif dan perhitungan kuota.
SELECT '8. Index penting' AS bagian;
SELECT
    `table_name`,
    `index_name`,
    GROUP_CONCAT(`column_name` ORDER BY `seq_in_index`) AS `columns`
FROM `information_schema`.`statistics`
WHERE `table_schema` = 'sita'
  AND `index_name` IN (
      'uq_submissions_active_student',
      'idx_submissions_lecturer_period_status',
      'idx_submissions_student_period_status',
      'uq_lecturer_quotas_lecturer_period',
      'uq_periods_active_period_key',
      'idx_submission_history_submission'
  )
GROUP BY `table_name`, `index_name`
ORDER BY `table_name`, `index_name`;

-- 9. Fixture dosen pengujian FCFS: Dr. Andi Pratama, M.Kom.
--    Harus menunjukkan kuota 5, 3 APPROVED, 0 PENDING, sisa 2.
SELECT '9. Dosen pengujian FCFS' AS bagian;
SELECT
    `l`.`id` AS `lecturer_id`,
    `l`.`name` AS `lecturer_name`,
    `l`.`nidn`,
    `l`.`is_active`,
    `lq`.`quota`,
    SUM(CASE WHEN `s`.`status` = 'APPROVED' THEN 1 ELSE 0 END) AS `approved_count`,
    SUM(CASE WHEN `s`.`status` = 'PENDING'  THEN 1 ELSE 0 END) AS `pending_count`,
    SUM(CASE WHEN `s`.`status` = 'REJECTED' THEN 1 ELSE 0 END) AS `rejected_count`,
    `lq`.`quota`
        - SUM(CASE WHEN `s`.`status` = 'APPROVED' THEN 1 ELSE 0 END) AS `remaining_quota`
FROM `lecturers` AS `l`
JOIN `lecturer_quotas` AS `lq`
    ON `lq`.`lecturer_id` = `l`.`id`
    AND `lq`.`period_id` = (SELECT `id` FROM `periods` WHERE `is_active` = 1)
LEFT JOIN `submissions` AS `s`
    ON `s`.`lecturer_id` = `l`.`id`
    AND `s`.`period_id` = `lq`.`period_id`
WHERE `l`.`nidn` = '0012088501'
GROUP BY
    `l`.`id`, `l`.`name`, `l`.`nidn`, `l`.`is_active`, `lq`.`quota`;
