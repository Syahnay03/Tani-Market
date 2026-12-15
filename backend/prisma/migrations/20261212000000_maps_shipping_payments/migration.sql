-- Titik lokasi Google Maps (alamat pembeli, toko petani, snapshot pesanan)
ALTER TABLE `farmer_profiles` ADD COLUMN `latitude` DECIMAL(10, 7) NULL,
    ADD COLUMN `longitude` DECIMAL(10, 7) NULL;

ALTER TABLE `addresses` ADD COLUMN `latitude` DECIMAL(10, 7) NULL,
    ADD COLUMN `longitude` DECIMAL(10, 7) NULL;

ALTER TABLE `orders` ADD COLUMN `latitude` DECIMAL(10, 7) NULL,
    ADD COLUMN `longitude` DECIMAL(10, 7) NULL;

-- Jarak toko -> tujuan untuk ongkir berbasis jarak
ALTER TABLE `seller_orders` ADD COLUMN `distanceKm` DECIMAL(7, 2) NULL;

-- Metode pembayaran baru: e-wallet dan QRIS, plus kolom kanal
ALTER TABLE `payments` MODIFY `method` ENUM('SIMULATION', 'BANK_TRANSFER', 'EWALLET', 'QRIS', 'GATEWAY') NOT NULL DEFAULT 'SIMULATION',
    ADD COLUMN `channel` VARCHAR(30) NULL;
