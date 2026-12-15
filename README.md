# 🚍 ITS Buggy Shuttle — Frontend Web Application

Aplikasi web pemesanan kursi armada *buggy car* kampus, pemantauan kapasitas *real-time*, dan **Peta Interaktif Live Tracking Kampus ITS Sukolilo** untuk **Proyek Akhir Pemrograman Web (ET234305 — Departemen Teknologi Informasi, Institut Teknologi Sepuluh Nopember)**.

Dibangun menggunakan **React 19 (Vite), React Router DOM, Tailwind CSS, dan Native Browser `Fetch API`** (tanpa Axios maupun *state library* eksternal, sesuai ketentuan mata kuliah).

🔗 **Repositori Terkait:**
- **Frontend Web (React + Vite + Tailwind CSS + Fetch API):** [https://github.com/R4hzafr/kelompok-8_frontend](https://github.com/R4hzafr/kelompok-8_frontend)
- **Backend REST API (Node.js + Express + Prisma + Neon PostgreSQL):** [https://github.com/R4hzafr/kelompok-8_backend](https://github.com/R4hzafr/kelompok-8_backend)

---

## Daftar Isi
1. [Analisis Proses Bisnis & Alur 4 Status](#1-analisis-proses-bisnis--alur-4-status)
2. [ERD & Arsitektur Integrasi Full-Stack](#2-erd--arsitektur-integrasi-full-stack)
3. [Fitur Utama & Daftar Halaman Frontend](#3-fitur-utama--daftar-halaman-frontend)
4. [Pemenuhan Ketentuan Teknis React & UX](#4-pemenuhan-ketentuan-teknis-react--ux)
5. [Cara Instalasi & Menjalankan Frontend di Lokal](#5-cara-instalasi--menjalankan-frontend-di-lokal)
6. [Akun Login Pengujian (Penumpang & Sopir per Armada)](#6-akun-login-pengujian-penumpang--sopir-per-armada)
7. [Kontribusi Anggota Kelompok](#7-kontribusi-anggota-kelompok)
8. [Tangkapan Layar Aplikasi & Bukti 3 Skenario Pengujian Wajib](#8-tangkapan-layar-aplikasi--bukti-3-skenario-pengujian-wajib)

---

## 1. Analisis Proses Bisnis & Alur 4 Status

### A. Pengguna & Masalah yang Diselesaikan
- **Permasalahan di Kampus ITS Sukolilo:** Civitas akademika sering menunggu di halte tanpa mengetahui posisi armada *buggy car* saat ini maupun sisa kursi kosong yang tersedia, sehingga menimbulkan antrean panjang dan risiko *overbooking*.
- **Dua Peran Pengguna Aplikasi:**
  1. **Penumpang (Mahasiswa / Civitas ITS):** Login dengan NRP, memantau pergerakan langsung 4 unit Buggy di **Peta Kampus ITS Sukolilo**, memilih koridor Buggy beserta halte naik & halte turun yang valid, mengisi daftar penumpang (`DetailPenumpang`), serta memantau status tiketnya sendiri.
  2. **Sopir / Operator Armada Buggy:** Login sesuai unit armada (`merah`, `biru`, `hijau`, `kuning`, atau operator pusat `sopir`), memverifikasi pesanan masuk (**Setujui** / **Tolak**), menandai pengantaran **Selesai**, memajukan titik pemberhentian halte di peta, menyesuaikan sisa kursi aktual (`-1 Turun` / `+1 Naik`), serta mengelola Master Buggy & Halte.

### B. Siklus 4 Status & Percabangan Keputusan Kuota Kursi

```mermaid
flowchart LR
    A(["Form Pemesanan"]) --> B["DIAJUKAN"]
    B --> C{"Verifikasi Operator:<br/>slotTersedia >= jumlahKursi ?"}
    C -- "Ya (Slot Cukup)<br/>Setujui ($transaction)" --> D["DISETUJUI<br/>(Slot berkurang)"]
    C -- "Ditolak Operator<br/>Tolak ($transaction)" --> E["DITOLAK (Final)"]
    C -- "Slot < jumlahKursi" --> F["400 Rollback Alert<br/>(Tetap DIAJUKAN)"]
    F -.-> B
    D -- "Tiba di Halte Tujuan<br/>Selesai ($transaction)" --> G["SELESAI (Final)<br/>(Slot kembali)"]
```

| Status | Tindakan yang Tersedia di UI & Diizinkan Backend | Tindakan yang Diblokir Backend |
| :--- | :--- | :--- |
| **`DIAJUKAN`** | Lihat detail, Edit pesanan, Batalkan/Hapus pesanan, **Setujui** (Sopir), **Tolak** (Sopir) | **Selesai** (`400 Bad Request`) |
| **`DISETUJUI`** | Lihat detail, **Selesai** (Sopir saat penumpang turun) | Edit, Hapus, Setujui ulang (`409 Conflict`), Tolak |
| **`DITOLAK`** | Hanya baca detail & timeline `LogTransaksi` (status final) | Seluruh perubahan data & aksi status |
| **`SELESAI`** | Hanya baca detail & timeline `LogTransaksi` (status final) | Seluruh perubahan data & aksi status |

---

## 2. ERD & Arsitektur Integrasi Full-Stack

Seluruh data pada antarmuka React diambil secara dinamis dari **Backend Express + Neon PostgreSQL** yang memiliki **6 tabel berelasi** (`Buggy`, `Halte`, `RuteBuggy` Many-to-Many, `Pemesanan` Induk, `DetailPenumpang` Anak, dan `LogTransaksi`):

<img width="1436" height="1574" alt="ERD_fp-pemweb" src="https://github.com/user-attachments/assets/ed4ed4f8-9745-4587-80ab-c085ab9f3536" />

---

## 3. Fitur Utama & Daftar Halaman Frontend

| Route URL | File Komponen | Fitur & Fungsionalitas Utama |
| :--- | :--- | :--- |
| `/login` | `src/pages/LoginPage.jsx` | Portal autentikasi *split-screen* modern untuk Penumpang (NRP `5027251001`–`5027251129`) dan Sopir per armada (`merah`, `biru`, `hijau`, `kuning`, `sopir`) lengkap dengan toggle lihat sandi & penyimpanan sesi. |
| `/` | `src/pages/DashboardPage.jsx` + `src/components/ItsCampusMap.jsx` | **Dashboard Monitoring & Peta Live Tracking ITS:** 5 kartu ringkasan lintas status hasil agregasi backend (`auto-refresh` berkala tiap 5 detik), **Peta SVG Interaktif Kampus ITS Sukolilo** dengan 14 pin halte & animasi posisi live unit `B-01..B-04` (polling `/api/tracking` tiap 2 detik + kontrol sopir *"Tiba di Halte Berikutnya"*), kontrol cepat slot kursi armada, dan *feed* `LogTransaksi` terbaru. |
| `/pemesanan` | `src/pages/DaftarPemesananPage.jsx` | Halaman daftar utama mendukung **pencarian kata kunci (`search`)**, **filter status & armada Buggy**, **pengurutan (`sort` & `order`)**, serta **penomoran halaman (`PaginationBar`)** langsung ke parameter query API backend. |
| `/pemesanan/baru` & `/pemesanan/:id/edit` | `src/pages/FormPemesananPage.jsx` | Formulir pemesanan Induk–Detail: opsi **Armada Buggy** diambil dari `GET /api/options/buggy`, opsi **Halte Asal & Tujuan** otomatis dikunci mengikuti koridor rute armada via `GET /api/options/halte?buggyId=`, serta penambahan/penghapusan baris dinamis `DetailPenumpang`. |
| `/pemesanan/:id` | `src/pages/DetailPemesananPage.jsx` | Halaman detail berbasis parameter URL `:id`: menampilkan rincian rute, tabel daftar penumpang, panel tombol aksi transaksional (**Setujui**, **Tolak**, **Selesai**) dengan *banner* peringatan *rollback* apabila slot tidak cukup, serta riwayat audit `LogTimeline`. |
| `/buggy` | `src/pages/KelolaBuggyPage.jsx` | CRUD Master Armada Buggy sekaligus konfigurasi urutan pemberhentian Halte (*Many-to-Many* `RuteBuggy`). |
| `/halte` | `src/pages/KelolaHaltePage.jsx` | CRUD Master 14 Halte Kampus ITS beserta penanganan pesan proteksi ketika mencoba menghapus halte yang sedang dipakai pada rute/pemesanan. |

---

## 4. Pemenuhan Ketentuan Teknis React & UX

1. **Murni Komponen, Props, `useState`, `useEffect`, & Native `Fetch API`:**
   - Seluruh komunikasi HTTP dikapsulasi di `src/services/api.js` menggunakan fungsi bawaan browser `window.fetch()` (tanpa Axios, React Query, atau Redux).
   - Komponen modular yang dapat digunakan ulang di `src/components/`: `Navbar.jsx`, `ItsCampusMap.jsx`, `StatusBadge.jsx`, `PaginationBar.jsx`, dan `LogTimeline.jsx`.
2. **Penanganan *Loading*, *Empty State*, & Pesan Error Validasi API:**
   - Setiap pemanggilan API menampilkan indikator pemuatan (*skeleton/loading spinner*), tampilan informasi ramah ketika data kosong (*empty state*), serta menampilkan pesan error asli dari respons JSON backend (`400 Bad Request` saat *rollback* slot kurang atau `409 Conflict` saat aksi ganda).
3. **Pembaruan Berkala Otomatis (*Periodic Auto-Refresh*):**
   - `DashboardPage.jsx` memperbarui ringkasan status & sisa slot otomatis menggunakan `setInterval` di dalam `useEffect` (dengan pembersihan `clearInterval` saat *unmount*), dan `ItsCampusMap.jsx` memperbarui telemetri GPS & ETA bus secara *real-time*.

---

## 5. Cara Instalasi & Menjalankan Frontend di Lokal

### Prasyarat
- **Node.js** `>= 18.x` dan **npm**
- Server **Backend (`kelompok-8_backend`)** sudah berjalan di `http://localhost:3000` (lihat panduan pada repositori backend).

### Langkah Menjalankan
```bash
# 1. Clone repositori frontend
git clone https://github.com/R4hzafr/kelompok-8_frontend.git
cd kelompok-8_frontend

# 2. Instal seluruh dependensi
npm install

# 3. Salin konfigurasi environment
cp .env.example .env
```

Isi file `.env` (opsional, secara bawaan Vite juga mem-proxy `/api` ke `http://localhost:3000`):
```env
VITE_API_BASE_URL=http://localhost:3000/api
```

Jalankan server development atau *build* produksi:
```bash
# 4. Jalankan mode development (buka http://localhost:5173 di browser)
npm run dev

# 5. Verifikasi build produksi
npm run build
```

---

## 6. Akun Login Pengujian (Penumpang & Sopir per Armada)

| Peran Pengguna | Username / NRP | Password | Cakupan Fitur di Antarmuka |
| :--- | :--- | :--- | :--- |
| **Mahasiswa / Penumpang** | `5027251001` s.d. `5027251129` *(mis. `5027251048`)* | `12345678` | Melihat Dashboard & Peta Live Tracking, membuat pesanan kursi baru, mengedit/membatalkan pesanan `DIAJUKAN` milik sendiri |
| **Sopir Buggy Merah (`B-01`)** | `merah` | `12345678` | Dashboard, kontrol slot & verifikasi pesanan khusus koridor **Buggy Merah** (Manarul Ilmi – FTEIC – FTI – Asrama) |
| **Sopir Buggy Biru (`B-02`)** | `biru` | `12345678` | Dashboard, kontrol slot & verifikasi pesanan khusus koridor **Buggy Biru** (Robotika – FTSPK – PENS – PPNS) |
| **Sopir Buggy Hijau (`B-03`)** | `hijau` | `12345678` | Dashboard, kontrol slot & verifikasi pesanan khusus koridor **Buggy Hijau** (FTSPK – Rektorat – FSAD – GOR Pertamina) |
| **Sopir Buggy Kuning (`B-04`)** | `kuning` | `12345678` | Dashboard, kontrol slot & verifikasi pesanan khusus koridor **Buggy Kuning** (FTI – RS ITS – FTK – FTEIC – FDKBD) |
| **Operator Pusat** | `sopir` | `12345678` | Akses penuh seluruh armada Buggy (`B-01..B-04`), Kelola Armada Buggy, dan Kelola Master Halte |

---

## 7. Kontribusi Anggota Kelompok

| Anggota | Nama / GitHub | Fokus & Repositori | Kontribusi Utama |
| :--- | :--- | :--- | :--- |
| **Orang 1** | **Azhari Rahma Putri** (`@azharirahmaputri-123`) | Frontend (`kelompok-8_frontend`) | Halaman Detail Pemesanan (`/pemesanan/:id`), komponen `LogTimeline` & `StatusBadge`, helper komunikasi `Fetch API` (`src/services/api.js`), tampilan *alert rollback* transaksi, serta manajemen sesi peran pengguna. |
| **Orang 2** | **Airlangga** (`@airLANggA-pocket`) | Frontend (`kelompok-8_frontend`) | Halaman Daftar Pemesanan (*search, filter, sort, pagination*), `PaginationBar`, Form Pemesanan Dinamis (`DetailPenumpang` & filter halte per rute Buggy), Portal Login, Dashboard Monitoring & Peta Interaktif Kampus ITS (`ItsCampusMap.jsx`), serta halaman Master Buggy & Halte. |
| **Orang 3** | **Daffulhaq** (`5027251033`) | Backend (`kelompok-8_backend`) | Setup Neon PostgreSQL & Prisma ORM (6 tabel & migrasi), `seed.js`, CRUD Pemesanan Induk–Detail dengan query lengkap, serta endpoint Transaksi Status atomik (`prisma.$transaction`) & validasi 3 aturan bisnis. |
| **Orang 4** | **M. Faris Roisul Azhar** (`@R4hzafr`) | Backend (`kelompok-8_backend`) | CRUD Master Halte + proteksi relasi, CRUD Armada Buggy + relasi Many-to-Many `RuteBuggy` & kontrol slot sopir, Endpoint Dropdown Options (`/api/options/*`), Endpoint Agregasi Dashboard (`groupBy`), Endpoint Live Tracking Peta Kampus ITS (`/api/tracking`), ERD, & QA 3 skenario pengujian. |

---

## 8. Tangkapan Layar Aplikasi & Bukti 3 Skenario Pengujian Wajib

### 1. Halaman Login Web & Dashboard Monitoring Real-Time
![Portal Login ITS Buggy Shuttle](./docs/screenshots/01-login-portal.png)

![Dashboard Monitoring Real-Time](./docs/screenshots/02-dashboard-monitoring.png)

### 2. Peta Interaktif Kampus ITS Sukolilo & Live Bus Tracking
Menampilkan pergerakan *real-time* keempat armada Buggy (`B-01` Merah, `B-02` Biru, `B-03` Hijau, `B-04` Kuning) melewati 14 titik Halte Kampus ITS lengkap dengan telemetri koordinat GPS, halte tujuan berikutnya, sisa kursi, dan ETA:

![Peta Live Tracking Kampus ITS Sukolilo](./docs/screenshots/03-peta-live-tracking-its.png)

### 3. Bukti Skenario Uji 1 — Alur Berhasil (*Positive Case*)
Pesanan 3 kursi pada **Buggy Kuning (`B-04`)** disetujui oleh sopir → status berubah menjadi **`DISETUJUI`**, sisa slot kursi Buggy Kuning otomatis terpotong dari **`4` menjadi `1 / 4`**, dan riwayat `SETUJUI` tercatat di `LogTransaksi` (serta kembali bertambah saat ditandai `SELESAI`):

![Bukti Skenario Uji 1 Positive Case Disetujui](./docs/screenshots/04-uji-positive-disetujui.png)

### 4. Bukti Skenario Uji 2 — Slot Tidak Mencukupi (*Negative Case & Rollback*) + Pencegahan Request Ganda
Saat sisa slot **Buggy Kuning (`B-04`)** tinggal **`1` kursi**, percobaan menyetujui pesanan lain yang meminta **3 kursi** otomatis digagalkan oleh transaksi backend (`400 Bad Request`) dan di-*rollback*: antarmuka menampilkan *alert* merah alasan kegagalan, status pesanan **tetap `DIAJUKAN`**, dan sisa slot **tetap `1 / 4`**:

![Bukti Skenario Uji 2 Negative Case Rollback](./docs/screenshots/05-uji-negative-rollback.png)

### 5. Bukti Skenario Uji 3 — Akurasi Dashboard Lintas Pagination & Master Rute Many-to-Many
Kartu ringkasan Dashboard selalu konsisten dengan total seluruh data di basis data lintas halaman *pagination*, dan operator dapat mengatur urutan pemberhentian Halte tiap unit Buggy secara dinamis:

![Kelola Armada Buggy & Rute Halte Many-to-Many](./docs/screenshots/06-kelola-buggy-rute-mn.png)

---

Baca panduan alur cabang Git & Pull Request kelompok di [CONTRIBUTING.md](./CONTRIBUTING.md).
