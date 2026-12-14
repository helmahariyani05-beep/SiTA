# Dokumentasi Pengujian SiTA (Sistem Tugas Akhir)

Dokumen ini merangkum seluruh pengujian yang telah dijalankan dan diverifikasi terhadap proyek **SiTA**, meliputi verifikasi skema database, REST API, keamanan akses langsung Apache, *race condition* kuota (`5/4/3`), serta pengujian *end-to-end* (E2E) Frontend Mahasiswa dan Kaprodi.

> Seluruh pengujian di bawah ini menggunakan data awal dari [database/schema.sql](../database/schema.sql) dan [database/seed.sql](../database/seed.sql). Setelah setiap rangkaian uji yang mengubah data selesai dijalankan, database dipulihkan kembali ke kondisi seed awal.

---

## 1. Lingkungan Pengujian

- **Web Server**: XAMPP Apache (`httpd.exe`, akses via `http://127.0.0.1/SiTA/...`)
- **PHP**: `8.5.5`
- **Database**: MariaDB `10.4.32-MariaDB` (InnoDB, mendukung *generated column* `STORED` dan `CHECK` constraint)
- **Browser Otomatis**: Google Chrome *headless* (`--headless=new`) melalui Chrome DevTools Protocol (CDP) dengan runtime Node.js `v24.16.0`
- **Klien Uji API Paralel**: PHP `curl_multi_init()` terhadap Apache multi-threaded dengan sesi cookie terpisah

---

## 2. Ringkasan Hasil Pengujian Terverifikasi

| Kategori Pengujian | Target Pengujian | Hasil Teramati | Status |
|---|---|---|---|
| **Database & Integritas** | `schema.sql`, `seed.sql`, `verify.sql` | 7 tabel `InnoDB`, 1 periode aktif `2026-2027-GANJIL`, 0 duplikasi pengajuan aktif, index & constraint lengkap | Lulus |
| **API, Kontrak Akun & Concurrency** | Autentikasi, Mahasiswa, Kaprodi, `POST /api/kaprodi/students`, skenario kuota `5/4/3` paralel | `34 assertions, 0 failures` (termasuk rollback `users` saat NIM duplikat & 1 dari 3 *approve* paralel berhasil) | Lulus |
| **Keamanan Akses Apache** | `.htaccess` pada root, `database/`, dan `api/` | `72 assertions, 0 failures` (directory listing & file sensitif `403`, `/api/` `404` JSON, frontend `200`, endpoint API normal) | Lulus |
| **E2E Frontend Mahasiswa (`PENDING` & `REJECTED`)** | Login UI, dashboard, daftar dosen, form pengajuan, riwayat status, blokir bypass API | `40 assertions, 0 failures` | Lulus |
| **E2E Periode Aktif & Mahasiswa 0 Riwayat** | Payload `{ period, lecturers }` pada `/lecturers` & `/kaprodi/lecturers` + UI mahasiswa baru | `14 assertions, 0 failures` (0 request duplikat ke `/api/kaprodi/dashboard` dari `kaprodi/lecturers.html`) | Lulus |
| **E2E Frontend Kaprodi & Regresi Mahasiswa** | Dashboard, CRUD mahasiswa, dosen & kuota, daftar `PENDING`, detail, approve/reject, riwayat | `32 assertions, 0 failures` | Lulus |
| **Edge Case Lanjutan Tahap 7** | 8 skenario edge case kuota, periode tidak aktif/kosong, isolasi periode/dosen, & konkurensi | `8 scenarios, 0 failures` | Lulus |

---

## 3. Rincian Pengujian per Kategori

### A. Pengujian Database (`schema.sql`, `seed.sql`, `verify.sql`)

Skrip [database/verify.sql](../database/verify.sql) dijalankan secara *read-only* setelah import `schema.sql` dan `seed.sql`.

Hasil yang diverifikasi:
1. **Periode aktif tepat satu**: `id = 1`, `code = 2026-2027-GANJIL`, `active_period_count = 1`.
2. **Pemakaian kuota periode aktif**:
   - `Budi Santoso` (aktif): kuota `5`, `approved_count = 4`, `pending_count = 3`, `remaining_quota = 1`.
   - `Sari Dewi` (aktif): kuota `3`, `approved_count = 1`, `pending_count = 0`, `remaining_quota = 2`.
   - `Agus Pratama` (nonaktif): kuota `2`, `approved_count = 0`, `pending_count = 1`, `remaining_quota = 2`.
3. **Duplikasi pengajuan aktif**: query pengelompokan `(student_id, period_id)` dengan status `PENDING`/`APPROVED` menghasilkan hasil kosong.
4. **Data skenario uji**: pengajuan `id = 9` berstatus `REJECTED` (alasan penolakan terisi), `id = 10` berstatus `PENDING` pada dosen nonaktif `Agus Pratama`, dan `id = 11` berstatus `APPROVED` pada periode historis `2025-2026-GENAP`.
5. **Storage engine & index**: seluruh 7 tabel (`lecturers`, `lecturer_quotas`, `periods`, `students`, `submissions`, `submission_history`, `users`) menggunakan `InnoDB`, dan seluruh index utama (`uq_submissions_active_student`, `idx_submissions_lecturer_period_status`, `idx_submissions_student_period_status`, `uq_lecturer_quotas_lecturer_period`, `uq_periods_active_period_key`, `idx_submission_history_submission`) terverifikasi ada.

---

### B. Pengujian Backend API, Kontrak Akun Mahasiswa & Concurrency Kuota (`34 assertions, 0 failures`)

Pengujian dijalankan terhadap Apache + MariaDB pada `http://127.0.0.1/SiTA/api` dengan cakupan:

1. **Autentikasi & RBAC**:
   - `GET /api/auth/me` tanpa sesi mengembalikan `401 UNAUTHENTICATED`.
   - Login dengan password salah mengembalikan `401 INVALID_CREDENTIALS`.
   - `GET /api/auth/me` mengembalikan profil `KAPRODI` dan `MAHASISWA`.
   - Akses lintas peran (`MAHASISWA` ke `/api/kaprodi/dashboard`, `KAPRODI` ke `/api/lecturers`) ditolak dengan `403 FORBIDDEN`.
   - `POST /api/auth/logout` mengakhiri sesi sehingga `GET /api/auth/me` berikutnya mengembalikan `401`.
2. **Kontrak Pembuatan Akun Mahasiswa (`Users` + `Students` transaksional)**:
   - `POST /api/kaprodi/students` menolak field terlarang (`role`, `user_id`, `is_active`, `password_hash`) dengan `400 VALIDATION_ERROR`.
   - Duplikasi `nim` mengembalikan `409 NIM_TAKEN` dan jumlah baris tabel `users` tetap sama sebelum dan sesudah request (insert `users` berhasil di-*rollback*).
   - Pembuatan akun mahasiswa valid mengembalikan `201` dengan `is_active: true`, serta akun baru dapat langsung login.
   - Duplikasi `username` yang mengandung kata `students` tetap dipetakan menjadi `409 USERNAME_TAKEN` (bukan `NIM_TAKEN`).
   - `PUT /api/kaprodi/students/{id}` menolak field terlarang (`username`, `password`, `role`, `user_id`, `is_active`, `password_hash`) dengan `400 VALIDATION_ERROR`, dan memperbarui data akademik (`nim`, `name`, `study_program`) dengan `200`.
3. **API Mahasiswa & Pengajuan**:
   - `GET /api/lecturers` mengembalikan objek `period` aktif dan hanya 2 dosen aktif.
   - `POST /api/submissions` menolak `student_id` dari client (`400 VALIDATION_ERROR`), menolak dosen nonaktif (`409 LECTURER_INACTIVE`), menolak pengajuan baru jika sudah ada `PENDING` atau `APPROVED` (`409 ACTIVE_SUBMISSION_EXISTS`), dan mengizinkan pengajuan ulang setelah `REJECTED` (`201 PENDING`).
   - Dua permintaan `POST /api/submissions` paralel dari mahasiswa yang sama menghasilkan `[201, 409]`.
4. **API Kaprodi & Skenario Concurrency `5/4/3`**:
   - `POST /api/kaprodi/lecturers` menolak field `quota` (`400 VALIDATION_ERROR`).
   - `PUT /api/kaprodi/lecturers/1/quota` dengan nilai `3` (< 4 `APPROVED`) ditolak `409 QUOTA_BELOW_APPROVED`.
   - `PUT /api/kaprodi/submissions/{id}/approve` menolak body JSON yang tidak kosong (`400 VALIDATION_ERROR`), dan menolak approval untuk dosen nonaktif (`409 LECTURER_INACTIVE`).
   - `PUT /api/kaprodi/submissions/10/reject` berhasil (`200 REJECTED`), dan penolakan ulang ditolak `409 SUBMISSION_ALREADY_PROCESSED`.
   - **Race condition kuota `5/4/3`**: 3 request `PUT /api/kaprodi/submissions/{5,6,7}/approve` dikirim paralel menggunakan 3 sesi Kaprodi terpisah ke dosen `Budi Santoso` (kuota `5`, terisi `4`). Hasil: tepat **1** request berhasil (`200`), **2** request ditolak (`409 QUOTA_FULL`), jumlah akhir `APPROVED` di database tepat `5`, dan baris `submission_history` bertambah tepat `1`.

---

### C. Pengujian Keamanan Akses Langsung Apache (`72 assertions, 0 failures`)

Pengujian dijalankan terhadap konfigurasi [.htaccess](../.htaccess), [database/.htaccess](../database/.htaccess), dan [api/.htaccess](../api/.htaccess):

- **Directory listing dinonaktifkan (`403 Forbidden`)**: `/SiTA/`, `/SiTA/api/config/`, `/SiTA/api/controllers/`, `/SiTA/api/middleware/`, `/SiTA/api/repositories/`, `/SiTA/api/routes/`, `/SiTA/api/services/`, `/SiTA/api/utils/`, `/SiTA/database/`, `/SiTA/client/assets/`, `/SiTA/client/assets/css/`, `/SiTA/client/assets/js/`. Akses `/SiTA/api/` mengembalikan `404` JSON `NOT_FOUND` tanpa directory listing.
- **File sensitif diblokir (`403 Forbidden`)**: `/.htaccess`, `/api/.htaccess`, `/database/.htaccess`, seluruh file `.md` (termasuk `/REQUIREMENTS.MD`), `/database/*.sql` (termasuk `/DATABASE/schema.sql`), `/api/bootstrap.php` (termasuk `/api/Bootstrap.php`), `/api/config/database.php` (termasuk `/api/CONFIG/database.php`), `/api/config/session.php`, serta file internal di `controllers/`, `middleware/`, `repositories/`, `routes/`, `services/`, dan `utils/`.
- **Frontend & API tetap berfungsi (`200 OK` / `401`)**: seluruh 25 file/halaman di `/SiTA/client/` mengembalikan `200`, serta endpoint autentikasi, Mahasiswa, dan Kaprodi berjalan normal.

---

### D. Pengujian E2E Frontend Mahasiswa (`40 assertions` & `14 assertions`, `0 failures`)

Dijalankan melalui Google Chrome *headless* pada browser nyata:

1. **Akun Berstatus `PENDING` (`mahasiswa05` / `mahasiswa123`)**:
   - Login mengarah ke `client/mahasiswa/index.html`, identitas `Eka Putri (20260005)` dan status `PENDING` tampil tanpa tombol pembatalan.
   - Di `lecturers.html`, pengajuan baru dinonaktifkan dan dosen nonaktif tidak tampil.
   - Di `submit.html`, form `#submitCard` disembunyikan (`d-none`) dan menampilkan pesan **Form Pengajuan Dinonaktifkan**.
   - Simulasi *bypass* UI dengan `fetch('/SiTA/api/submissions', ...)` langsung dari sesi browser `mahasiswa05` tetap ditolak backend `409 ACTIVE_SUBMISSION_EXISTS`.
2. **Akun Berstatus `REJECTED` (`mahasiswa09` / `mahasiswa123`)**:
   - Dashboard dan `submissions.html` menampilkan alasan penolakan dan tombol **Ajukan Ulang Judul**.
   - Form `submit.html` aktif dengan notice **Pengajuan Ulang Setelah Penolakan**, pengajuan ulang berhasil dikirim ke `Sari Dewi`, lalu `submissions.html?created=1` menampilkan 2 pengajuan (`PENDING` baru + `REJECTED` lama).
   - Membuka `submit.html` kembali setelah pengajuan ulang menampilkan form dalam keadaan terblokir.
3. **Akun Mahasiswa Baru Tanpa Riwayat (`mahasiswa11`, `0` submission)**:
   - Dashboard, `lecturers.html`, dan `submit.html` tetap menampilkan badge lengkap `Periode Aktif: Semester Ganjil 2026/2027 (2026-2027-GANJIL)` dari payload `GET /api/lecturers`.
   - Tidak ada uncaught runtime error JS, `console.error`, maupun HTTP `5xx`.

---

### E. Pengujian E2E Frontend Kaprodi & Regresi (`32 assertions, 0 failures`)

Dijalankan melalui Google Chrome *headless* dengan akun `kaprodi` / `kaprodi123`:

- **Dashboard Kaprodi**: periode `2026-2027-GANJIL`, statistik (`PENDING=4`, `APPROVED=5`, kuota `5 / 10`, dosen `2 / 3 Aktif`, mahasiswa `10`), antrean `PENDING`, dan progres kuota dosen tampil akurat.
- **Manajemen Mahasiswa**: menampilkan 10 mahasiswa awal, pembuatan akun baru (`mahasiswa11`), penanganan error `409 NIM_TAKEN` di modal, dan edit data akademik.
- **Manajemen Dosen & Kuota**: menampilkan 3 dosen awal, penambahan dosen baru tanpa field `quota`, pengaturan kuota menjadi `3`, penolakan pengurangan kuota di bawah jumlah `APPROVED` (`409`), deaktivasi dosen, serta verifikasi bahwa `kaprodi/lecturers.html` tidak memanggil `/api/kaprodi/dashboard` secara duplikat.
- **Daftar Pengajuan, Detail, Approve/Reject & Riwayat**:
  - Default tab `PENDING` menampilkan 4 pengajuan; tombol **Setujui** pada dosen nonaktif (`#10`) dinonaktifkan.
  - Modal **Detail & Riwayat** menampilkan detail usulan dan timeline riwayat.
  - Approve `#5` berhasil (kuota Budi Santoso menjadi `5/5`), percobaan approve `#6` menampilkan error `409` **Kuota dosen sudah penuh**, dan reject `#10` beserta alasan penolakan berhasil.
  - Tab `APPROVED` menampilkan `#5` beserta riwayat `PENDING → APPROVED` tanpa tombol pembatalan; tab `REJECTED` menampilkan `#10` beserta alasan penolakannya.
  - Regresi login ulang sebagai `mahasiswa05` berhasil normal tanpa error console maupun HTTP `5xx`.

---

### F. Pengujian Edge Case Lanjutan Tahap 7 (`8 scenarios, 0 failures`)

Pengujian otomatis dijalankan terhadap XAMPP Apache + MariaDB untuk memverifikasi seluruh skenario edge case kuota, periode, dan konkurensi lanjutan:

| No | Skenario Pengujian | Hasil Teramati | Status |
|---|---|---|---|
| 1 | **Approve pengajuan yang sudah diproses** | `PUT /approve` pada pengajuan `APPROVED` (`#1`) dan `REJECTED` (`#9`) sama-sama ditolak `409 SUBMISSION_ALREADY_PROCESSED`; `submission_history` tidak bertambah (`delta = 0`). | **PASS** |
| 2 | **Approve pada periode tidak aktif** | `PUT /approve` pada pengajuan `PENDING` di periode nonaktif (`id = 2`) ditolak `409 PERIOD_NOT_ACTIVE`; status di database tetap `PENDING`, `history_delta = 0`. | **PASS** |
| 3 | **Isolasi kuota antar-periode** | Pada periode 1, Budi Santoso tercatat `4/5` (tidak terpengaruh `#11` `APPROVED` di periode 2). Setelah `#5` disetujui (`5/5`) dan periode aktif dialihkan ke periode 2, Budi Santoso tercatat `1/8` dan pengajuan baru pada periode 2 berhasil disetujui menjadi `2/8` tanpa mengubah periode 1 (`5/5`). | **PASS** |
| 4 | **Kondisi tanpa periode aktif** | Saat seluruh periode `is_active = 0`, endpoint `GET /api/lecturers`, `POST /api/submissions`, `GET /api/kaprodi/dashboard`, `PUT /api/kaprodi/lecturers/{id}/quota`, `PUT /approve`, dan `PUT /reject` seluruhnya mengembalikan `409 NO_ACTIVE_PERIOD`. | **PASS** |
| 5 | **Dua approve paralel untuk pengajuan yang sama** | 2 request paralel ke `#5` dengan 2 sesi Kaprodi terpisah menghasilkan tepat `1` HTTP `200` dan `1` HTTP `409 SUBMISSION_ALREADY_PROCESSED`; `history_delta = 1`, Budi Santoso `APPROVED = 5`. | **PASS** |
| 6 | **Approve bersamaan dengan perubahan kuota** | Diuji 3 putaran paralel (`PUT /approve` vs `PUT /quota` menjadi `1` pada Sari Dewi dari `1/3`): seluruh 3 putaran menjaga invarian `approved_count <= quota` (`quota` menang `200`, `approve` ditolak `409 QUOTA_FULL`, state akhir `1/1`). | **PASS** |
| 7 | **Race condition pada periode tidak aktif** | 3 request `PUT /approve` paralel terhadap 3 pengajuan `PENDING` pada periode nonaktif (`id = 2`) seluruhnya ditolak `409 PERIOD_NOT_ACTIVE` (`200 = 0`, `p2_approved = 0`, `history_delta = 0`). | **PASS** |
| 8 | **Kuota dosen berbeda tidak saling memengaruhi** | Saat kuota Budi Santoso penuh `5/5`, 3 request paralel (`approve #6` ke Budi + 2 `approve` ke Sari Dewi `1/3`) menghasilkan Budi `#6` ditolak `409 QUOTA_FULL` sementara kedua pengajuan Sari Dewi berhasil `200` (akhir DB: Budi `5/5`, Sari `3/3`). | **PASS** |

---

## 4. Cakupan Tahap 9 yang Belum Selesai

Sesuai [tasks.md](../tasks.md), seluruh skenario pengujian teknis Tahap 7 telah selesai diverifikasi (`[x]`). Item non-pengujian berikut pada **Tahap 9 — Finalisasi dan Demonstrasi** masih berstatus `[ ]`:

- Penyiapan dokumen/panduan **skenario demonstrasi**.
- Penyiapan **bukti pengujian berupa screenshot atau rekaman**.
- Inisialisasi **repository Git final**.
