# Pengujian SiTA

Skrip di direktori ini dijalankan dari CLI dan **tidak** menyentuh database
utama `sita`. Semua pengujian memakai database uji terpisah yang dibuat dan
dihapus otomatis oleh orkestrator.

## Menjalankan

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File tests\run_fcfs_tests.ps1
```

Orkestrator akan:

1. Membuat database `sita_fcfs_test` dari `database/schema.sql` + `database/seed.sql`.
2. Menjalankan regression + FCFS test (`fcfs_regression_test.php`).
3. Mengulang database dan menjalankan race condition test untuk 3 approval berbeda.
4. Mengulang database dan menjalankan race condition test untuk 2 approval pada pengajuan yang sama.
5. Menghapus database uji.

## Hasil yang diharapkan

- Regression + FCFS: seluruh assertion `PASS`.
- Race 3 approval berbeda: hanya 1 berhasil, jumlah APPROVED tidak melebihi kuota.
- Race 2 approval pengajuan sama: hanya 1 berhasil, riwayat APPROVED bertambah satu.

## Catatan

- `SITA_DB_NAME` wajib menunjuk database uji (bukan `sita`). `bootstrap_test.php`
  menolak berjalan jika nilainya kosong atau `sita`.
- Pengujian race memakai beberapa proses PHP paralel dengan barrier file.
