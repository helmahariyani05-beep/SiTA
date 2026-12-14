-- =====================================================================
-- Migration: Tambah kolom nip_nidn pada tabel users untuk login Kaprodi
-- Tanggal  : 2026-12-13
-- Sifat    : Additive & aman untuk database aktif (tanpa reset/hapus data)
-- =====================================================================

USE `sita`;

ALTER TABLE `users`
    ADD COLUMN IF NOT EXISTS `nip_nidn` VARCHAR(30) NULL AFTER `username`;

ALTER TABLE `users`
    ADD UNIQUE INDEX IF NOT EXISTS `uq_users_nip_nidn` (`nip_nidn`);

UPDATE `users`
SET `nip_nidn` = '198512122010012001'
WHERE `id` = 1
  AND `role` = 'KAPRODI'
  AND `nip_nidn` IS NULL;
