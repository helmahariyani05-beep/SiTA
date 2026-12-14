-- =====================================================================
-- SiTA (Sistem Tugas Akhir) - Data Awal (Seed)
-- Jalankan setelah database/schema.sql.
--
-- Akun demo:
--   Kaprodi   : 198512122010012001 (username: kaprodi) / kaprodi123
--   Mahasiswa : mahasiswa01 s.d. mahasiswa20 / mahasiswa123
--               (mahasiswa11, mahasiswa12, mahasiswa16..mahasiswa20 belum memiliki pengajuan)
--
-- Skenario utama pada periode aktif 2026-2027-GANJIL:
--   - Dosen Budi Santoso : kuota 5, 4 APPROVED, 3 PENDING.
--     Hanya satu dari tiga PENDING yang dapat disetujui.
--   - Dosen Sari Dewi    : kuota 3, 1 APPROVED (kuota independen).
--   - Dosen Agus Pratama : NONAKTIF, memiliki 1 PENDING untuk menguji
--     penolakan persetujuan karena dosen nonaktif.
--   - Dosen Dr. Andi Pratama, M.Kom. : kuota 5, 3 APPROVED, 0 PENDING.
--     Fixture pengujian FCFS tanpa antrean PENDING.
--   - Satu pengajuan REJECTED untuk menguji pengajuan ulang.
--   - Satu pengajuan historis pada periode lama untuk menguji isolasi kuota.
-- =====================================================================

USE `sita`;

SET NAMES utf8mb4;

START TRANSACTION;

-- =====================================================================
-- PERIODE
-- =====================================================================
INSERT INTO `periods`
    (`id`, `code`, `name`, `start_date`, `end_date`, `is_active`)
VALUES
    (1, '2026-2027-GANJIL', 'Semester Ganjil 2026/2027', '2026-08-01', '2026-12-31', 1),
    (2, '2025-2026-GENAP',  'Semester Genap 2025/2026',  '2026-02-01', '2026-07-31', 0);

-- =====================================================================
-- USERS
-- Password Kaprodi   : kaprodi123
-- Password Mahasiswa : mahasiswa123
-- =====================================================================
INSERT INTO `users`
    (`id`, `username`, `nip_nidn`, `full_name`, `password_hash`, `role`, `is_active`)
VALUES
    (1,  'kaprodi',     '198512122010012001', 'Oberyn Martell', '$2y$10$coAmv05l8vZLBmyyX.6XpOLv4TeYvw1EOx6aNmH3hYy/CvGeuEg7i', 'KAPRODI',   1),
    (2,  'mahasiswa01', NULL,                 NULL,             '$2y$10$NgAmHqlbR649AH7JANY/ZubbmE.K4gh8050tVi3ZYofBVTUqSkzCW', 'MAHASISWA', 1),
    (3,  'mahasiswa02', NULL,                 NULL,             '$2y$10$NgAmHqlbR649AH7JANY/ZubbmE.K4gh8050tVi3ZYofBVTUqSkzCW', 'MAHASISWA', 1),
    (4,  'mahasiswa03', NULL,                 NULL,             '$2y$10$NgAmHqlbR649AH7JANY/ZubbmE.K4gh8050tVi3ZYofBVTUqSkzCW', 'MAHASISWA', 1),
    (5,  'mahasiswa04', NULL,                 NULL,             '$2y$10$NgAmHqlbR649AH7JANY/ZubbmE.K4gh8050tVi3ZYofBVTUqSkzCW', 'MAHASISWA', 1),
    (6,  'mahasiswa05', NULL,                 NULL,             '$2y$10$NgAmHqlbR649AH7JANY/ZubbmE.K4gh8050tVi3ZYofBVTUqSkzCW', 'MAHASISWA', 1),
    (7,  'mahasiswa06', NULL,                 NULL,             '$2y$10$NgAmHqlbR649AH7JANY/ZubbmE.K4gh8050tVi3ZYofBVTUqSkzCW', 'MAHASISWA', 1),
    (8,  'mahasiswa07', NULL,                 NULL,             '$2y$10$NgAmHqlbR649AH7JANY/ZubbmE.K4gh8050tVi3ZYofBVTUqSkzCW', 'MAHASISWA', 1),
    (9,  'mahasiswa08', NULL,                 NULL,             '$2y$10$NgAmHqlbR649AH7JANY/ZubbmE.K4gh8050tVi3ZYofBVTUqSkzCW', 'MAHASISWA', 1),
    (10, 'mahasiswa09', NULL,                 NULL,             '$2y$10$NgAmHqlbR649AH7JANY/ZubbmE.K4gh8050tVi3ZYofBVTUqSkzCW', 'MAHASISWA', 1),
    (11, 'mahasiswa10', NULL,                 NULL,             '$2y$10$NgAmHqlbR649AH7JANY/ZubbmE.K4gh8050tVi3ZYofBVTUqSkzCW', 'MAHASISWA', 1),
    (12, 'mahasiswa11', NULL,                 NULL,             '$2y$10$NgAmHqlbR649AH7JANY/ZubbmE.K4gh8050tVi3ZYofBVTUqSkzCW', 'MAHASISWA', 1),
    (13, 'mahasiswa12', NULL,                 NULL,             '$2y$10$NgAmHqlbR649AH7JANY/ZubbmE.K4gh8050tVi3ZYofBVTUqSkzCW', 'MAHASISWA', 1),
    (14, 'mahasiswa13', NULL,                 NULL,             '$2y$10$NgAmHqlbR649AH7JANY/ZubbmE.K4gh8050tVi3ZYofBVTUqSkzCW', 'MAHASISWA', 1),
    (15, 'mahasiswa14', NULL,                 NULL,             '$2y$10$NgAmHqlbR649AH7JANY/ZubbmE.K4gh8050tVi3ZYofBVTUqSkzCW', 'MAHASISWA', 1),
    (16, 'mahasiswa15', NULL,                 NULL,             '$2y$10$NgAmHqlbR649AH7JANY/ZubbmE.K4gh8050tVi3ZYofBVTUqSkzCW', 'MAHASISWA', 1),
    (17, 'mahasiswa16', NULL,                 NULL,             '$2y$10$NgAmHqlbR649AH7JANY/ZubbmE.K4gh8050tVi3ZYofBVTUqSkzCW', 'MAHASISWA', 1),
    (18, 'mahasiswa17', NULL,                 NULL,             '$2y$10$NgAmHqlbR649AH7JANY/ZubbmE.K4gh8050tVi3ZYofBVTUqSkzCW', 'MAHASISWA', 1),
    (19, 'mahasiswa18', NULL,                 NULL,             '$2y$10$NgAmHqlbR649AH7JANY/ZubbmE.K4gh8050tVi3ZYofBVTUqSkzCW', 'MAHASISWA', 1),
    (20, 'mahasiswa19', NULL,                 NULL,             '$2y$10$NgAmHqlbR649AH7JANY/ZubbmE.K4gh8050tVi3ZYofBVTUqSkzCW', 'MAHASISWA', 1),
    (21, 'mahasiswa20', NULL,                 NULL,             '$2y$10$NgAmHqlbR649AH7JANY/ZubbmE.K4gh8050tVi3ZYofBVTUqSkzCW', 'MAHASISWA', 1);

-- =====================================================================
-- MAHASISWA
-- =====================================================================
INSERT INTO `students`
    (`id`, `user_id`, `nim`, `name`, `study_program`)
VALUES
    (1,  2,  '20260001', 'Ahmad Fauzi',      'Teknik Informatika'),
    (2,  3,  '20260002', 'Bunga Lestari',    'Teknik Informatika'),
    (3,  4,  '20260003', 'Citra Maharani',   'Sistem Informasi'),
    (4,  5,  '20260004', 'Dimas Saputra',    'Teknik Informatika'),
    (5,  6,  '20260005', 'Eka Putri',        'Sistem Informasi'),
    (6,  7,  '20260006', 'Fajar Nugroho',    'Teknik Informatika'),
    (7,  8,  '20260007', 'Gita Permata',     'Sistem Informasi'),
    (8,  9,  '20260008', 'Hendra Wijaya',    'Teknik Informatika'),
    (9,  10, '20260009', 'Indah Sari',       'Sistem Informasi'),
    (10, 11, '20260010', 'Joko Susilo',      'Teknik Informatika'),
    (11, 12, '20260011', 'Kania Putri',      'Teknik Informatika'),
    (12, 13, '20260012', 'Rizky Ramadhan',   'Sistem Informasi'),
    (13, 14, '20260013', 'Lestari Wulandari',      'Teknik Informatika'),
    (14, 15, '20260014', 'Muhammad Rizki Pratama', 'Sistem Informasi'),
    (15, 16, '20260015', 'Nadia Ayu Safitri',      'Teknik Informatika'),
    (16, 17, '20260016', 'Draco Malfoy',           'Teknik Informatika'),
    (17, 18, '20260017', 'Kaz Brekker',            'Sistem Informasi'),
    (18, 19, '20260018', 'Jo March',               'Teknik Informatika'),
    (19, 20, '20260019', 'Aegon Targaryen',        'Sistem Informasi'),
    (20, 21, '20260020', 'Elizabeth Bennet',       'Teknik Informatika');

-- =====================================================================
-- DOSEN
-- Agus Pratama sengaja nonaktif untuk pengujian dosen nonaktif.
-- =====================================================================
INSERT INTO `lecturers`
    (`id`, `name`, `nidn`, `expertise`, `is_active`)
VALUES
    (1, 'Budi Santoso, S.Kom., M.T.', '0011018501', 'Rekayasa Perangkat Lunak', 1),
    (2, 'Sari Dewi, S.Kom., M.Sc.',   '0022028801', 'Data Science',             1),
    (3, 'Agus Pratama, S.T., M.T.',   '0033037901', 'Jaringan Komputer',        0),
    (4, 'Dr. Andi Pratama, M.Kom.',   '0012088501', 'Kecerdasan Buatan',        1);

-- =====================================================================
-- KUOTA DOSEN PER PERIODE
-- =====================================================================
INSERT INTO `lecturer_quotas`
    (`id`, `lecturer_id`, `period_id`, `quota`)
VALUES
    -- Periode aktif
    (1, 1, 1, 5),
    (2, 2, 1, 3),
    (3, 3, 1, 2),
    (7, 4, 1, 5), -- Dosen pengujian FCFS: Dr. Andi Pratama, M.Kom.

    -- Periode lama (historis)
    (4, 1, 2, 8),
    (5, 2, 2, 4),
    (6, 3, 2, 2);

-- =====================================================================
-- PENGAJUAN
-- =====================================================================
INSERT INTO `submissions`
    (`id`, `student_id`, `lecturer_id`, `period_id`, `title`, `description`,
     `status`, `rejection_reason`, `submitted_at`, `updated_at`)
VALUES
    -- Periode aktif: 4 APPROVED pada Budi Santoso
    (1, 1, 1, 1,
     'Sistem Informasi Manajemen Tugas Akhir Berbasis Web',
     'Perancangan dan implementasi sistem informasi untuk mengelola pengajuan judul tugas akhir, bimbingan, dan persetujuan dosen.',
     'APPROVED', NULL, '2026-09-01 08:00:00', '2026-09-05 10:00:00'),

    (2, 2, 1, 1,
     'Aplikasi Mobile Pemesanan Layanan Servis Kendaraan',
     'Pengembangan aplikasi mobile untuk pemesanan dan pemantauan status servis kendaraan secara daring.',
     'APPROVED', NULL, '2026-09-02 09:00:00', '2026-09-05 10:05:00'),

    (3, 3, 1, 1,
     'Sistem Rekomendasi Mata Kuliah Menggunakan Collaborative Filtering',
     'Implementasi sistem rekomendasi mata kuliah berdasarkan riwayat nilai dan preferensi mahasiswa.',
     'APPROVED', NULL, '2026-09-03 09:30:00', '2026-09-05 10:10:00'),

    (4, 4, 1, 1,
     'Pengembangan REST API untuk Integrasi Layanan Akademik',
     'Perancangan REST API yang aman dan terdokumentasi untuk integrasi antarlayanan akademik kampus.',
     'APPROVED', NULL, '2026-09-04 10:00:00', '2026-09-05 10:15:00'),

    -- Periode aktif: 3 PENDING pada Budi Santoso (skenario 5/4/3)
    (5, 5, 1, 1,
     'Dashboard Monitoring Kualitas Perangkat Jaringan',
     'Pembuatan dashboard untuk memantau kualitas dan ketersediaan perangkat jaringan laboratorium.',
     'PENDING', NULL, '2026-09-06 08:30:00', '2026-09-06 08:30:00'),

    (6, 6, 1, 1,
     'Aplikasi Pengelolaan Inventaris Laboratorium Komputer',
     'Aplikasi berbasis web untuk mencatat, memantau, dan melaporkan inventaris laboratorium komputer.',
     'PENDING', NULL, '2026-09-06 09:00:00', '2026-09-06 09:00:00'),

    (7, 7, 1, 1,
     'Sistem Absensi Mahasiswa Berbasis QR Code',
     'Sistem absensi mahasiswa menggunakan QR code dengan validasi waktu dan rekap kehadiran.',
     'PENDING', NULL, '2026-09-06 09:30:00', '2026-09-06 09:30:00'),

    -- Periode aktif: kuota Sari Dewi independen
    (8, 8, 2, 1,
     'Analisis Sentimen Ulasan E-Commerce Menggunakan Machine Learning',
     'Analisis sentimen ulasan produk e-commerce menggunakan metode machine learning dan visualisasi hasil.',
     'APPROVED', NULL, '2026-09-07 08:00:00', '2026-09-08 09:00:00'),

    -- Periode aktif: REJECTED, boleh diajukan ulang
    (9, 9, 1, 1,
     'Sistem Informasi Akademik Berbasis Desktop',
     'Pengembangan sistem informasi akademik berbasis desktop untuk kebutuhan administrasi program studi.',
     'REJECTED',
     'Topik belum sesuai dengan bidang keahlian dosen pembimbing.',
     '2026-09-09 09:00:00', '2026-09-10 11:00:00'),

    -- Periode aktif: PENDING pada dosen nonaktif
    (10, 10, 3, 1,
     'Implementasi Segmentasi Jaringan VLAN pada Laboratorium Kampus',
     'Perancangan dan implementasi segmentasi VLAN untuk meningkatkan keamanan jaringan laboratorium kampus.',
     'PENDING', NULL, '2026-09-11 10:00:00', '2026-09-11 10:00:00'),

    -- Periode aktif: 3 APPROVED pada Dr. Andi Pratama, M.Kom. (kuota 5, tanpa PENDING)
    (12, 13, 4, 1,
     'Deteksi Dini Penyakit Daun Padi Menggunakan Convolutional Neural Network',
     'Pengembangan model computer vision untuk mendeteksi penyakit daun padi secara dini berdasarkan citra daun.',
     'APPROVED', NULL, '2026-09-12 08:00:00', '2026-09-13 09:00:00'),

    (13, 14, 4, 1,
     'Chatbot Layanan Akademik Berbasis Natural Language Processing',
     'Pembuatan chatbot untuk menjawab pertanyaan layanan akademik mahasiswa menggunakan pemrosesan bahasa alami.',
     'APPROVED', NULL, '2026-09-12 08:30:00', '2026-09-13 09:05:00'),

    (14, 15, 4, 1,
     'Sistem Rekomendasi Topik Tugas Akhir Menggunakan Content-Based Filtering',
     'Implementasi sistem rekomendasi topik tugas akhir berdasarkan minat dan riwayat bidang keahlian mahasiswa.',
     'APPROVED', NULL, '2026-09-12 09:00:00', '2026-09-13 09:10:00'),

    -- Periode lama: APPROVED historis untuk menguji isolasi kuota per periode
    (11, 1, 1, 2,
     'Sistem Informasi Perpustakaan Berbasis Web',
     'Pengembangan sistem informasi perpustakaan untuk pengelolaan katalog, peminjaman, dan pengembalian buku.',
     'APPROVED', NULL, '2026-03-10 08:00:00', '2026-03-12 09:00:00');

-- =====================================================================
-- RIWAYAT PENGAJUAN
-- old_status NULL = riwayat pembuatan pengajuan.
-- =====================================================================
INSERT INTO `submission_history`
    (`id`, `submission_id`, `old_status`, `new_status`, `changed_by`, `note`, `created_at`)
VALUES
    -- Riwayat pembuatan
    (1,  1,  NULL, 'PENDING', 2,  'Pengajuan dibuat oleh mahasiswa.', '2026-09-01 08:00:00'),
    (2,  2,  NULL, 'PENDING', 3,  'Pengajuan dibuat oleh mahasiswa.', '2026-09-02 09:00:00'),
    (3,  3,  NULL, 'PENDING', 4,  'Pengajuan dibuat oleh mahasiswa.', '2026-09-03 09:30:00'),
    (4,  4,  NULL, 'PENDING', 5,  'Pengajuan dibuat oleh mahasiswa.', '2026-09-04 10:00:00'),
    (5,  5,  NULL, 'PENDING', 6,  'Pengajuan dibuat oleh mahasiswa.', '2026-09-06 08:30:00'),
    (6,  6,  NULL, 'PENDING', 7,  'Pengajuan dibuat oleh mahasiswa.', '2026-09-06 09:00:00'),
    (7,  7,  NULL, 'PENDING', 8,  'Pengajuan dibuat oleh mahasiswa.', '2026-09-06 09:30:00'),
    (8,  8,  NULL, 'PENDING', 9,  'Pengajuan dibuat oleh mahasiswa.', '2026-09-07 08:00:00'),
    (9,  9,  NULL, 'PENDING', 10, 'Pengajuan dibuat oleh mahasiswa.', '2026-09-09 09:00:00'),
    (10, 10, NULL, 'PENDING', 11, 'Pengajuan dibuat oleh mahasiswa.', '2026-09-11 10:00:00'),
    (11, 11, NULL, 'PENDING', 2,  'Pengajuan dibuat oleh mahasiswa.', '2026-03-10 08:00:00'),
    (19, 12, NULL, 'PENDING', 14, 'Pengajuan dibuat oleh mahasiswa.', '2026-09-12 08:00:00'),
    (20, 13, NULL, 'PENDING', 15, 'Pengajuan dibuat oleh mahasiswa.', '2026-09-12 08:30:00'),
    (21, 14, NULL, 'PENDING', 16, 'Pengajuan dibuat oleh mahasiswa.', '2026-09-12 09:00:00'),

    -- Persetujuan
    (12, 1,  'PENDING', 'APPROVED', 1, 'Pengajuan disetujui oleh Kaprodi.', '2026-09-05 10:00:00'),
    (13, 2,  'PENDING', 'APPROVED', 1, 'Pengajuan disetujui oleh Kaprodi.', '2026-09-05 10:05:00'),
    (14, 3,  'PENDING', 'APPROVED', 1, 'Pengajuan disetujui oleh Kaprodi.', '2026-09-05 10:10:00'),
    (15, 4,  'PENDING', 'APPROVED', 1, 'Pengajuan disetujui oleh Kaprodi.', '2026-09-05 10:15:00'),
    (16, 8,  'PENDING', 'APPROVED', 1, 'Pengajuan disetujui oleh Kaprodi.', '2026-09-08 09:00:00'),
    (17, 11, 'PENDING', 'APPROVED', 1, 'Pengajuan disetujui oleh Kaprodi.', '2026-03-12 09:00:00'),
    (22, 12, 'PENDING', 'APPROVED', 1, 'Pengajuan disetujui oleh Kaprodi.', '2026-09-13 09:00:00'),
    (23, 13, 'PENDING', 'APPROVED', 1, 'Pengajuan disetujui oleh Kaprodi.', '2026-09-13 09:05:00'),
    (24, 14, 'PENDING', 'APPROVED', 1, 'Pengajuan disetujui oleh Kaprodi.', '2026-09-13 09:10:00'),

    -- Penolakan
    (18, 9,  'PENDING', 'REJECTED', 1,
     'Topik belum sesuai dengan bidang keahlian dosen pembimbing.',
     '2026-09-10 11:00:00');

COMMIT;
