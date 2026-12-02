# Capstone Smart Warehouse Dashboard (Public Release)

Website Sistem Informasi Manajemen Inventori & Monitoring Pengeluaran Material Emergency berbasis **Laravel 11 Model-View-Controller (MVC)** dengan antarmuka interaktif 4 tab, filter stok tersedia (`SOH > 0`), filter lokasi rak (`05`–`09`), tanda tangan digital ganda, cetak slip A4, visualisasi data analitik, serta fitur pendukung **Denah Alir SVG (Digital Twin)** dan **Pick-to-Light ESP32** (maket 5 rak aktif).

> **Catatan Keamanan Data (Sanitized Public Dataset):**
> Repositori publik ini telah melalui proses sanitasi keamanan dan menggunakan **100% data dummy fiktif** (15 SKU spare part contoh dengan `SOH > 0` pada Rak 05–09, 2 akun pengguna contoh tanpa nomor kontak asli, serta riwayat transaksi kosong tanpa tanda tangan asli). Seluruh berkas Excel asli, log internal, kredensial `.env`, serta topik *Cloud Relay* pribadi telah dihapus atau diganti dengan placeholder.

---

## Struktur Folder Proyek

```text
DASHBOARD_PUBLIC_REPO/
├── laravel_app/         # Aplikasi utama Laravel 11 MVC (Blade Views, Controllers, Models, Migrations, Seeders, REST API, SQLite dummy)
├── frontend/            # Aset antarmuka web statis & konfigurasi pratinjau cloud (Vercel)
├── backend/             # Layanan jembatan komunikasi serial USB (COM7) & Cloud Relay untuk maket ESP32 (server.py)
├── iot_firmware/        # Firmware mikrokontroler ESP32 DevKit V1 (esp32_pick_to_light.ino) untuk 5 rak aktif (Rak 05–09)
├── database/            # Dataset JSON dummy (sample_items.json 15 SKU & shared_db.json)
├── jalankan_laravel_dan_iot.bat  # Skrip peluncur utama (Laravel Port 8000 + USB Serial Bridge)
├── jalankan_server.bat           # Skrip peluncur alternatif ringan
└── vercel.json                   # Konfigurasi pratinjau statis web
```

---

## Fitur Utama

1. **Cari & Ambil Barang**: Pencarian katalog *real-time* yang otomatis menyaring hanya stok tersedia (`SOH > 0`), filter lokasi rak (`Semua`, `Khusus Rak Maket 05–09`, dan rak individual `05`–`09`), filter bidang/unit, serta alur 4 langkah pengambilan (Form -> TTD Pemohon -> TTD Helper -> Slip Serah Terima A4).
2. **Riwayat Ambil**: Tabel log transaksi terurut terbaru, status *Belum Terbit* / *Sudah Terbit*, tombol **Terbitkan IR**, **Cetak Slip**, **Batalkan Transaksi** (*rollback* SOH otomatis), serta **Ekspor Excel (`.xlsx`)**.
3. **Visualisasi Data**: Kartu ringkasan kesehatan stok (*Stok Aman*, *Stok Menipis*, *Stok Habis*, *Total SOH*) dan tiga grafik analitik interaktif (*Chart.js*).
4. **Data User & Upload Master**: Manajemen master pemohon (*autocomplete*) serta unggah berkas master Excel lokal untuk pengujian mandiri.
5. **Fitur Pendukung Pemandu Lokasi Rak (Digital Twin + ESP32)**: Denah koridor SVG interaktif dengan animasi jalur mengalir dan pemicuan opsional indikator LED 5mm + Active Buzzer 5V pada maket 5 rak berbasis ESP32 DevKit V1 (sinkronisasi siklus 1.150 ms).

---

## Panduan Instalasi & Menjalankan (Laravel 11 MVC)

### 1. Prasyarat
- **PHP 8.2+** (ekstensi `pdo_sqlite`, `sqlite3`, `mbstring`, `openssl`, `fileinfo`) dan **Composer**.
- **Python 3.x** + `pyserial` (`pip install pyserial`) *(opsional, hanya jika menghubungkan maket ESP32 pada port USB Serial)*.

### 2. Setup Awal Setelah `git clone`
```bash
git clone https://github.com/ivarr-code/Capstone-Public.git
cd Capstone-Public/laravel_app

# Salin konfigurasi environment & install dependensi Laravel
copy .env.example .env
composer install
php artisan key:generate

# Buat berkas SQLite kosong lalu jalankan migrasi + seeder dummy
type nul > database\database.sqlite
php artisan migrate --seed
```

> Berkas `database.sqlite` dikecualikan dari Git (`laravel_app/database/.gitignore`). Menjalankan `php artisan migrate --seed` akan mengisi basis data SQLite lokal secara otomatis dengan 15 SKU dummy (`SOH > 0`, Rak 05–09) dan 2 user dummy. Pastikan `DB_CONNECTION=sqlite` aktif di `laravel_app/.env`.

### 3. Menjalankan Aplikasi Lokal
- **Mode Laravel 11 MVC (Terminal):**
  ```bash
  cd laravel_app
  php artisan serve --host=127.0.0.1 --port=8000
  ```
  Buka browser dan akses `http://127.0.0.1:8000`.
- **Mode Terpadu dengan Maket ESP32 (Windows):**
  Jalankan `jalankan_laravel_dan_iot.bat` untuk mengaktifkan peladen Laravel (`Port 8000`) sekaligus jembatan serial USB (`backend/server.py`).

### 4. Konfigurasi Opsional Cloud Relay (`ntfy.sh`)
Jika ingin mengaktifkan pemicuan jarak jauh melalui *Cloud Relay*, ganti placeholder `YOUR_NTFY_TOPIC_HERE` dengan nama topik `ntfy.sh` pribadi Anda pada berkas:
- `backend/server.py`
- `frontend/core/api.js`
- `laravel_app/public/core/api.js`
- `jalankan_laravel_dan_iot.bat`
