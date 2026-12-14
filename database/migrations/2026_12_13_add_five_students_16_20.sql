-- =====================================================================
-- Migration: Tambah 5 akun mahasiswa baru (mahasiswa16 s.d. mahasiswa20)
-- Tanggal  : 2026-12-13
-- Sifat    : Additive & aman untuk database aktif (tanpa reset/hapus data)
-- Password : mahasiswa123 (hash sama dengan mahasiswa01..mahasiswa15)
-- =====================================================================

USE `sita`;

START TRANSACTION;

INSERT INTO `users` (`username`, `nip_nidn`, `full_name`, `password_hash`, `role`, `is_active`)
SELECT 'mahasiswa16', NULL, NULL, '$2y$10$NgAmHqlbR649AH7JANY/ZubbmE.K4gh8050tVi3ZYofBVTUqSkzCW', 'MAHASISWA', 1
WHERE NOT EXISTS (SELECT 1 FROM `users` WHERE `username` = 'mahasiswa16');

INSERT INTO `users` (`username`, `nip_nidn`, `full_name`, `password_hash`, `role`, `is_active`)
SELECT 'mahasiswa17', NULL, NULL, '$2y$10$NgAmHqlbR649AH7JANY/ZubbmE.K4gh8050tVi3ZYofBVTUqSkzCW', 'MAHASISWA', 1
WHERE NOT EXISTS (SELECT 1 FROM `users` WHERE `username` = 'mahasiswa17');

INSERT INTO `users` (`username`, `nip_nidn`, `full_name`, `password_hash`, `role`, `is_active`)
SELECT 'mahasiswa18', NULL, NULL, '$2y$10$NgAmHqlbR649AH7JANY/ZubbmE.K4gh8050tVi3ZYofBVTUqSkzCW', 'MAHASISWA', 1
WHERE NOT EXISTS (SELECT 1 FROM `users` WHERE `username` = 'mahasiswa18');

INSERT INTO `users` (`username`, `nip_nidn`, `full_name`, `password_hash`, `role`, `is_active`)
SELECT 'mahasiswa19', NULL, NULL, '$2y$10$NgAmHqlbR649AH7JANY/ZubbmE.K4gh8050tVi3ZYofBVTUqSkzCW', 'MAHASISWA', 1
WHERE NOT EXISTS (SELECT 1 FROM `users` WHERE `username` = 'mahasiswa19');

INSERT INTO `users` (`username`, `nip_nidn`, `full_name`, `password_hash`, `role`, `is_active`)
SELECT 'mahasiswa20', NULL, NULL, '$2y$10$NgAmHqlbR649AH7JANY/ZubbmE.K4gh8050tVi3ZYofBVTUqSkzCW', 'MAHASISWA', 1
WHERE NOT EXISTS (SELECT 1 FROM `users` WHERE `username` = 'mahasiswa20');

INSERT INTO `students` (`user_id`, `nim`, `name`, `study_program`)
SELECT u.id, '20260016', 'Draco Malfoy', 'Teknik Informatika'
FROM `users` u
WHERE u.username = 'mahasiswa16'
  AND NOT EXISTS (SELECT 1 FROM `students` WHERE `nim` = '20260016');

INSERT INTO `students` (`user_id`, `nim`, `name`, `study_program`)
SELECT u.id, '20260017', 'Kaz Brekker', 'Sistem Informasi'
FROM `users` u
WHERE u.username = 'mahasiswa17'
  AND NOT EXISTS (SELECT 1 FROM `students` WHERE `nim` = '20260017');

INSERT INTO `students` (`user_id`, `nim`, `name`, `study_program`)
SELECT u.id, '20260018', 'Jo March', 'Teknik Informatika'
FROM `users` u
WHERE u.username = 'mahasiswa18'
  AND NOT EXISTS (SELECT 1 FROM `students` WHERE `nim` = '20260018');

INSERT INTO `students` (`user_id`, `nim`, `name`, `study_program`)
SELECT u.id, '20260019', 'Aegon Targaryen', 'Sistem Informasi'
FROM `users` u
WHERE u.username = 'mahasiswa19'
  AND NOT EXISTS (SELECT 1 FROM `students` WHERE `nim` = '20260019');

INSERT INTO `students` (`user_id`, `nim`, `name`, `study_program`)
SELECT u.id, '20260020', 'Elizabeth Bennet', 'Teknik Informatika'
FROM `users` u
WHERE u.username = 'mahasiswa20'
  AND NOT EXISTS (SELECT 1 FROM `students` WHERE `nim` = '20260020');

COMMIT;
