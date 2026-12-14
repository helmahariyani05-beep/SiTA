-- =====================================================================
-- Migration: Tambah kolom full_name dan photo_path pada tabel users
-- Tanggal  : 2026-12-13
-- Sifat    : Additive & aman untuk database aktif (tanpa reset/hapus data)
-- =====================================================================

USE `sita`;

ALTER TABLE `users`
    ADD COLUMN IF NOT EXISTS `full_name` VARCHAR(100) NULL AFTER `nip_nidn`,
    ADD COLUMN IF NOT EXISTS `photo_path` VARCHAR(255) NULL AFTER `full_name`;

UPDATE `users`
SET `full_name` = 'Oberyn Martell'
WHERE `id` = 1
  AND `role` = 'KAPRODI'
  AND (`full_name` IS NULL OR `full_name` = '');
