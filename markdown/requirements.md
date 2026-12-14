# REQUIREMENTS.md

## 1. Gambaran Umum Proyek

**SiTA (Sistem Tugas Akhir)** merupakan sistem berbasis web untuk mengelola pengajuan judul tugas akhir, pemilihan dosen pembimbing, kuota bimbingan dosen per periode tugas akhir, dan persetujuan pengajuan.

Sistem memungkinkan mahasiswa mengajukan judul tugas akhir dan memilih dosen pembimbing, sementara Kaprodi mengelola data dosen, kuota bimbingan per periode, serta persetujuan pengajuan.

Tujuan utama sistem adalah memastikan proses alokasi dosen berjalan dengan benar dan batas kuota bimbingan tidak pernah terlampaui, bahkan ketika beberapa permintaan persetujuan terjadi secara bersamaan.

Sistem menggunakan satu periode tugas akhir aktif. Kuota dosen berlaku untuk periode tersebut. Periode aktif disiapkan melalui database; aplikasi tidak menyediakan antarmuka pengelolaan periode.

## 2. Hak Akses Pengguna

### Mahasiswa

- Melihat daftar dosen aktif beserta sisa kuota bimbingan pada periode aktif.
- Mengajukan judul tugas akhir pada periode aktif.
- Memilih dosen pembimbing yang aktif.
- Melihat status pengajuan.
- Mengajukan ulang setelah pengajuan ditolak.
- Tidak dapat membatalkan pengajuan.
- Tidak dapat membatalkan atau mengubah pengajuan yang sudah disetujui.

### Kaprodi

- Mengelola data mahasiswa.
- Mengelola data dosen, termasuk status aktif dosen.
- Menentukan dan mengubah kuota bimbingan dosen untuk periode aktif.
- Melihat pengajuan judul tugas akhir pada periode aktif.
- Menyetujui atau menolak pengajuan.
- Memantau alokasi mahasiswa dan penggunaan kuota dosen per periode.

## 3. Kebutuhan Fungsional

### Fitur Mahasiswa

- Mahasiswa dapat mengajukan judul tugas akhir pada periode aktif.
- Mahasiswa harus memilih dosen pembimbing yang aktif.
- Mahasiswa hanya boleh memiliki satu pengajuan aktif per periode. Pengajuan aktif adalah pengajuan berstatus `PENDING` atau `APPROVED`.
- Mahasiswa tidak dapat membuat pengajuan baru jika sudah memiliki pengajuan aktif pada periode yang sama.
- Pengajuan berstatus `REJECTED` boleh diajukan ulang pada periode yang sama dengan pengajuan baru.
- Pengajuan berstatus `APPROVED` tidak dapat dibatalkan dan tidak dapat diajukan ulang pada periode yang sama.
- Mahasiswa dapat melihat status pengajuan judulnya.
- Mahasiswa dapat melihat ketersediaan dosen dan sisa kuota bimbingan pada periode aktif.

### Fitur Kaprodi

- Kaprodi dapat mengelola data mahasiswa dan dosen.
- Kaprodi dapat menentukan dan mengubah kuota bimbingan dosen untuk periode aktif.
- Kaprodi dapat menonaktifkan dosen.
- Kaprodi dapat melihat pengajuan judul tugas akhir pada periode aktif.
- Kaprodi dapat menyetujui atau menolak pengajuan.
- Kaprodi dapat memantau mahasiswa yang telah disetujui dan penggunaan kuota dosen pada periode aktif.

### Alokasi Kuota Bimbingan

- Kuota dosen ditetapkan per periode tugas akhir.
- Sistem harus memvalidasi kuota dosen sebelum menyetujui pengajuan.
- Pengajuan yang disetujui akan menggunakan satu kuota bimbingan dosen pada periode tersebut.
- Pengajuan berstatus `PENDING` tidak menggunakan kuota bimbingan.
- Sistem harus mencegah jumlah mahasiswa bimbingan melebihi kuota maksimal dosen pada periode tersebut.
- Proses validasi kuota dan persetujuan harus dilakukan dalam transaksi database.
- Persetujuan menggunakan isolasi `READ COMMITTED`, mengunci baris data dosen, dan mengunci baris pengajuan.
- Perubahan kuota harus dilakukan dalam transaksi dan mengunci baris data dosen yang sama dengan proses persetujuan.
- Permintaan persetujuan yang terjadi secara bersamaan tidak boleh menyebabkan alokasi kuota melebihi batas.
- Satu mahasiswa tidak boleh menggunakan lebih dari satu slot kuota pada periode yang sama.

## 4. Aturan Bisnis dan Batasan

- Setiap pengajuan harus memiliki judul, deskripsi, mahasiswa, dosen pembimbing, dan periode.
- Pengajuan hanya dapat dibuat pada periode yang aktif.
- Status pengajuan yang valid hanya `PENDING`, `APPROVED`, dan `REJECTED`.
- Pengajuan harus dibuat terlebih dahulu sebelum dapat disetujui atau ditolak.
- Hanya pengajuan berstatus `PENDING` yang dapat disetujui atau ditolak.
- Status `APPROVED` dan `REJECTED` bersifat terminal.
- Tidak ada pembatalan pengajuan dan tidak ada pembatalan status `APPROVED`.
- Setiap mahasiswa maksimal memiliki satu pengajuan aktif (`PENDING` atau `APPROVED`) per periode.
- Pengajuan `REJECTED` boleh diajukan ulang pada periode yang sama; pengajuan lama tetap berstatus `REJECTED`.
- Pengajuan `APPROVED` tidak dapat diajukan ulang pada periode yang sama.
- Dosen harus aktif ketika pengajuan dibuat dan ketika pengajuan disetujui.
- Dosen nonaktif tidak dapat menerima persetujuan baru.
- Pengajuan `PENDING` milik dosen nonaktif harus ditolak oleh Kaprodi.
- Persetujuan pengajuan tidak boleh menyebabkan jumlah mahasiswa bimbingan melebihi kuota maksimal dosen pada periode tersebut.
- Pengajuan diproses berdasarkan urutan kedatangan (FCFS): `submitted_at` paling awal, lalu `id` jika waktunya sama.
- Pengajuan yang lebih baru tidak boleh disetujui selama masih ada pengajuan `PENDING` yang lebih awal pada dosen dan periode yang sama.
- Jika kuota dosen sudah penuh saat pengajuan dibuat, pengajuan langsung berstatus `REJECTED` dengan alasan otomatis.
- Jika kuota menjadi penuh setelah persetujuan, seluruh pengajuan `PENDING` lain pada dosen dan periode yang sama otomatis menjadi `REJECTED`.
- Setiap penolakan otomatis wajib dicatat pada `submission_history` dalam transaksi yang sama.
- Penolakan manual terhadap pengajuan terdahulu tidak menghentikan antrean; pengajuan berikutnya menjadi kandidat FCFS berikutnya.
- Setiap pengajuan yang disetujui menggunakan satu slot kuota bimbingan.
- Kuota dosen tidak boleh bernilai negatif.
- Kuota dosen tidak boleh dikurangi hingga lebih rendah dari jumlah mahasiswa yang saat ini berstatus `APPROVED` pada periode tersebut.
- Perubahan kuota harus divalidasi dan dilakukan dalam transaksi.
- Alokasi dosen harus divalidasi oleh backend.
- Transaksi database harus menjaga konsistensi data selama proses persetujuan.
- Transaksi persetujuan yang gagal tidak boleh meninggalkan perubahan sebagian pada status pengajuan atau data kuota.
- Satu periode aktif disiapkan melalui database.
- Jika tidak ada periode aktif, operasi yang membuat atau mengubah data pengajuan dan kuota harus ditolak dengan pesan yang jelas.
- Pergantian periode dilakukan di luar aplikasi dan hanya setelah seluruh pengajuan `PENDING` pada periode lama diselesaikan.
- Pengelolaan periode melalui UI/API, pembatalan pengajuan, dan pembatalan `APPROVED` berada di luar ruang lingkup sistem saat ini.

## 5. Status Pengajuan

- **PENDING:** Pengajuan menunggu persetujuan dan belum menggunakan kuota.
- **APPROVED:** Pengajuan disetujui dan menggunakan satu slot kuota bimbingan pada periode terkait.
- **REJECTED:** Pengajuan ditolak dan tidak menggunakan kuota.

Transisi status yang diizinkan:

| Status Awal | Status Tujuan | Keterangan |
|---|---|---|
| `PENDING` | `APPROVED` | Disetujui oleh Kaprodi jika kuota dan dosen valid. |
| `PENDING` | `REJECTED` | Ditolak oleh Kaprodi dengan alasan. |
| `APPROVED` | — | Terminal; tidak dapat diubah. |
| `REJECTED` | — | Terminal; mahasiswa dapat membuat pengajuan baru. |

Tidak ada status pembatalan.

## 6. Skenario Edge Case Kritis

Seorang dosen memiliki kuota maksimal 5 mahasiswa pada periode aktif dan saat ini sudah membimbing 4 mahasiswa yang berstatus `APPROVED`.

Tiga permintaan persetujuan masuk secara bersamaan untuk dosen yang sama.

Hasil yang diharapkan:

- Hanya satu permintaan yang boleh berhasil disetujui.
- Kuota dosen menjadi 5/5.
- Dua permintaan lainnya gagal disetujui dengan status HTTP 409.
- Kuota dosen tidak boleh pernah melebihi 5.
- Jumlah pengajuan `APPROVED` pada periode tersebut tetap 5.
- Riwayat status hanya bertambah satu untuk persetujuan yang berhasil.
- Transaksi yang gagal harus dibatalkan dengan aman melalui rollback.
- Hasil ini harus tetap berlaku karena persetujuan menggunakan `READ COMMITTED`, lock baris dosen, dan lock baris pengajuan.

Skenario tambahan yang wajib diuji:

- Dua permintaan persetujuan untuk pengajuan yang sama: hanya satu yang berhasil; yang lain ditolak sebagai sudah diproses.
- Dua permintaan pembuatan pengajuan untuk mahasiswa yang sama pada periode yang sama: hanya satu yang berhasil.
- Mahasiswa yang ditolak dapat mengajukan ulang pada periode yang sama.
- Perubahan kuota bersamaan dengan persetujuan tidak boleh menghasilkan jumlah `APPROVED` melebihi kuota.
- Persetujuan untuk dosen nonaktif harus ditolak.
- Persetujuan pada periode yang tidak aktif harus ditolak.
- Persetujuan pada satu periode tidak boleh memengaruhi kuota periode lain.

## 7. Persyaratan Keamanan

- Pengguna harus melakukan autentikasi untuk mengakses fitur yang dilindungi.
- Hak akses harus dibatasi berdasarkan peran pengguna.
- Password harus disimpan menggunakan metode hashing yang aman.
- Seluruh validasi aturan bisnis harus dilakukan di backend.
- Query database harus menggunakan parameterized query.
- Pengguna tidak boleh mengakses atau mengubah data di luar hak aksesnya.
- Mahasiswa tidak boleh mengirim atau mengubah `student_id` milik pengguna lain.
- Dosen nonaktif tidak boleh menerima persetujuan baru.
