# RULES.md

## 1. Aturan Umum Pengembangan

- Ikuti struktur 3-tier architecture yang telah ditentukan dalam `architecture.md`.
- Pisahkan frontend, backend, dan database sesuai tanggung jawabnya.
- Jangan menempatkan aturan bisnis penting hanya di frontend.
- Gunakan kode yang sederhana, mudah dibaca, dan mudah dipelihara.
- Hindari kode yang berulang jika dapat dibuat menjadi fungsi atau komponen yang dapat digunakan kembali.
- Jangan membuat fitur di luar ruang lingkup yang telah ditentukan dalam `requirements.md`.
- Jangan menambahkan pengelolaan periode melalui UI/API; periode aktif disiapkan melalui database.
- Jangan menambahkan pembatalan pengajuan atau pembatalan status `APPROVED`.
- Status pengajuan hanya `PENDING`, `APPROVED`, dan `REJECTED`.

## 2. Aturan Penulisan Kode

- Gunakan nama variabel, fungsi, dan file yang jelas serta konsisten.
- Gunakan penamaan yang mudah dipahami dan menggambarkan fungsinya.
- Setiap fungsi sebaiknya memiliki satu tanggung jawab utama.
- Hindari fungsi yang terlalu panjang dan memiliki terlalu banyak tanggung jawab.
- Berikan komentar pada bagian kode yang memiliki logika kompleks atau membutuhkan penjelasan khusus.
- Jangan meninggalkan kode yang tidak digunakan, debugging code, atau placeholder tanpa alasan yang jelas.

## 3. Aturan Frontend

- Gunakan HTML, CSS, JavaScript, dan Bootstrap 5.
- Frontend bertanggung jawab terhadap tampilan, interaksi pengguna, dan pengiriman request ke API.
- Validasi frontend digunakan untuk membantu pengguna mengisi form dengan benar.
- Jangan mengandalkan validasi frontend untuk keamanan atau aturan bisnis.
- Data yang diterima dari API harus ditangani dengan benar.
- Tampilkan pesan yang jelas ketika request berhasil, gagal, atau sedang diproses.
- Tampilkan periode aktif, kuota dosen, dan sisa kuota pada periode tersebut.
- Blokir form pengajuan jika mahasiswa sudah memiliki pengajuan aktif (`PENDING` atau `APPROVED`).
- Izinkan pengajuan ulang setelah pengajuan berstatus `REJECTED`.
- Jangan menyediakan tombol atau aksi pembatalan pengajuan.
- Jangan menyediakan aksi pembatalan untuk pengajuan `APPROVED`.
- Tampilkan alasan penolakan kepada mahasiswa.
- Tangani kode error 409 dengan pesan yang sesuai, terutama `QUOTA_FULL`, `SUBMISSION_ALREADY_PROCESSED`, `ACTIVE_SUBMISSION_EXISTS`, dan `LECTURER_INACTIVE`.
- Jangan menampilkan data sensitif seperti password atau informasi autentikasi.

## 4. Aturan Backend dan API

- Gunakan PHP Native untuk backend REST API.
- Backend bertanggung jawab terhadap seluruh validasi aturan bisnis.
- Setiap endpoint harus memeriksa autentikasi dan hak akses pengguna.
- Gunakan HTTP method sesuai dengan tujuan operasi.
- Gunakan respons JSON dengan format yang konsisten.
- Gunakan HTTP status code yang sesuai dengan kondisi request.
- Jangan mempercayai data yang dikirim oleh frontend tanpa validasi.
- Jangan memberikan akses kepada pengguna untuk menjalankan operasi yang tidak sesuai dengan perannya.
- Tentukan periode aktif di server. Jangan menerima `period_id` dari client untuk pembuatan pengajuan.
- Ambil `student_id` dari sesi pengguna. Jangan menerima `student_id` dari body request.
- Persetujuan, penolakan, perubahan kuota, deaktivasi dosen, dan pembuatan pengajuan harus menggunakan transaksi.
- Gunakan isolasi `READ COMMITTED` untuk transaksi kritis.
- Gunakan urutan lock dosen lalu pengajuan. Jangan mengunci pengajuan lalu dosen.
- Validasi status aktif dosen saat pengajuan dibuat dan saat pengajuan disetujui.
- Gunakan kode error yang konsisten seperti yang ditentukan di `architecture.md`.
- Jangan menyediakan endpoint pengelolaan periode.
- Jangan menyediakan endpoint pembatalan pengajuan atau pembatalan `APPROVED`.
- Jangan mengubah kuota melalui endpoint update data dosen biasa. Kuota hanya diubah melalui endpoint kuota.

## 5. Aturan Database

- Gunakan MySQL dengan storage engine InnoDB.
- Setiap tabel wajib memiliki primary key.
- Gunakan foreign key untuk menjaga hubungan antar tabel.
- Gunakan `ON DELETE RESTRICT` untuk data yang memiliki riwayat.
- Terapkan UNIQUE constraint pada data yang harus unik: `users.username`, `students.nim`, `lecturers.nidn`, `periods.code`.
- Terapkan UNIQUE (`lecturer_id`, `period_id`) pada `lecturer_quotas`.
- Terapkan UNIQUE (`period_id`, `active_student_key`) pada `submissions` untuk menjamin satu pengajuan aktif per mahasiswa per periode.
- Terapkan CHECK (`quota` >= 0) pada `lecturer_quotas`.
- Terapkan CHECK status pengajuan hanya `PENDING`, `APPROVED`, atau `REJECTED`.
- Jamin hanya ada satu periode aktif melalui constraint database.
- Jangan menyimpan kuota pada tabel `lecturers`; kuota disimpan per periode.
- Gunakan index `submissions(lecturer_id, period_id, status)` untuk perhitungan kuota.
- Gunakan index `submissions(student_id, period_id, status)` untuk validasi pengajuan aktif.
- Gunakan prepared statement untuk seluruh query database.
- Hindari menghapus atau mengubah data yang dapat merusak relasi dan integritas database.
- Pastikan perubahan data yang saling berkaitan dilakukan dalam transaksi jika diperlukan.

## 6. Aturan ACID dan Transaksi

- Proses persetujuan pengajuan harus menggunakan transaksi database.
- Proses penolakan pengajuan harus menggunakan transaksi database.
- Proses perubahan kuota harus menggunakan transaksi database.
- Proses deaktivasi dosen harus menggunakan transaksi database.
- Proses pembuatan pengajuan beserta riwayatnya harus menggunakan transaksi database.
- Gunakan isolasi `READ COMMITTED` untuk transaksi kritis.
- Gunakan `BEGIN TRANSACTION` atau `START TRANSACTION` sebelum proses kritis.
- Gunakan `COMMIT` jika seluruh proses berhasil.
- Gunakan `ROLLBACK` jika terjadi kesalahan.
- Jangan melakukan perubahan sebagian ketika transaksi gagal.
- Pastikan pencatatan riwayat status menjadi bagian dari transaksi yang sama dengan perubahan status pengajuan.

### Urutan Lock

- Persetujuan: kunci baris dosen, lalu kunci baris pengajuan.
- Perubahan kuota: kunci baris dosen.
- Deaktivasi dosen: kunci baris dosen.
- Penolakan: kunci baris pengajuan.
- Jangan mengunci baris pengajuan lalu baris dosen.
- Jangan mengunci dua dosen sekaligus dalam satu transaksi.

### Validasi Kuota dan Persetujuan

- Validasi kuota dan perubahan status pengajuan harus dilakukan dalam transaksi yang sama.
- Hitung jumlah pengajuan `APPROVED` untuk dosen dan periode yang sama setelah lock dosen diperoleh.
- Tolak persetujuan jika jumlah `APPROVED` sudah sama dengan atau melebihi kuota.
- Validasi ulang status pengajuan setelah lock pengajuan diperoleh.
- Validasi ulang status aktif dosen setelah lock dosen diperoleh.
- Jika baris kuota dosen dan periode tidak ada, anggap kuota 0 dan tolak persetujuan.
- Jika transaksi gagal, rollback seluruh perubahan, termasuk riwayat.

### Penanganan Deadlock dan Lock Timeout

- Tangani deadlock dan lock wait timeout.
- Petakan deadlock atau lock timeout ke respons konflik atau layanan sementara tidak tersedia.
- Jangan mengembalikan error 500 yang membocorkan detail database.
- Retry deadlock hanya boleh dilakukan secara terbatas dan aman.

## 7. Aturan Pengendalian Kuota

- Kuota dosen ditetapkan per periode tugas akhir.
- Jumlah mahasiswa yang menggunakan kuota dihitung berdasarkan pengajuan berstatus `APPROVED` pada periode yang sama.
- Pengajuan berstatus `PENDING` tidak menggunakan kuota.
- Setiap mahasiswa maksimal memiliki satu pengajuan aktif (`PENDING` atau `APPROVED`) per periode.
- Pengajuan `REJECTED` boleh diajukan ulang pada periode yang sama dengan pengajuan baru.
- Pengajuan `APPROVED` bersifat terminal dan tidak dapat dibatalkan.
- Tidak ada pengembalian kuota karena pembatalan `APPROVED`.
- Dosen nonaktif tidak dapat menerima persetujuan baru.
- Pengajuan `PENDING` milik dosen nonaktif harus ditolak oleh Kaprodi.
- Prioritaskan pengajuan berdasarkan `submitted_at` paling awal, lalu `id` jika waktunya sama (FCFS).
- Jangan menyetujui pengajuan yang lebih baru selama masih ada pengajuan `PENDING` yang lebih awal pada dosen dan periode yang sama.
- Jika kuota sudah penuh saat pengajuan dibuat, tolak otomatis pengajuan tersebut dan catat pada riwayat.
- Jika kuota menjadi penuh setelah persetujuan, tolak otomatis seluruh `PENDING` lain pada dosen dan periode yang sama dan catat riwayatnya.
- Penolakan manual pengajuan terdahulu tidak menghentikan antrean FCFS; pengajuan berikutnya menjadi kandidat berikutnya.
- Validasi kuota harus dilakukan di backend.
- Jangan hanya memeriksa kuota dari data yang ditampilkan di frontend.
- Gunakan row-level locking pada data dosen ketika melakukan proses persetujuan.
- Gunakan `SELECT ... FOR UPDATE` untuk mengunci data dosen sebelum memeriksa kuota.
- Gunakan lock baris dosen yang sama untuk persetujuan, perubahan kuota, dan deaktivasi dosen.
- Seluruh proses persetujuan untuk dosen yang sama harus melalui mekanisme penguncian yang konsisten.
- Jangan mengizinkan dua transaksi menggunakan slot kuota yang sama.
- Jika kuota sudah penuh, proses persetujuan harus ditolak dengan aman.
- Kuota tidak boleh dikurangi hingga lebih rendah dari jumlah pengajuan `APPROVED` pada periode tersebut.
- Perubahan kuota harus menggunakan transaksi dan lock baris dosen.
- Jika tidak ada periode aktif, operasi tulis harus ditolak dengan pesan yang jelas.
- Pergantian periode dilakukan di luar aplikasi setelah seluruh pengajuan `PENDING` pada periode lama diselesaikan.
- Kuota dosen untuk periode baru harus disiapkan melalui database.

## 8. Aturan Keamanan

- Password harus disimpan menggunakan password hashing yang aman.
- Jangan pernah menyimpan password dalam bentuk plaintext.
- Gunakan session untuk mengelola autentikasi pengguna.
- Terapkan role-based access control (RBAC).
- Mahasiswa hanya boleh mengakses data dan fitur sesuai hak aksesnya.
- Kaprodi hanya dapat mengakses fitur pengelolaan yang sesuai dengan perannya.
- Gunakan prepared statement untuk mencegah SQL Injection.
- Validasi seluruh input pengguna di backend.
- Jangan menampilkan detail error database atau informasi sensitif kepada pengguna.
- Jangan menyimpan secret, password database, atau konfigurasi sensitif di repository publik.
- Mahasiswa tidak boleh mengirim atau mengubah `student_id` milik pengguna lain.
- Dosen nonaktif tidak boleh menerima persetujuan baru.

## 9. Aturan Penanganan Error

- Setiap error harus ditangani dengan baik.
- Jangan membiarkan error menyebabkan perubahan data yang tidak konsisten.
- Gunakan HTTP status code yang sesuai.
- Gunakan kode error yang konsisten dengan `architecture.md`.
- Berikan pesan error yang mudah dipahami pengguna.
- Catat error teknis seperlunya untuk debugging.
- Jangan menampilkan stack trace atau detail internal server kepada pengguna.
- Jika transaksi gagal, lakukan rollback.

## 10. Aturan Pengujian

- Setiap fitur harus diuji sebelum dianggap selesai.
- Uji validasi input yang valid dan tidak valid.
- Uji hak akses setiap role.
- Uji proses pengajuan dan persetujuan.
- Uji proses penolakan dan pengajuan ulang setelah `REJECTED`.
- Uji perubahan kuota dosen per periode.
- Uji kondisi kuota penuh.
- Uji pengajuan yang sudah diproses agar tidak dapat disetujui kembali.
- Uji transaksi yang gagal untuk memastikan rollback berjalan dengan benar.
- Uji race condition pada persetujuan beberapa pengajuan secara bersamaan.
- Uji dua persetujuan untuk pengajuan yang sama.
- Uji dua pembuatan pengajuan untuk mahasiswa yang sama pada periode yang sama.
- Uji persetujuan bersamaan dengan perubahan kuota.
- Uji persetujuan untuk dosen nonaktif.
- Uji persetujuan pada periode yang tidak aktif.
- Uji isolasi kuota antar-periode.
- Uji kondisi tidak ada periode aktif.
- Uji bahwa satu mahasiswa tidak dapat memiliki lebih dari satu pengajuan aktif per periode.
- Uji bahwa mahasiswa dapat mengajukan ulang setelah `REJECTED`.
- Uji bahwa pengajuan `APPROVED` tidak dapat dibatalkan atau diajukan ulang.
- Gunakan sesi pengguna yang berbeda atau tutup session sebelum bagian kritis saat menguji race condition.
- Gunakan alat yang benar-benar mengirim request paralel. Postman Collection Runner tidak cukup karena bersifat sekuensial.
- Verifikasi keadaan akhir database, bukan hanya kode respons.
- Pastikan jumlah `APPROVED` tidak pernah melebihi kuota.
- Pastikan riwayat status tidak bertambah untuk transaksi yang gagal.

## 11. Aturan untuk AI Coding Assistant

- Baca dan pahami `requirements.md`, `architecture.md`, `rules.md`, dan `tasks.md` sebelum membuat atau mengubah kode.
- Jangan mengubah arsitektur tanpa alasan yang jelas.
- Jangan menambahkan fitur yang tidak diminta.
- Jangan mengubah aturan bisnis tanpa persetujuan.
- Jangan menghapus validasi, constraint, atau mekanisme keamanan demi mempermudah implementasi.
- Jangan menambahkan kembali status pembatalan, endpoint pembatalan, atau pengelolaan periode melalui UI/API tanpa persetujuan.
- Jangan mengubah mekanisme satu pengajuan aktif per mahasiswa per periode tanpa persetujuan.
- Jangan mengubah urutan lock atau isolasi transaksi tanpa persetujuan.
- Jelaskan perubahan kode yang dilakukan.
- Jika menemukan konflik antar dokumen, berhenti dan minta klarifikasi sebelum mengambil keputusan.
- Prioritaskan integritas data, keamanan, dan pencegahan race condition dibanding kemudahan implementasi.
