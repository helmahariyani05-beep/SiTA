# TASKS.md

# Rencana Pengerjaan SiTA (Sistem Tugas Akhir)

## Tujuan

Mengembangkan SiTA (Sistem Tugas Akhir) secara bertahap sesuai kebutuhan sistem, arsitektur, dan aturan pengembangan yang telah ditentukan.

Pengerjaan harus dilakukan per tahap. Jangan melanjutkan ke tahap berikutnya sebelum tahap saat ini selesai, diuji, dan hasilnya telah diperiksa.

---

## Tahap 1 — Perencanaan dan Persiapan

- [x] Memahami `requirements.md`.
- [x] Memahami `architecture.md`.
- [x] Memahami `rules.md`.
- [x] Memahami rencana pengerjaan pada `tasks.md`.
- [x] Memastikan struktur proyek sesuai arsitektur 3-tier.
- [x] Menyiapkan lingkungan pengembangan menggunakan XAMPP.
- [x] Menyiapkan database MySQL.
- [x] Memastikan versi database mendukung generated column dan `CHECK`.
- [x] Menyiapkan satu periode tugas akhir aktif melalui database.
- [x] Menyiapkan data awal dosen dan kuota dosen per periode.

**Hasil yang diharapkan:** Lingkungan pengembangan siap digunakan, struktur proyek telah disiapkan, dan satu periode aktif tersedia.

---

## Tahap 2 — Database dan Struktur Data

- [x] Membuat database SiTA.
- [x] Membuat tabel Users.
- [x] Membuat tabel Students.
- [x] Membuat tabel Lecturers.
- [x] Membuat tabel Periods.
- [x] Membuat tabel Lecturer_Quotas.
- [x] Membuat tabel Submissions.
- [x] Membuat tabel Submission_History.
- [x] Menentukan primary key dan foreign key.
- [x] Menggunakan `ON DELETE RESTRICT` untuk data yang memiliki riwayat.
- [x] Menambahkan UNIQUE constraint pada `users.username`, `students.nim`, `lecturers.nidn`, dan `periods.code`.
- [x] Menambahkan UNIQUE constraint pada pasangan `(lecturer_id, period_id)` di `Lecturer_Quotas`.
- [x] Menambahkan kolom `active_student_key` pada `Submissions`.
- [x] Menambahkan UNIQUE constraint `(period_id, active_student_key)` pada `Submissions`.
- [x] Menambahkan constraint agar hanya ada satu periode aktif.
- [x] Menambahkan CHECK `quota >= 0`.
- [x] Menambahkan CHECK status pengajuan hanya `PENDING`, `APPROVED`, dan `REJECTED`.
- [x] Menambahkan index `submissions(lecturer_id, period_id, status)`.
- [x] Menambahkan index `submissions(student_id, period_id, status)`.
- [x] Menambahkan index `submission_history(submission_id)`.
- [x] Memastikan seluruh tabel menggunakan InnoDB.
- [x] Menyiapkan seed satu periode aktif dan kuota dosen per periode.
- [x] Menguji relasi, constraint, dan integritas database.

**Hasil yang diharapkan:** Database terbentuk dengan relasi, constraint, index, dan periode aktif yang sesuai dengan rancangan.

---

## Tahap 3 — Backend dan REST API

- [x] Menyiapkan koneksi database.
- [x] Membuat struktur REST API.
- [x] Membuat mekanisme autentikasi.
- [x] Membuat mekanisme logout.
- [x] Membuat endpoint untuk mendapatkan informasi pengguna yang sedang login.
- [x] Membuat middleware autentikasi.
- [x] Membuat middleware pembatasan role.
- [x] Membuat fungsi resolusi periode aktif.
- [x] Membuat API pengelolaan data mahasiswa.
- [x] Membuat API pengelolaan data dosen, termasuk status aktif dosen.
- [x] Membuat API pengelolaan kuota dosen per periode.
- [x] Membuat API pengajuan judul tugas akhir.
- [x] Menerapkan aturan satu pengajuan aktif per mahasiswa per periode.
- [x] Menerapkan pengajuan ulang setelah `REJECTED`.
- [x] Membuat API persetujuan pengajuan dengan `READ COMMITTED`, lock dosen, dan lock pengajuan.
- [x] Membuat API penolakan pengajuan dengan lock pengajuan dan alasan penolakan.
- [x] Membuat API deaktivasi dosen.
- [x] Membuat API dashboard Kaprodi pada periode aktif.
- [x] Menerapkan kode error yang konsisten pada respons API.
- [x] Memastikan tidak ada endpoint pengelolaan periode.
- [x] Memastikan tidak ada endpoint pembatalan pengajuan atau pembatalan `APPROVED`.
- [x] Memastikan seluruh endpoint melakukan validasi backend.
- [x] Memastikan respons API menggunakan JSON yang konsisten.

**Hasil yang diharapkan:** REST API dapat menjalankan fungsi utama sistem dan menerapkan autentikasi, hak akses, validasi bisnis, serta mekanisme transaksi yang konsisten.

---

## Tahap 4 — Frontend Mahasiswa

- [x] Membuat halaman login.
- [x] Membuat dashboard mahasiswa.
- [x] Membuat halaman daftar dosen aktif.
- [x] Menampilkan periode aktif, kuota dosen, dan sisa kuota.
- [x] Membuat halaman pengajuan judul tugas akhir.
- [x] Membuat form pemilihan dosen pembimbing.
- [x] Memblokir form pengajuan jika mahasiswa sudah memiliki pengajuan aktif.
- [x] Menyediakan alur pengajuan ulang setelah pengajuan `REJECTED`.
- [x] Membuat halaman status pengajuan.
- [x] Menampilkan alasan penolakan.
- [x] Menghubungkan frontend mahasiswa dengan REST API.
- [x] Menampilkan pesan keberhasilan dan kegagalan request.
- [x] Menangani kode error 409 dengan pesan yang sesuai.
- [x] Memastikan tidak ada tombol atau aksi pembatalan pengajuan.
- [x] Menguji fitur mahasiswa.

**Hasil yang diharapkan:** Mahasiswa dapat login, melihat dosen dan kuota periode aktif, mengajukan judul, mengajukan ulang setelah ditolak, dan melihat status pengajuan tanpa fitur pembatalan.

---

## Tahap 5 — Frontend Kaprodi

- [x] Membuat dashboard Kaprodi.
- [x] Menampilkan statistik pengajuan pada periode aktif.
- [x] Membuat halaman pengelolaan mahasiswa.
- [x] Membuat halaman pengelolaan dosen.
- [x] Menampilkan status aktif dosen.
- [x] Membuat fitur penentuan kuota dosen per periode.
- [x] Membuat fitur deaktivasi dosen.
- [x] Membuat halaman daftar pengajuan pada periode aktif.
- [x] Membuat fitur persetujuan pengajuan.
- [x] Membuat fitur penolakan pengajuan beserta alasan.
- [x] Menampilkan penggunaan dan sisa kuota dosen per periode.
- [x] Memastikan tidak ada aksi pembatalan pengajuan atau pembatalan `APPROVED`.
- [x] Menghubungkan frontend Kaprodi dengan REST API.
- [x] Menguji fitur Kaprodi.

**Hasil yang diharapkan:** Kaprodi dapat mengelola data, kuota per periode, status aktif dosen, dan proses persetujuan pengajuan pada periode aktif.

---

## Tahap 6 — Integrasi Sistem

- [x] Mengintegrasikan frontend mahasiswa dengan backend.
- [x] Mengintegrasikan frontend Kaprodi dengan backend.
- [x] Memastikan autentikasi berjalan.
- [x] Memastikan pembatasan role berjalan.
- [x] Memastikan seluruh fitur menggunakan database yang sama.
- [x] Memastikan seluruh halaman menggunakan periode aktif yang sama.
- [x] Menguji alur pengajuan hingga persetujuan.
- [x] Menguji alur penolakan hingga pengajuan ulang.
- [x] Memastikan status pengajuan diperbarui dengan benar.
- [x] Memastikan penggunaan kuota diperbarui dengan benar.
- [x] Memastikan satu mahasiswa tidak dapat memiliki lebih dari satu pengajuan aktif per periode.
- [x] Memastikan dosen nonaktif tidak dapat menerima persetujuan baru.
- [x] Memeriksa konsistensi data antar halaman.

**Hasil yang diharapkan:** Seluruh komponen sistem terintegrasi, memakai periode aktif yang sama, dan alur utama berjalan dengan baik.

---

## Tahap 7 — Pengujian Integritas dan Edge Case

### Pengujian Kuota

- [x] Menguji persetujuan ketika kuota masih tersedia.
- [x] Menguji persetujuan ketika kuota sudah penuh.
- [x] Menguji pengajuan berstatus PENDING agar tidak menggunakan kuota.
- [x] Menguji penolakan pengajuan.
- [x] Menguji persetujuan terhadap pengajuan yang sudah diproses.
- [x] Menguji perubahan kuota dosen per periode.
- [x] Menguji pengurangan kuota di bawah jumlah mahasiswa yang telah disetujui.
- [x] Menguji kuota dosen yang belum memiliki baris kuota pada periode aktif.
- [x] Menguji persetujuan pada periode yang tidak aktif.
- [x] Menguji isolasi kuota antar-periode.
- [x] Menguji kondisi tidak ada periode aktif.

### Pengujian Pengajuan Aktif dan Pengajuan Ulang

- [x] Menguji mahasiswa tidak dapat membuat pengajuan kedua saat masih memiliki `PENDING`.
- [x] Menguji mahasiswa tidak dapat membuat pengajuan baru saat sudah memiliki `APPROVED`.
- [x] Menguji mahasiswa dapat mengajukan ulang setelah `REJECTED`.
- [x] Menguji baris pengajuan lama tetap berstatus `REJECTED` setelah pengajuan ulang.
- [x] Menguji dua permintaan pembuatan pengajuan untuk mahasiswa yang sama secara bersamaan.

### Pengujian Race Condition

Kondisi pengujian:

- Kuota dosen: 5 mahasiswa pada periode aktif.
- Jumlah mahasiswa berstatus APPROVED: 4.
- Permintaan persetujuan masuk secara bersamaan: 3.

- [x] Mengirim tiga permintaan persetujuan secara bersamaan.
- [x] Memastikan hanya satu permintaan yang berhasil.
- [x] Memastikan dua permintaan lainnya ditolak karena kuota penuh.
- [x] Memastikan jumlah mahasiswa yang disetujui tidak melebihi 5.
- [x] Memastikan riwayat status hanya bertambah satu.
- [x] Memastikan proses transaksi berjalan secara konsisten.
- [x] Memastikan rollback berjalan ketika transaksi mengalami kegagalan.
- [x] Memeriksa hasil akhir database.
- [x] Menguji dua persetujuan untuk pengajuan yang sama.
- [x] Menguji persetujuan bersamaan dengan perubahan kuota.
- [x] Menguji persetujuan untuk dosen nonaktif.
- [x] Menguji persetujuan pada periode yang tidak aktif.
- [x] Menguji dua dosen berbeda untuk memastikan kuota masing-masing tidak saling memengaruhi.
- [x] Menggunakan sesi pengguna yang berbeda atau menutup session sebelum bagian kritis.
- [x] Menggunakan alat yang benar-benar mengirim request paralel, bukan Postman Collection Runner yang sekuensial.
- [x] Memastikan hasil tidak hanya dinilai dari kode respons, tetapi juga dari keadaan akhir database.

**Hasil yang diharapkan:** Sistem mampu menjaga batas kuota, satu pengajuan aktif per mahasiswa per periode, dan konsistensi data meskipun terdapat permintaan bersamaan.

---

## Tahap 8 — Keamanan dan Evaluasi

- [x] Menguji akses tanpa login.
- [x] Menguji akses mahasiswa terhadap endpoint Kaprodi.
- [x] Menguji akses Kaprodi terhadap endpoint yang dilindungi.
- [x] Menguji mahasiswa agar tidak dapat mengakses atau mengubah data mahasiswa lain.
- [x] Menguji validasi input.
- [x] Menguji keamanan query database.
- [x] Memastikan password tidak disimpan dalam bentuk plaintext.
- [x] Memastikan pesan error tidak membocorkan informasi sensitif.
- [x] Memastikan dosen nonaktif tidak dapat menerima persetujuan baru.
- [x] Memastikan tidak ada endpoint pengelolaan periode.
- [x] Memastikan tidak ada endpoint pembatalan pengajuan atau pembatalan `APPROVED`.
- [x] Memeriksa kode yang tidak digunakan.
- [x] Memeriksa konsistensi struktur proyek.
- [x] Memastikan tidak terdapat fitur di luar ruang lingkup yang tidak diperlukan.

**Hasil yang diharapkan:** Sistem memiliki keamanan dasar yang sesuai dan seluruh fitur telah dievaluasi.

---

## Tahap 9 — Finalisasi dan Demonstrasi

- [x] Memastikan seluruh fitur utama berjalan.
- [x] Memastikan seluruh edge case telah diuji.
- [x] Memastikan race condition berhasil diuji dan didokumentasikan.
- [x] Memastikan pengujian pengajuan ulang setelah `REJECTED` terdokumentasi.
- [x] Memastikan pengujian dosen nonaktif terdokumentasi.
- [x] Memastikan pengujian isolasi periode terdokumentasi.
- [x] Menyiapkan data pengujian.
- [ ] Menyiapkan skenario demonstrasi.
- [ ] Menyiapkan bukti pengujian berupa screenshot atau rekaman.
- [x] Mendokumentasikan hasil pengujian.
- [x] Memastikan seluruh file dokumentasi diperbarui.
- [ ] Menyiapkan repository final.

**Hasil yang diharapkan:** SiTA siap dipresentasikan dan mampu menunjukkan implementasi fitur utama, integritas kuota per periode, satu pengajuan aktif per mahasiswa, dan pencegahan race condition.

---

## Aturan Pengerjaan

1. Kerjakan satu tahap dalam satu waktu.
2. Jangan melewati tahapan yang belum selesai.
3. Periksa hasil setiap tahap sebelum melanjutkan.
4. Jangan membuat fitur tambahan di luar kebutuhan tanpa persetujuan.
5. Jangan mengubah struktur arsitektur secara sembarangan.
6. Prioritaskan keamanan, integritas database, dan konsistensi kuota.
7. Setiap fitur harus diuji sebelum dinyatakan selesai.
8. Jika ditemukan masalah, perbaiki terlebih dahulu sebelum melanjutkan.
9. AI coding assistant harus menjelaskan perubahan yang dilakukan dan file yang terdampak.
10. Bagian kritis seperti transaksi, validasi kuota, dan race condition harus dipahami serta diperiksa secara manual.
11. Jangan menambahkan kembali pembatalan pengajuan, pembatalan `APPROVED`, atau pengelolaan periode melalui UI/API tanpa persetujuan.
12. Jangan mengubah mekanisme satu pengajuan aktif per mahasiswa per periode tanpa persetujuan.
13. Gunakan alat paralel dan sesi terpisah untuk menguji race condition.