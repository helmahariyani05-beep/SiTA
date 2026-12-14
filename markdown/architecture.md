# ARCHITECTURE.md

## 1. Tujuan

Dokumen ini menjelaskan arsitektur sistem, struktur database, alur data, desain API, dan strategi transaksi untuk SiTA (Sistem Tugas Akhir).

Arsitektur ini berfokus pada pengendalian kuota dosen per periode tugas akhir secara ketat, integritas data, pembatasan hak akses berdasarkan peran, dan keamanan proses persetujuan pengajuan yang terjadi secara bersamaan.

Sistem menggunakan satu periode tugas akhir aktif. Periode aktif dan kuota dosen per periode disiapkan melalui database. Aplikasi tidak menyediakan pengelolaan periode.

## 2. Teknologi

- Frontend: HTML, CSS, JavaScript, Bootstrap 5
- Backend: PHP Native REST API
- Database: MySQL 8.0.16+ atau MariaDB 10.2+ (sesuai versi XAMPP yang digunakan)
- Storage Engine: InnoDB
- Authentication: PHP Session
- Environment: XAMPP
- API Testing: Postman untuk pengujian fungsional; alat paralel untuk pengujian race condition
- Isolasi transaksi kritis: `READ COMMITTED`
- Constraint database: generated column dan `CHECK` harus didukung oleh versi database yang digunakan

## 3. Arsitektur 3-Tier

### Tier 1 — Client / Presentation Layer

Tanggung jawab:

- Menampilkan antarmuka pengguna untuk Mahasiswa dan Kaprodi.
- Mengirim permintaan ke REST API.
- Menampilkan periode aktif, kuota dosen, sisa kuota, dan status pengajuan.
- Melakukan validasi form dasar.
- Menangani respons API dan pesan kesalahan.
- Tidak menyediakan aksi pembatalan pengajuan atau pembatalan `APPROVED`.

Validasi di sisi client hanya bertujuan untuk meningkatkan pengalaman pengguna. Seluruh validasi penting harus dilakukan kembali di backend.

### Tier 2 — Business Logic / REST API Layer

Tanggung jawab:

- Menangani routing API dan permintaan HTTP.
- Melakukan autentikasi pengguna dan memvalidasi hak akses berdasarkan peran.
- Menentukan periode aktif dari database.
- Memvalidasi pengajuan judul tugas akhir.
- Memproses persetujuan dan penolakan pengajuan.
- Menegakkan batasan kuota dosen per periode.
- Memvalidasi status aktif dosen.
- Mengelola transaksi database dengan isolasi `READ COMMITTED`.
- Menerapkan urutan lock yang konsisten.
- Mengembalikan respons JSON yang konsisten.

Aturan bisnis tidak boleh hanya diterapkan di frontend.

### Tier 3 — Relational Database Layer

Tanggung jawab:

- Menyimpan data pengguna, mahasiswa, dosen, periode, kuota per periode, pengajuan, dan riwayat persetujuan.
- Menegakkan primary key, foreign key, UNIQUE, dan CHECK.
- Menjaga integritas data.
- Mendukung operasi transaksional.
- Mencegah ketidakkonsistenan alokasi kuota melalui row-level locking.
- Menjamin satu pengajuan aktif per mahasiswa per periode melalui unique constraint.

Seluruh tabel database harus menggunakan InnoDB untuk mendukung transaksi dan row-level locking.

## 4. Struktur Proyek

Struktur direktori yang disarankan:

```text
SiTA/
├── client/
│   ├── mahasiswa/
│   ├── kaprodi/
│   ├── assets/
│   │   ├── css/
│   │   └── js/
│   └── index.html
│
├── api/
│   ├── .htaccess
│   ├── bootstrap.php
│   ├── index.php
│   ├── config/
│   │   ├── database.php
│   │   └── session.php
│   ├── routes/
│   │   ├── auth.php
│   │   ├── dashboard.php
│   │   ├── lecturers.php
│   │   ├── students.php
│   │   └── submissions.php
│   ├── controllers/
│   ├── services/
│   ├── repositories/
│   ├── middleware/
│   └── utils/
│
├── database/
│   ├── .htaccess
│   ├── schema.sql
│   ├── seed.sql
│   └── verify.sql
│
├── tests/
│   └── README.md
│
├── .htaccess
├── requirements.md
├── architecture.md
├── rules.md
└── tasks.md
```

`seed.sql` digunakan untuk menyiapkan satu periode aktif dan kuota dosen per periode. Tidak ada fitur pengelolaan periode di aplikasi.

## 5. Model Data

### Users

- id (PK)
- username (UNIQUE)
- password_hash
- role (MAHASISWA, KAPRODI)
- is_active
- created_at

### Students

- id (PK)
- user_id (FK, UNIQUE)
- nim (UNIQUE)
- name
- study_program

### Lecturers

- id (PK)
- name
- nidn (UNIQUE)
- expertise
- is_active

Kuota tidak disimpan di tabel ini. Kuota disimpan per periode di `Lecturer_Quotas`.

### Periods

- id (PK)
- code (UNIQUE)
- name
- start_date
- end_date
- is_active
- created_at
- updated_at

Hanya boleh ada satu periode aktif. Constraint database harus menjamin tidak ada dua baris dengan `is_active = 1`, misalnya melalui kolom turunan yang hanya berisi nilai ketika periode aktif dan UNIQUE pada kolom tersebut.

### Lecturer_Quotas

- id (PK)
- lecturer_id (FK)
- period_id (FK)
- quota
- created_at
- updated_at

Constraint:

- UNIQUE (`lecturer_id`, `period_id`)
- CHECK (`quota` >= 0)

Jika baris kuota untuk dosen dan periode tertentu tidak ada, kuota dianggap 0 dan persetujuan ditolak.

### Submissions

- id (PK)
- student_id (FK)
- lecturer_id (FK)
- period_id (FK)
- title
- description
- status (PENDING, APPROVED, REJECTED)
- rejection_reason
- submitted_at
- updated_at

Constraint dan index:

- CHECK status hanya PENDING, APPROVED, REJECTED.
- Kolom turunan `active_student_key` berisi `student_id` jika status PENDING atau APPROVED, dan NULL jika REJECTED.
- UNIQUE (`period_id`, `active_student_key`) menjamin satu pengajuan aktif per mahasiswa per periode.
- INDEX (`lecturer_id`, `period_id`, `status`) untuk perhitungan kuota.
- INDEX (`student_id`, `period_id`, `status`) untuk validasi pengajuan aktif.

### Submission_History

- id (PK)
- submission_id (FK)
- old_status
- new_status
- changed_by (FK ke Users)
- note
- created_at

Status yang dicatat hanya PENDING, APPROVED, dan REJECTED.

## 6. Relasi Antar Data

- Users (1) — (1) Students
- Students (1) — (N) Submissions
- Lecturers (1) — (N) Submissions
- Periods (1) — (N) Submissions
- Periods (1) — (N) Lecturer_Quotas
- Lecturers (1) — (N) Lecturer_Quotas
- Submissions (1) — (N) Submission_History
- Users (1) — (N) Submission_History

## 7. Desain API

Semua endpoint yang dilindungi wajib memeriksa autentikasi dan hak akses. Respons menggunakan format JSON yang konsisten.

Periode aktif disertakan pada data respons yang relevan. Tidak ada endpoint pengelolaan periode, pembatalan pengajuan, atau pembatalan `APPROVED`.

### Authentication

| Method | Endpoint | Fungsi |
|---|---|---|
| POST | `/api/auth/login` | Autentikasi pengguna |
| POST | `/api/auth/logout` | Mengakhiri sesi pengguna |
| GET | `/api/auth/me` | Mendapatkan data pengguna yang sedang login |

### Mahasiswa

| Method | Endpoint | Fungsi |
|---|---|---|
| GET | `/api/lecturers` | Melihat periode aktif serta dosen aktif, kuota, jumlah terpakai, dan sisa kuota pada periode aktif |
| POST | `/api/submissions` | Mengajukan judul tugas akhir pada periode aktif |
| GET | `/api/submissions/my` | Melihat pengajuan milik sendiri beserta periode dan riwayat |

`GET /api/lecturers` mengembalikan objek `{ "period": { ... }, "lecturers": [ ... ] }`. `POST /api/submissions` hanya menerima judul, deskripsi, dan `lecturer_id`. `student_id` dan `period_id` ditentukan oleh server dari sesi dan periode aktif.

### Kaprodi

| Method | Endpoint | Fungsi |
|---|---|---|
| GET | `/api/kaprodi/dashboard` | Statistik dashboard pada periode aktif |
| GET | `/api/kaprodi/students` | Melihat daftar mahasiswa |
| POST | `/api/kaprodi/students` | Menambahkan mahasiswa |
| PUT | `/api/kaprodi/students/{id}` | Mengubah data mahasiswa |
| GET | `/api/kaprodi/lecturers` | Melihat periode aktif serta dosen, status aktif, kuota, dan penggunaan kuota periode aktif |
| POST | `/api/kaprodi/lecturers` | Menambahkan dosen |
| PUT | `/api/kaprodi/lecturers/{id}` | Mengubah data dosen dan status aktif; tidak mengubah kuota |
| PUT | `/api/kaprodi/lecturers/{id}/quota` | Mengubah kuota dosen pada periode aktif secara transaksional |
| GET | `/api/kaprodi/submissions` | Melihat pengajuan pada periode aktif, dengan filter status |
| PUT | `/api/kaprodi/submissions/{id}/approve` | Menyetujui pengajuan |
| PUT | `/api/kaprodi/submissions/{id}/reject` | Menolak pengajuan beserta alasannya |

`GET /api/kaprodi/lecturers` mengembalikan objek `{ "period": { ... }, "lecturers": [ ... ] }`. Kuota dosen hanya diubah melalui endpoint kuota. `PUT /api/kaprodi/lecturers/{id}` tidak boleh mengubah kuota.

### Kontrak Pembuatan Akun Mahasiswa

`POST /api/kaprodi/students` hanya dapat diakses oleh Kaprodi. Endpoint ini membuat baris `users` dan `students` dalam satu transaksi database.

Request body:

```json
{
  "username": "mahasiswa11",
  "password": "rahasia123",
  "nim": "20260011",
  "name": "Nama Mahasiswa",
  "study_program": "Teknik Informatika"
}
```

Aturan:

- `username` wajib, 3–50 karakter, hanya huruf, angka, titik, garis bawah, atau tanda hubung, dan unik.
- `password` wajib, 8–72 byte. Password di-hash menggunakan algoritma hashing password PHP yang aman.
- `nim` wajib, 1–20 karakter alfanumerik, dan unik.
- `name` wajib, maksimal 100 karakter.
- `study_program` wajib, maksimal 100 karakter.
- Server menetapkan `role = MAHASISWA`, `is_active = 1`, dan `students.user_id` dari hasil insert `users`.
- Client tidak boleh mengirim atau menentukan `role`, `user_id`, `is_active`, atau `password_hash`.
- Jika insert `students` gagal, insert `users` wajib di-rollback.
- Duplikasi `username` dikembalikan sebagai `409 USERNAME_TAKEN`.
- Duplikasi `nim` dikembalikan sebagai `409 NIM_TAKEN`.

Response sukses `201`:

```json
{
  "success": true,
  "message": "Akun mahasiswa berhasil dibuat.",
  "code": null,
  "data": {
    "id": 11,
    "user_id": 12,
    "username": "mahasiswa11",
    "nim": "20260011",
    "name": "Nama Mahasiswa",
    "study_program": "Teknik Informatika",
    "is_active": true
  }
}
```

`PUT /api/kaprodi/students/{id}` hanya mengubah data akademik mahasiswa: `nim`, `name`, dan `study_program`. Endpoint ini tidak mengubah `username`, `password`, `role`, atau `is_active`.

### Kontrak Body Endpoint Lain

| Endpoint | Body yang Diterima |
|---|---|
| `POST /api/auth/login` | `username`, `password` |
| `POST /api/submissions` | `title`, `description`, `lecturer_id` |
| `POST /api/kaprodi/lecturers` | `name`, `nidn`, `expertise`, `is_active` opsional |
| `PUT /api/kaprodi/lecturers/{id}` | `name`, `nidn`, `expertise`, `is_active` |
| `PUT /api/kaprodi/lecturers/{id}/quota` | `quota` |
| `PUT /api/kaprodi/submissions/{id}/reject` | `rejection_reason` |

Endpoint approve tidak menerima body. `period_id`, `student_id`, dan status tidak boleh ditentukan oleh client.

## 8. Alur Proses Utama

### Resolusi Periode Aktif

1. Server membaca satu periode dengan `is_active = 1`.
2. Jika tidak ada periode aktif, operasi tulis ditolak dengan pesan yang jelas.
3. `period_id` pada pengajuan baru diambil dari periode aktif, bukan dari input client.
4. Persetujuan hanya boleh dilakukan untuk pengajuan pada periode yang aktif.

### Pengajuan Judul Tugas Akhir

1. Mahasiswa mengirimkan judul, deskripsi, dan dosen yang dipilih.
2. API memvalidasi identitas mahasiswa dari sesi dan data permintaan.
3. API menentukan periode aktif.
4. API memeriksa apakah dosen tersedia dan aktif.
5. API memeriksa apakah mahasiswa sudah memiliki pengajuan aktif pada periode tersebut.
6. API membuat pengajuan dengan status PENDING dan mencatat riwayat dalam transaksi yang sama.
7. API membandingkan jumlah pengajuan APPROVED dengan kuota dosen. Jika kuota sudah penuh, pengajuan langsung diubah menjadi REJECTED dengan alasan otomatis dan dicatat pada riwayat.
8. Unique constraint `(period_id, active_student_key)` menjadi pengaman terakhir jika ada permintaan bersamaan.
9. API mengembalikan respons berhasil atau konflik.

Pengajuan PENDING tidak menggunakan kuota, tetapi pembuatan tetap memeriksa kuota: jika seluruh kuota sudah terpakai oleh pengajuan APPROVED, pengajuan langsung ditolak otomatis.

### Persetujuan Pengajuan

1. Kaprodi mengirim permintaan persetujuan terhadap suatu pengajuan.
2. API memulai transaksi dengan isolasi `READ COMMITTED`.
3. API mengunci baris data dosen yang dipilih menggunakan `SELECT ... FOR UPDATE`.
4. API memvalidasi dosen ada dan `is_active = 1`.
5. API mengunci baris pengajuan menggunakan `SELECT ... FOR UPDATE`.
6. API memvalidasi pengajuan masih berstatus PENDING, dosen sesuai, dan periode pengajuan adalah periode aktif.
7. API memastikan tidak ada pengajuan APPROVED lain untuk mahasiswa dan periode yang sama.
8. API menghitung jumlah pengajuan APPROVED untuk dosen dan periode tersebut.
9. API memvalidasi apakah kuota masih tersedia. Jika baris kuota tidak ada, kuota dianggap 0.
10. API mengubah status pengajuan menjadi APPROVED.
11. API mencatat perubahan status ke dalam riwayat.
12. API melakukan COMMIT.
13. Jika validasi atau operasi database gagal, transaksi dibatalkan melalui ROLLBACK.

### Aturan FCFS dan Penolakan Otomatis

Urutan prioritas pengajuan pada dosen dan periode yang sama:

1. `submitted_at` paling awal.
2. Jika `submitted_at` sama, `id` paling kecil.

Aturan:

- Pengajuan `PENDING` yang lebih baru tidak boleh disetujui selama masih ada pengajuan `PENDING` yang lebih awal pada dosen dan periode yang sama.
- Persetujuan yang melanggar urutan ditolak dengan `409 FCFS_ORDER_VIOLATION` dan menyertakan `blocking_submission_id`.
- Saat pengajuan dibuat, sistem membandingkan jumlah `APPROVED` dengan kuota. Jika kuota sudah penuh, pengajuan langsung ditolak otomatis (`PENDING -> REJECTED`) dengan alasan kuota penuh.
- Setelah persetujuan membuat jumlah `APPROVED` sama dengan kuota, seluruh pengajuan `PENDING` lain pada dosen dan periode tersebut ditolak otomatis.
- Setiap penolakan otomatis dicatat pada `submission_history` dalam transaksi yang sama.
- Penolakan manual pengajuan terdahulu tidak menghentikan antrean; pengajuan berikutnya menjadi kandidat FCFS berikutnya.

### Penolakan Pengajuan

1. Kaprodi mengirimkan penolakan beserta alasannya.
2. API memulai transaksi dengan isolasi `READ COMMITTED`.
3. API mengunci baris pengajuan menggunakan `SELECT ... FOR UPDATE`.
4. API memeriksa apakah pengajuan masih berstatus PENDING.
5. API mengubah status pengajuan menjadi REJECTED.
6. API mencatat alasan penolakan dan riwayat perubahan.
7. API melakukan COMMIT.
8. Jika gagal, transaksi dibatalkan melalui ROLLBACK.

Penolakan tidak mengunci dosen karena tidak mengubah kuota. Penolakan tidak boleh mengunci dosen setelah mengunci pengajuan.

### Perubahan Kuota Dosen

1. Kaprodi mengirimkan kuota baru untuk dosen pada periode aktif.
2. API memulai transaksi dengan isolasi `READ COMMITTED`.
3. API menentukan periode aktif.
4. API mengunci baris data dosen menggunakan `SELECT ... FOR UPDATE`.
5. API memvalidasi dosen ada.
6. API menghitung jumlah pengajuan APPROVED untuk dosen dan periode tersebut.
7. API menolak jika kuota baru negatif atau lebih kecil dari jumlah APPROVED.
8. API memperbarui atau membuat baris `Lecturer_Quotas` untuk dosen dan periode tersebut.
9. API melakukan COMMIT.
10. Jika gagal, transaksi dibatalkan melalui ROLLBACK.

### Deaktivasi Dosen

1. Kaprodi mengubah status dosen menjadi tidak aktif.
2. API memulai transaksi dan mengunci baris dosen.
3. API mengubah `is_active` menjadi 0.
4. API melakukan COMMIT.
5. Pengajuan APPROVED yang sudah ada tetap berlaku dan tetap dihitung dalam kuota periode tersebut.
6. Pengajuan PENDING yang tersisa tidak dapat disetujui dan harus ditolak oleh Kaprodi.

### Pergantian Periode

Pergantian periode dilakukan di luar aplikasi melalui database. Sebelum periode baru diaktifkan, seluruh pengajuan PENDING pada periode lama harus diselesaikan. Kuota dosen untuk periode baru harus disiapkan melalui database. Pengajuan APPROVED pada periode lama tetap tersimpan sebagai data historis dan tidak dihitung pada kuota periode baru.

## 9. Integritas Kuota & Pencegahan Race Condition

Penggunaan kuota dosen ditentukan berdasarkan jumlah pengajuan berstatus APPROVED untuk dosen dan periode yang sama.

### Isolasi Transaksi

Transaksi persetujuan, penolakan, perubahan kuota, deaktivasi dosen, dan pembuatan pengajuan menggunakan isolasi `READ COMMITTED`.

Alasan:

- `READ COMMITTED` membuat setiap pernyataan membaca data terbaru yang sudah di-commit.
- Setelah transaksi lain melepas lock dosen, transaksi berikutnya yang menghitung APPROVED akan melihat hasil commit terbaru.
- Pendekatan ini menghindari snapshot basi yang dapat terjadi pada `REPEATABLE READ` ketika hitungan dilakukan setelah menunggu lock.

### Urutan Lock

Urutan lock yang wajib digunakan:

1. Baris dosen.
2. Baris pengajuan.

Aturan:

- Persetujuan mengunci dosen, lalu pengajuan.
- Perubahan kuota mengunci dosen.
- Deaktivasi dosen mengunci dosen.
- Penolakan hanya mengunci pengajuan.
- Tidak ada alur yang boleh mengunci pengajuan lalu dosen.
- Tidak ada alur yang boleh mengunci dua dosen sekaligus.

Urutan ini mencegah deadlock antara persetujuan, penolakan, perubahan kuota, dan deaktivasi.

### Titik Penguncian Kuota

Baris data dosen berfungsi sebagai titik penguncian untuk seluruh permintaan yang mengubah alokasi kuota dosen tersebut, termasuk persetujuan, perubahan kuota, dan deaktivasi dosen. Dengan demikian, proses alokasi kuota dilakukan secara bergantian pada bagian kritisnya.

### Strategi Transaksi Persetujuan

1. Memulai transaksi `READ COMMITTED`.
2. Mengunci baris data dosen menggunakan `SELECT ... FOR UPDATE`.
3. Memvalidasi dosen aktif.
4. Mengunci baris pengajuan menggunakan `SELECT ... FOR UPDATE`.
5. Memastikan pengajuan masih berstatus PENDING dan berada pada periode aktif.
6. Memastikan tidak ada pengajuan PENDING lain yang lebih awal (FCFS) pada dosen dan periode yang sama.
7. Menghitung jumlah pengajuan APPROVED untuk dosen dan periode tersebut.
8. Menolak persetujuan jika jumlah APPROVED sudah sama dengan atau melebihi kuota.
9. Mengubah status pengajuan menjadi APPROVED.
10. Menambahkan catatan riwayat pengajuan.
11. Jika jumlah APPROVED sekarang sama dengan kuota, menolak otomatis seluruh PENDING lain pada dosen dan periode tersebut beserta riwayatnya.
12. Melakukan COMMIT.

Jika salah satu proses gagal, transaksi harus dibatalkan melalui ROLLBACK.

Pembacaan awal untuk menentukan dosen dari suatu pengajuan boleh dilakukan sebelum transaksi. Namun, status pengajuan, dosen, periode, dan kuota wajib divalidasi ulang setelah lock diperoleh.

### Strategi Transaksi Perubahan Kuota

1. Memulai transaksi `READ COMMITTED`.
2. Mengunci baris data dosen menggunakan `SELECT ... FOR UPDATE`.
3. Menghitung jumlah pengajuan APPROVED untuk dosen dan periode aktif.
4. Menolak jika kuota baru lebih kecil dari jumlah APPROVED atau bernilai negatif.
5. Memperbarui kuota pada `Lecturer_Quotas`.
6. Melakukan COMMIT.

Karena persetujuan dan perubahan kuota mengunci baris dosen yang sama, keduanya tidak dapat membaca dan mengubah kuota secara bersamaan.

### Satu Pengajuan Aktif per Mahasiswa

Unique constraint `(period_id, active_student_key)` menjamin satu mahasiswa hanya memiliki satu pengajuan aktif pada periode yang sama. Pengajuan REJECTED tidak mengisi `active_student_key`, sehingga mahasiswa dapat mengajukan ulang. Pengajuan APPROVED tetap mengisi `active_student_key`, sehingga mahasiswa tidak dapat membuat pengajuan baru pada periode yang sama.

### Dosen Nonaktif

Persetujuan memvalidasi `is_active` setelah mengunci baris dosen. Dosen nonaktif tidak dapat menerima persetujuan baru. Pengajuan PENDING yang sudah ada tetap tersimpan, tetapi harus ditolak oleh Kaprodi.

### Penanganan Deadlock dan Lock Timeout

- Deadlock dan lock wait timeout harus ditangani dan dipetakan ke respons yang sesuai, bukan error 500 yang membocorkan detail.
- Deadlock dapat dicoba ulang secara terbatas jika operasi idempoten dan aman.
- Lock wait timeout harus dikembalikan sebagai konflik atau layanan sementara tidak tersedia.
- Detail error database tidak boleh ditampilkan kepada pengguna.

### Catatan Pengujian Konkurensi

PHP session dapat menyerialkan request dari sesi yang sama. Pengujian race condition harus menggunakan sesi pengguna yang berbeda atau menutup session sebelum bagian kritis, serta alat yang benar-benar mengirim request paralel. Postman Collection Runner bersifat sekuensial dan tidak cukup untuk menguji race condition.

## 10. Integritas Database

- Seluruh tabel harus menggunakan InnoDB.
- Setiap tabel harus memiliki primary key.
- Foreign key harus digunakan untuk menjaga relasi data yang valid.
- Foreign key menggunakan `ON DELETE RESTRICT` untuk data yang memiliki riwayat.
- Username dan NIM harus bersifat unik.
- NIDN harus bersifat unik.
- Kode periode harus bersifat unik.
- Hanya boleh ada satu periode aktif.
- Pasangan `(lecturer_id, period_id)` pada `Lecturer_Quotas` harus unik.
- Kuota tidak boleh bernilai negatif.
- Status pengajuan harus menggunakan nilai PENDING, APPROVED, atau REJECTED.
- Satu mahasiswa hanya boleh memiliki satu pengajuan aktif per periode.
- Perubahan status pengajuan dan pencatatan riwayat harus dilakukan dalam transaksi yang sama.
- Query database harus menggunakan prepared statement.
- Index yang diperlukan:
  - `submissions(lecturer_id, period_id, status)`
  - `submissions(student_id, period_id, status)`
  - `submission_history(submission_id)`
  - `lecturer_quotas(lecturer_id, period_id)`

## 11. Validasi & Penanganan Kesalahan

| Kondisi | HTTP Status | Kode Error |
|---|---:|---|
| Input tidak valid | 400 | `VALIDATION_ERROR` |
| Belum terautentikasi / kredensial salah | 401 | `UNAUTHENTICATED` |
| Kredensial login salah | 401 | `INVALID_CREDENTIALS` |
| Tidak memiliki hak akses | 403 | `FORBIDDEN` |
| Data tidak ditemukan | 404 | `NOT_FOUND` |
| Method HTTP tidak didukung | 405 | `METHOD_NOT_ALLOWED` |
| Pengajuan sudah diproses | 409 | `SUBMISSION_ALREADY_PROCESSED` |
| Pengajuan disetujui tidak sesuai urutan FCFS | 409 | `FCFS_ORDER_VIOLATION` |
| Kuota dosen penuh | 409 | `QUOTA_FULL` |
| Dosen nonaktif | 409 | `LECTURER_INACTIVE` |
| Mahasiswa sudah memiliki pengajuan aktif | 409 | `ACTIVE_SUBMISSION_EXISTS` |
| Periode pengajuan tidak aktif | 409 | `PERIOD_NOT_ACTIVE` |
| Tidak ada periode aktif | 409 | `NO_ACTIVE_PERIOD` |
| Kuota baru di bawah jumlah APPROVED | 409 | `QUOTA_BELOW_APPROVED` |
| Username sudah digunakan | 409 | `USERNAME_TAKEN` |
| NIM sudah digunakan | 409 | `NIM_TAKEN` |
| NIDN sudah digunakan | 409 | `NIDN_TAKEN` |
| Konflik transaksi / deadlock / lock timeout | 409 | `TRANSACTION_CONFLICT` |
| Kesalahan server | 500 | `INTERNAL_ERROR` |

Respons API harus menggunakan format JSON yang konsisten.

Contoh error:

```json
{
  "success": false,
  "message": "Kuota dosen sudah penuh.",
  "code": "QUOTA_FULL",
  "data": null
}
```

Contoh sukses:

```json
{
  "success": true,
  "message": "Pengajuan berhasil disetujui.",
  "code": null,
  "data": {}
}
```

## 12. Skenario Konflik Persetujuan Bersamaan

Kondisi awal:

- Periode aktif: satu periode.
- Kuota dosen pada periode tersebut: 5.
- Mahasiswa yang sudah disetujui: 4.
- Sisa kuota: 1.
- Permintaan persetujuan secara bersamaan: 3.

Perilaku yang diharapkan:

- Transaksi pertama mengunci baris dosen dan memvalidasi kuota.
- Satu permintaan berhasil mengubah status menjadi APPROVED.
- Permintaan lainnya menunggu lock dosen dilepaskan.
- Setelah transaksi pertama melakukan COMMIT, transaksi berikutnya menghitung ulang jumlah APPROVED dengan `READ COMMITTED`.
- Permintaan lainnya ditolak dengan `FCFS_ORDER_VIOLATION` atau `SUBMISSION_ALREADY_PROCESSED` karena pengajuan yang lebih awal sudah diproses dan kuota sudah penuh.
- Jumlah akhir mahasiswa yang disetujui adalah 5.
- Kuota tidak boleh pernah melebihi 5.
- Riwayat status persetujuan hanya bertambah satu, sedangkan penolakan otomatis dicatat satu kali untuk setiap pengajuan yang ditolak.

### Varian Konflik yang Wajib Diuji

| Varian | Perilaku yang diharapkan |
|---|---|
| Dua approval untuk pengajuan yang sama | Satu berhasil; satu ditolak `SUBMISSION_ALREADY_PROCESSED`; riwayat bertambah satu |
| Dua pembuatan pengajuan untuk mahasiswa yang sama | Satu berhasil; satu ditolak `ACTIVE_SUBMISSION_EXISTS` |
| Approval bersamaan dengan perubahan kuota | Keduanya bergantian pada lock dosen; jumlah APPROVED tidak melebihi kuota |
| Approval untuk dosen nonaktif | Ditolak `LECTURER_INACTIVE` |
| Approval pada periode yang tidak aktif | Ditolak `PERIOD_NOT_ACTIVE` |
| Approval di periode berbeda | Kuota periode lain tidak terpengaruh |
| Pengajuan setelah REJECTED | Berhasil membuat pengajuan baru; baris lama tetap REJECTED |
| Pengajuan setelah APPROVED | Ditolak `ACTIVE_SUBMISSION_EXISTS` |

## 13. Batasan & Keputusan

- Penggunaan kuota dihitung dari pengajuan berstatus APPROVED pada periode yang sama.
- Pengajuan berstatus PENDING tidak menggunakan kuota.
- Satu mahasiswa hanya boleh memiliki satu pengajuan aktif per periode.
- Pengajuan REJECTED boleh diajukan ulang; APPROVED tidak dapat dibatalkan.
- Kuota ditetapkan per periode dan hanya berlaku untuk periode tersebut.
- Satu periode aktif disiapkan melalui database; aplikasi tidak menyediakan pengelolaan periode.
- Dosen nonaktif tidak dapat menerima persetujuan baru.
- Persetujuan dan perubahan kuota menggunakan `READ COMMITTED` dan lock baris dosen yang konsisten.
- Sistem berfokus pada pengajuan judul tugas akhir dan alokasi dosen pembimbing.
- Pengelolaan bab tugas akhir, penjadwalan seminar, penjadwalan sidang, dan penilaian berada di luar ruang lingkup sistem saat ini.
- Penambahan fitur tidak boleh mengurangi integritas kuota atau keamanan transaksi.
