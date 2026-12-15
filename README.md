# TaniConnect – Connecting Farmers to Consumers

Marketplace hasil pertanian multi-vendor. Stack: Node.js, Express.js, Prisma ORM, MySQL (XAMPP), Bootstrap 5, JWT, Bcrypt, Chart.js.

Status: **Fase 1 – Project Setup, MySQL XAMPP, Prisma ORM** (skema database lengkap sudah termasuk).

## Prasyarat
- Windows 11, Node.js LTS (cek `node -v`), XAMPP, VS Code.

## Langkah menjalankan
1. Buka XAMPP Control Panel, klik **Start** pada **MySQL**.
2. Buka http://localhost/phpmyadmin → tab **SQL** → jalankan isi `database/create_database.sql`
   (atau buat database `db_taniconnect` dengan collation `utf8mb4_unicode_ci`).
3. Buka terminal di folder `backend`, lalu:

```powershell
npm install
npx prisma validate
npx prisma migrate dev --name init
npm run db:seed
npm run db:test
npm run dev
```

4. Buka http://localhost:5000/api/health → harus tampil `"database": "connected"`.

## Konfigurasi database (`backend/.env`)
```
DATABASE_URL="mysql://root@localhost:3306/db_taniconnect"
```
- Jika root punya password: `mysql://root:PASSWORD@localhost:3306/db_taniconnect`
- Jika port MySQL bukan 3306, sesuaikan angka port.
- Karakter khusus di password harus di-URL-encode (`@` → `%40`).
- Ganti `JWT_SECRET` dengan string acak minimal 32 karakter.

## Akun demo (dibuat oleh seed)
| Role | Email | Password |
|---|---|---|
| Admin | admin@taniconnect.test | Admin123! |
| Petani | petani@taniconnect.test | Petani123! |
| Pembeli | pembeli@taniconnect.test | Pembeli123! |

Ganti password demo sebelum aplikasi dipublikasikan.

## Checklist verifikasi Fase 1
1. `npx prisma validate` → schema valid
2. `npx prisma migrate dev --name init` → folder `prisma/migrations` terbentuk
3. phpMyAdmin → `db_taniconnect` berisi 19 tabel + `_prisma_migrations`
4. `npm run db:seed` → "Seed selesai"
5. Tabel `users` berisi 3 baris dengan `passwordHash` berformat `$2a$10$...`
6. `npm run db:test` → menampilkan nama database dan jumlah tabel
7. `/api/health` → `database: connected`; saat MySQL dimatikan → status 503
8. `/api/xyz` → JSON 404

## Membuat file SQL seluruh tabel (opsional)
```
npx prisma migrate diff --from-empty --to-schema-datamodel prisma/schema.prisma --script > ../database/schema.sql
```

## Roadmap
1. Setup + database + Prisma (sekarang) 2. Finalisasi skema 3. Autentikasi + RBAC 4. CRUD 5. Katalog/cart/checkout 6. Order multi-vendor, payment, shipping 7. Dashboard + Chart.js 8. Testing, dokumentasi, deployment

## Lokasi, ongkir per jarak, dan pembayaran (fase tambahan)
- Peta memakai **OpenStreetMap + Leaflet** (gratis, tanpa API key). Leaflet disimpan lokal di `frontend/assets/vendor/leaflet`. Pencarian alamat memakai Nominatim (maks. 1 permintaan/detik, untuk pemakaian wajar).
- Setelah memperbarui kode: `cd backend && npm install && npx prisma migrate deploy && npx prisma generate`.
- Ongkir = tarif dasar + tarif per km dari jarak titik toko ke titik alamat (diatur admin di **Pengaturan**).
- Pembayaran manual: transfer bank (maks. 2 bank), e-wallet, QRIS. Isi rekening, nomor e-wallet, dan unggah gambar QRIS di **Pengaturan** admin.
- Tes: `cd backend && npm test`.
