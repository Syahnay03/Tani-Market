# Deploy TaniConnect (GitHub → Railway)

GitHub hanya menyimpan kode. Agar aplikasi online, Railway membangun repo ini dari `Dockerfile`,
menjalankan backend Express (yang juga menyajikan folder `frontend`), dan terhubung ke database MySQL.

## 1. Buat project di Railway
1. Masuk ke https://railway.com dengan akun GitHub.
2. **New Project → Deploy from GitHub repo →** pilih `Tani-Market`.
3. Di project yang sama: **+ New → Database → MySQL**.

## 2. Isi Variables pada service aplikasi (bukan service MySQL)
| Variable | Nilai |
|---|---|
| `DATABASE_URL` | `${{MySQL.MYSQL_URL}}` (ganti `MySQL` dengan nama service database-mu) |
| `JWT_SECRET` | string acak 64 karakter: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `NODE_ENV` | `production` |
| `ADMIN_EMAIL` | email admin yang kamu inginkan |
| `ADMIN_PASSWORD` | password kuat (min. 12 karakter) |
| `DATA_DIR` | `/data` |
| `SEED_DEMO` | `true` bila ingin akun demo petani/pembeli, selain itu hapus |

## 3. Volume untuk file upload
Service aplikasi → **Settings → Volumes → Add Volume**, *mount path* `/data`.
Tanpa volume, foto produk, QRIS, dan bukti bayar hilang setiap redeploy.

## 4. Domain
Service aplikasi → **Settings → Networking → Generate Domain**.
Buka `https://<domain>/api/health` → harus `"database": "connected"`, lalu `https://<domain>/`.

## Catatan
- Saat start, aplikasi otomatis menjalankan `prisma migrate deploy` (membuat semua tabel) dan seed (kategori, pengaturan, akun admin).
- Setiap `git push` ke `main` memicu deploy ulang otomatis.
- `database/db_taniconnect.sql` hanya untuk impor manual lokal; hosting memakai migrasi Prisma.
