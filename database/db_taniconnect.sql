-- phpMyAdmin SQL Dump
-- version 5.2.3
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1:3308
-- Generation Time: Dec 14, 2026 at 09:28 PM
-- Server version: 11.8.5-MariaDB
-- PHP Version: 8.4.16

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `db_taniconnect`
--

-- --------------------------------------------------------

--
-- Table structure for table `addresses`
--

CREATE TABLE `addresses` (
  `id` int(11) NOT NULL,
  `userId` int(11) NOT NULL,
  `label` varchar(50) NOT NULL,
  `recipientName` varchar(100) NOT NULL,
  `phone` varchar(20) NOT NULL,
  `street` text NOT NULL,
  `city` varchar(100) NOT NULL,
  `province` varchar(100) NOT NULL,
  `postalCode` varchar(10) NOT NULL,
  `isDefault` tinyint(1) NOT NULL DEFAULT 0,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL,
  `latitude` decimal(10,7) DEFAULT NULL,
  `longitude` decimal(10,7) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `addresses`
--

INSERT INTO `addresses` (`id`, `userId`, `label`, `recipientName`, `phone`, `street`, `city`, `province`, `postalCode`, `isDefault`, `createdAt`, `updatedAt`, `latitude`, `longitude`) VALUES
(1, 4, 'Rumah', 'aji', '082161897465', 'Jl. Benteng Gg Kenanga', 'Kabupaten Deli Serdang', 'Sumatera Utara', '20116', 1, '2026-11-30 10:03:27.713', '2026-12-14 12:15:26.770', 3.6323310, 98.6633366);

-- --------------------------------------------------------

--
-- Table structure for table `carts`
--

CREATE TABLE `carts` (
  `id` int(11) NOT NULL,
  `userId` int(11) NOT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `carts`
--

INSERT INTO `carts` (`id`, `userId`, `createdAt`, `updatedAt`) VALUES
(1, 4, '2026-11-28 14:52:46.092', '2026-11-28 14:52:46.092'),
(2, 3, '2026-12-12 22:40:34.484', '2026-12-12 22:40:34.484');

-- --------------------------------------------------------

--
-- Table structure for table `cart_items`
--

CREATE TABLE `cart_items` (
  `id` int(11) NOT NULL,
  `cartId` int(11) NOT NULL,
  `productId` int(11) NOT NULL,
  `quantity` int(11) NOT NULL DEFAULT 1,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `cart_items`
--

INSERT INTO `cart_items` (`id`, `cartId`, `productId`, `quantity`, `createdAt`, `updatedAt`) VALUES
(5, 2, 1, 1, '2026-12-12 22:40:34.508', '2026-12-12 22:40:34.508');

-- --------------------------------------------------------

--
-- Table structure for table `categories`
--

CREATE TABLE `categories` (
  `id` int(11) NOT NULL,
  `name` varchar(100) NOT NULL,
  `slug` varchar(120) NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  `isActive` tinyint(1) NOT NULL DEFAULT 1,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `categories`
--

INSERT INTO `categories` (`id`, `name`, `slug`, `description`, `isActive`, `createdAt`, `updatedAt`) VALUES
(1, 'Sayuran', 'sayuran', 'Sayuran segar langsung dari kebun', 1, '2026-11-28 14:33:01.959', '2026-11-28 14:33:01.959'),
(2, 'Buah-buahan', 'buah-buahan', 'Buah segar musiman', 1, '2026-11-28 14:33:02.191', '2026-11-28 14:33:02.191'),
(3, 'Beras & Serealia', 'beras-serealia', 'Beras, jagung, dan serealia lain', 1, '2026-11-28 14:33:02.219', '2026-11-28 14:33:02.219'),
(4, 'Rempah & Bumbu', 'rempah-bumbu', 'Cabai, jahe, kunyit, dan bumbu dapur', 1, '2026-11-28 14:33:02.259', '2026-11-28 14:33:02.259'),
(5, 'Umbi-umbian', 'umbi-umbian', 'Singkong, ubi, kentang', 1, '2026-11-28 14:33:02.293', '2026-11-28 14:33:02.293'),
(6, 'Hasil Ternak & Telur', 'ternak-telur', 'Telur dan hasil ternak', 1, '2026-11-28 14:33:02.301', '2026-11-28 14:33:02.301');

-- --------------------------------------------------------

--
-- Table structure for table `commissions`
--

CREATE TABLE `commissions` (
  `id` int(11) NOT NULL,
  `sellerOrderId` int(11) NOT NULL,
  `farmerId` int(11) NOT NULL,
  `rate` decimal(5,2) NOT NULL,
  `amount` decimal(12,2) NOT NULL,
  `status` enum('PENDING','EARNED','CANCELLED') NOT NULL DEFAULT 'PENDING',
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `commissions`
--

INSERT INTO `commissions` (`id`, `sellerOrderId`, `farmerId`, `rate`, `amount`, `status`, `createdAt`, `updatedAt`) VALUES
(1, 1, 2, 5.00, 700.00, 'CANCELLED', '2026-11-30 10:03:36.640', '2026-11-30 10:05:51.204'),
(2, 2, 2, 5.00, 700.00, 'EARNED', '2026-12-01 00:02:15.417', '2026-12-02 07:11:11.297'),
(3, 3, 2, 5.00, 700.00, 'PENDING', '2026-12-12 01:02:32.214', '2026-12-12 01:02:32.214'),
(4, 4, 2, 5.00, 700.00, 'CANCELLED', '2026-12-12 22:29:58.992', '2026-12-14 12:03:13.039'),
(5, 5, 2, 5.00, 700.00, 'PENDING', '2026-12-14 12:15:31.184', '2026-12-14 12:15:31.184'),
(6, 6, 2, 5.00, 700.00, 'PENDING', '2026-12-14 12:24:59.738', '2026-12-14 12:24:59.738'),
(7, 7, 2, 5.00, 1400.00, 'PENDING', '2026-12-14 12:55:38.629', '2026-12-14 12:55:38.629');

-- --------------------------------------------------------

--
-- Table structure for table `farmer_profiles`
--

CREATE TABLE `farmer_profiles` (
  `id` int(11) NOT NULL,
  `userId` int(11) NOT NULL,
  `farmName` varchar(150) NOT NULL,
  `description` text DEFAULT NULL,
  `address` text DEFAULT NULL,
  `city` varchar(100) DEFAULT NULL,
  `province` varchar(100) DEFAULT NULL,
  `photoUrl` varchar(255) DEFAULT NULL,
  `verificationDocUrl` varchar(255) DEFAULT NULL,
  `verificationStatus` enum('PENDING','APPROVED','REJECTED') NOT NULL DEFAULT 'PENDING',
  `rejectionReason` varchar(255) DEFAULT NULL,
  `verifiedAt` datetime(3) DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL,
  `latitude` decimal(10,7) DEFAULT NULL,
  `longitude` decimal(10,7) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `farmer_profiles`
--

INSERT INTO `farmer_profiles` (`id`, `userId`, `farmName`, `description`, `address`, `city`, `province`, `photoUrl`, `verificationDocUrl`, `verificationStatus`, `rejectionReason`, `verifiedAt`, `createdAt`, `updatedAt`, `latitude`, `longitude`) VALUES
(1, 2, 'Kebun Sayur Berastagi', 'Petani sayuran dataran tinggi, hasil panen segar setiap hari.', NULL, 'Karo', 'Sumatera Utara', NULL, NULL, 'APPROVED', NULL, '2026-11-28 14:33:02.621', '2026-11-28 14:33:02.625', '2026-11-28 14:33:02.625', NULL, NULL),
(2, 5, 'Sayur bayam', NULL, NULL, NULL, NULL, NULL, NULL, 'APPROVED', NULL, '2026-11-29 00:16:32.466', '2026-11-28 14:55:59.680', '2026-11-29 00:16:32.470', NULL, NULL);

-- --------------------------------------------------------

--
-- Table structure for table `inventory_logs`
--

CREATE TABLE `inventory_logs` (
  `id` int(11) NOT NULL,
  `productId` int(11) NOT NULL,
  `type` enum('INITIAL','RESTOCK','ADJUSTMENT','SALE','CANCEL_RETURN') NOT NULL,
  `quantityChange` int(11) NOT NULL,
  `stockBefore` int(11) NOT NULL,
  `stockAfter` int(11) NOT NULL,
  `note` varchar(255) DEFAULT NULL,
  `createdById` int(11) DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `inventory_logs`
--

INSERT INTO `inventory_logs` (`id`, `productId`, `type`, `quantityChange`, `stockBefore`, `stockAfter`, `note`, `createdById`, `createdAt`) VALUES
(1, 1, 'INITIAL', 50, 0, 50, 'Stok awal', 5, '2026-11-30 10:01:12.575'),
(2, 1, 'SALE', -1, 50, 49, 'Pesanan INV-20261130-214E25', 4, '2026-11-30 10:03:36.619'),
(3, 1, 'CANCEL_RETURN', 1, 49, 50, 'Pembatalan INV-20261130-214E25', 4, '2026-11-30 10:05:51.198'),
(4, 1, 'SALE', -1, 50, 49, 'Pesanan INV-20261201-10A9B6', 4, '2026-12-01 00:02:15.396'),
(5, 1, 'SALE', -1, 49, 48, 'Pesanan INV-20261212-F6880B', 4, '2026-12-12 01:02:32.128'),
(6, 1, 'SALE', -1, 48, 47, 'Pesanan INV-20261213-A07F7C', 4, '2026-12-12 22:29:58.975'),
(7, 1, 'CANCEL_RETURN', 1, 47, 48, 'Kedaluwarsa INV-20261213-A07F7C', NULL, '2026-12-14 12:03:13.021'),
(8, 1, 'SALE', -1, 48, 47, 'Pesanan INV-20261214-E72312', 4, '2026-12-14 12:15:31.159'),
(9, 1, 'SALE', -1, 47, 46, 'Pesanan INV-20261214-37B801', 4, '2026-12-14 12:24:59.725'),
(10, 1, 'SALE', -2, 46, 44, 'Pesanan INV-20261214-8B6F67', 4, '2026-12-14 12:55:38.614');

-- --------------------------------------------------------

--
-- Table structure for table `notifications`
--

CREATE TABLE `notifications` (
  `id` int(11) NOT NULL,
  `userId` int(11) NOT NULL,
  `title` varchar(150) NOT NULL,
  `message` varchar(500) NOT NULL,
  `isRead` tinyint(1) NOT NULL DEFAULT 0,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `notifications`
--

INSERT INTO `notifications` (`id`, `userId`, `title`, `message`, `isRead`, `createdAt`) VALUES
(1, 5, 'Akun petani disetujui', 'Selamat! Akun petani Anda telah diverifikasi. Anda sudah dapat menambahkan produk.', 0, '2026-11-29 00:16:32.470'),
(2, 5, 'Produk disetujui', 'Produk \"Tomat\" telah disetujui dan tampil di katalog.', 0, '2026-11-30 10:01:33.646'),
(3, 5, 'Pesanan baru', 'Pesanan INV-20261130-214E25 masuk dan menunggu pembayaran pembeli.', 0, '2026-11-30 10:03:36.646'),
(4, 5, 'Pesanan dibatalkan', 'Pesanan INV-20261130-214E25 dibatalkan oleh pembeli.', 0, '2026-11-30 10:05:51.210'),
(5, 5, 'Pesanan baru', 'Pesanan INV-20261201-10A9B6 masuk dan menunggu pembayaran pembeli.', 0, '2026-12-01 00:02:15.423'),
(6, 1, 'Bukti pembayaran baru', 'Pesanan INV-20261201-10A9B6 menunggu verifikasi pembayaran.', 1, '2026-12-01 00:02:58.045'),
(7, 5, 'Pesanan dibayar', 'Pesanan INV-20261201-10A9B6 sudah dibayar dan siap diproses.', 0, '2026-12-01 00:03:31.054'),
(8, 4, 'Pembayaran diterima', 'Pembayaran pesanan INV-20261201-10A9B6 berhasil.', 0, '2026-12-01 00:03:31.061'),
(9, 4, 'Pesanan diproses', 'Pesanan INV-20261201-10A9B6 sedang dikemas oleh penjual.', 0, '2026-12-01 00:03:58.245'),
(10, 4, 'Pesanan dikirim', 'Pesanan INV-20261201-10A9B6 dikirim via SiCepat, resi 00047.', 0, '2026-12-02 07:09:20.973'),
(11, 5, 'Pesanan selesai', 'Pembeli mengonfirmasi penerimaan pesanan INV-20261201-10A9B6.', 0, '2026-12-02 07:11:11.306'),
(12, 5, 'Pesanan baru', 'Pesanan INV-20261212-F6880B masuk dan menunggu pembayaran pembeli.', 0, '2026-12-12 01:02:32.228'),
(13, 5, 'Pesanan dibayar', 'Pesanan INV-20261212-F6880B sudah dibayar dan siap diproses.', 0, '2026-12-12 01:02:40.004'),
(14, 4, 'Pembayaran diterima', 'Pembayaran pesanan INV-20261212-F6880B berhasil.', 0, '2026-12-12 01:02:40.006'),
(15, 5, 'Pesanan baru', 'Pesanan INV-20261213-A07F7C masuk dan menunggu pembayaran pembeli.', 0, '2026-12-12 22:29:58.995'),
(16, 5, 'Pesanan dibatalkan', 'Pesanan INV-20261213-A07F7C dibatalkan otomatis karena pembayaran kedaluwarsa.', 0, '2026-12-14 12:03:13.044'),
(17, 4, 'Pesanan kedaluwarsa', 'Pesanan INV-20261213-A07F7C dibatalkan karena batas waktu pembayaran terlewati.', 0, '2026-12-14 12:03:13.046'),
(18, 5, 'Pesanan baru', 'Pesanan INV-20261214-E72312 masuk dan menunggu pembayaran pembeli.', 0, '2026-12-14 12:15:31.192'),
(19, 5, 'Pesanan baru', 'Pesanan INV-20261214-37B801 masuk dan menunggu pembayaran pembeli.', 0, '2026-12-14 12:24:59.741'),
(20, 5, 'Pesanan baru', 'Pesanan INV-20261214-8B6F67 masuk dan menunggu pembayaran pembeli.', 0, '2026-12-14 12:55:38.632');

-- --------------------------------------------------------

--
-- Table structure for table `orders`
--

CREATE TABLE `orders` (
  `id` int(11) NOT NULL,
  `invoiceNumber` varchar(40) NOT NULL,
  `buyerId` int(11) NOT NULL,
  `addressId` int(11) DEFAULT NULL,
  `recipientName` varchar(100) NOT NULL,
  `recipientPhone` varchar(20) NOT NULL,
  `shippingAddress` text NOT NULL,
  `city` varchar(100) NOT NULL,
  `province` varchar(100) NOT NULL,
  `postalCode` varchar(10) NOT NULL,
  `subtotal` decimal(14,2) NOT NULL,
  `shippingCost` decimal(12,2) NOT NULL DEFAULT 0.00,
  `totalAmount` decimal(14,2) NOT NULL,
  `status` enum('PENDING_PAYMENT','PAID','PROCESSING','SHIPPED','COMPLETED','CANCELLED') NOT NULL DEFAULT 'PENDING_PAYMENT',
  `notes` varchar(255) DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL,
  `latitude` decimal(10,7) DEFAULT NULL,
  `longitude` decimal(10,7) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `orders`
--

INSERT INTO `orders` (`id`, `invoiceNumber`, `buyerId`, `addressId`, `recipientName`, `recipientPhone`, `shippingAddress`, `city`, `province`, `postalCode`, `subtotal`, `shippingCost`, `totalAmount`, `status`, `notes`, `createdAt`, `updatedAt`, `latitude`, `longitude`) VALUES
(1, 'INV-20261130-214E25', 4, 1, 'aji', '082161897465', 'Jl. Benteng Gg Kenanga', 'Medan', 'Sumatera Utara', '20373', 14000.00, 10000.00, 24000.00, 'CANCELLED', NULL, '2026-11-30 10:03:36.626', '2026-11-30 10:05:51.188', NULL, NULL),
(2, 'INV-20261201-10A9B6', 4, 1, 'aji', '082161897465', 'Jl. Benteng Gg Kenanga', 'Medan', 'Sumatera Utara', '20373', 14000.00, 10000.00, 24000.00, 'COMPLETED', NULL, '2026-12-01 00:02:15.402', '2026-12-02 07:11:11.299', NULL, NULL),
(3, 'INV-20261212-F6880B', 4, 1, 'aji', '082161897465', 'Jl. Benteng Gg Kenanga', 'Medan', 'Sumatera Utara', '20373', 14000.00, 10000.00, 24000.00, 'PAID', NULL, '2026-12-12 01:02:32.170', '2026-12-12 01:02:39.999', NULL, NULL),
(4, 'INV-20261213-A07F7C', 4, 1, 'aji', '082161897465', 'Jl. Benteng Gg Kenanga', 'Medan', 'Sumatera Utara', '20373', 14000.00, 10000.00, 24000.00, 'CANCELLED', NULL, '2026-12-12 22:29:58.981', '2026-12-14 12:03:12.991', NULL, NULL),
(5, 'INV-20261214-E72312', 4, 1, 'aji', '082161897465', 'Jl. Benteng Gg Kenanga', 'Kabupaten Deli Serdang', 'Sumatera Utara', '20116', 14000.00, 10000.00, 24000.00, 'PENDING_PAYMENT', NULL, '2026-12-14 12:15:31.167', '2026-12-14 12:15:31.167', 3.6323310, 98.6633366),
(6, 'INV-20261214-37B801', 4, 1, 'aji', '082161897465', 'Jl. Benteng Gg Kenanga', 'Kabupaten Deli Serdang', 'Sumatera Utara', '20116', 14000.00, 10000.00, 24000.00, 'PENDING_PAYMENT', NULL, '2026-12-14 12:24:59.730', '2026-12-14 12:24:59.730', 3.6323310, 98.6633366),
(7, 'INV-20261214-8B6F67', 4, 1, 'aji', '082161897465', 'Jl. Benteng Gg Kenanga', 'Kabupaten Deli Serdang', 'Sumatera Utara', '20116', 28000.00, 10000.00, 38000.00, 'PENDING_PAYMENT', NULL, '2026-12-14 12:55:38.619', '2026-12-14 12:55:38.619', 3.6323310, 98.6633366);

-- --------------------------------------------------------

--
-- Table structure for table `order_items`
--

CREATE TABLE `order_items` (
  `id` int(11) NOT NULL,
  `sellerOrderId` int(11) NOT NULL,
  `productId` int(11) NOT NULL,
  `productName` varchar(150) NOT NULL,
  `unit` enum('KG','GRAM','ONS','LITER','ML','IKAT','BUAH','BUTIR','PACK') NOT NULL,
  `price` decimal(12,2) NOT NULL,
  `quantity` int(11) NOT NULL,
  `subtotal` decimal(14,2) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `order_items`
--

INSERT INTO `order_items` (`id`, `sellerOrderId`, `productId`, `productName`, `unit`, `price`, `quantity`, `subtotal`) VALUES
(1, 1, 1, 'Tomat', 'KG', 14000.00, 1, 14000.00),
(2, 2, 1, 'Tomat', 'KG', 14000.00, 1, 14000.00),
(3, 3, 1, 'Tomat', 'KG', 14000.00, 1, 14000.00),
(4, 4, 1, 'Tomat', 'KG', 14000.00, 1, 14000.00),
(5, 5, 1, 'Tomat', 'KG', 14000.00, 1, 14000.00),
(6, 6, 1, 'Tomat', 'KG', 14000.00, 1, 14000.00),
(7, 7, 1, 'Tomat', 'KG', 14000.00, 2, 28000.00);

-- --------------------------------------------------------

--
-- Table structure for table `payments`
--

CREATE TABLE `payments` (
  `id` int(11) NOT NULL,
  `orderId` int(11) NOT NULL,
  `method` enum('SIMULATION','BANK_TRANSFER','EWALLET','QRIS','GATEWAY') NOT NULL DEFAULT 'SIMULATION',
  `status` enum('PENDING','WAITING_CONFIRMATION','PAID','FAILED','EXPIRED','REFUNDED') NOT NULL DEFAULT 'PENDING',
  `amount` decimal(14,2) NOT NULL,
  `proofUrl` varchar(255) DEFAULT NULL,
  `gatewayRef` varchar(100) DEFAULT NULL,
  `gatewayPayload` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`gatewayPayload`)),
  `paidAt` datetime(3) DEFAULT NULL,
  `expiredAt` datetime(3) DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL,
  `channel` varchar(30) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `payments`
--

INSERT INTO `payments` (`id`, `orderId`, `method`, `status`, `amount`, `proofUrl`, `gatewayRef`, `gatewayPayload`, `paidAt`, `expiredAt`, `createdAt`, `updatedAt`, `channel`) VALUES
(1, 2, 'BANK_TRANSFER', 'PAID', 24000.00, '1f88200306b58b8717cd23b761df9c9a.jpg', NULL, '{\"reviewedBy\":1}', '2026-12-01 00:03:31.061', '2026-12-02 00:02:15.402', '2026-12-01 00:02:21.578', '2026-12-01 00:03:31.062', NULL),
(2, 3, 'SIMULATION', 'PAID', 24000.00, NULL, 'SIM-9BD8742D', '{\"simulated\":true}', '2026-12-12 01:02:40.006', NULL, '2026-12-12 01:02:40.007', '2026-12-12 01:02:40.007', NULL),
(3, 4, 'BANK_TRANSFER', 'EXPIRED', 24000.00, NULL, NULL, NULL, NULL, '2026-12-13 22:29:58.981', '2026-12-12 22:30:02.402', '2026-12-14 12:03:13.041', NULL),
(4, 5, 'QRIS', 'PENDING', 24000.00, NULL, NULL, '{\"destination\":{\"label\":\"QRIS\",\"imageUrl\":\"/uploads/qris/4f779357ceb740f0412db7f442dab18b.jpg\",\"merchantName\":\"Dana - Ariyansyah\"}}', NULL, '2026-12-15 12:15:31.167', '2026-12-14 12:15:35.404', '2026-12-14 12:15:35.404', 'QRIS'),
(5, 6, 'QRIS', 'PENDING', 24000.00, NULL, NULL, '{\"destination\":{\"label\":\"QRIS\",\"imageUrl\":\"/uploads/qris/6cd7ea3dc8ea218b44c5656a8db06780.jpg\",\"merchantName\":\"Dana - Ariyansyah\"}}', NULL, '2026-12-15 12:24:59.730', '2026-12-14 12:25:02.218', '2026-12-14 12:25:02.218', 'QRIS'),
(6, 7, 'QRIS', 'PENDING', 38000.00, NULL, NULL, '{\"destination\":{\"label\":\"QRIS\",\"imageUrl\":\"/uploads/qris/02874fbc9190d64cb2bea85fba22b199.png\",\"merchantName\":\"IF-E SR, SERVIS ELEKTRONIK\",\"qrisPayload\":\"00020101021226610014COM.GO-JEK.WWW01189360091438192921500210G8192921500303UMI51440014ID.CO.QRIS.WWW0215ID10254435774950303UMI5204762953033605405380005802ID5925IF-E-SR, Servis Elektroni6005MEDAN61052012862140703A0111036216304533B\"}}', NULL, '2026-12-15 12:55:38.619', '2026-12-14 12:55:42.856', '2026-12-14 12:55:42.856', 'QRIS');

-- --------------------------------------------------------

--
-- Table structure for table `products`
--

CREATE TABLE `products` (
  `id` int(11) NOT NULL,
  `farmerId` int(11) NOT NULL,
  `categoryId` int(11) NOT NULL,
  `name` varchar(150) NOT NULL,
  `slug` varchar(180) NOT NULL,
  `description` text DEFAULT NULL,
  `price` decimal(12,2) NOT NULL,
  `stock` int(11) NOT NULL DEFAULT 0,
  `minStock` int(11) NOT NULL DEFAULT 5,
  `unit` enum('KG','GRAM','ONS','LITER','ML','IKAT','BUAH','BUTIR','PACK') NOT NULL DEFAULT 'KG',
  `location` varchar(150) DEFAULT NULL,
  `harvestDate` date DEFAULT NULL,
  `status` enum('PENDING_REVIEW','ACTIVE','INACTIVE','REJECTED') NOT NULL DEFAULT 'PENDING_REVIEW',
  `avgRating` decimal(3,2) NOT NULL DEFAULT 0.00,
  `reviewCount` int(11) NOT NULL DEFAULT 0,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL,
  `rejectionReason` varchar(255) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `products`
--

INSERT INTO `products` (`id`, `farmerId`, `categoryId`, `name`, `slug`, `description`, `price`, `stock`, `minStock`, `unit`, `location`, `harvestDate`, `status`, `avgRating`, `reviewCount`, `createdAt`, `updatedAt`, `rejectionReason`) VALUES
(1, 2, 1, 'Tomat', 'tomat-mx33llqx5uq', NULL, 14000.00, 44, 5, 'KG', 'Medan', NULL, 'ACTIVE', 5.00, 1, '2026-11-30 10:01:12.546', '2026-12-14 12:55:38.608', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `product_images`
--

CREATE TABLE `product_images` (
  `id` int(11) NOT NULL,
  `productId` int(11) NOT NULL,
  `url` varchar(255) NOT NULL,
  `isPrimary` tinyint(1) NOT NULL DEFAULT 0,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `product_images`
--

INSERT INTO `product_images` (`id`, `productId`, `url`, `isPrimary`, `createdAt`) VALUES
(1, 1, '/uploads/products/1729c16f9cdc9e2cbf912e16efd91ece.jpg', 1, '2026-11-30 10:01:12.546');

-- --------------------------------------------------------

--
-- Table structure for table `reviews`
--

CREATE TABLE `reviews` (
  `id` int(11) NOT NULL,
  `productId` int(11) NOT NULL,
  `buyerId` int(11) NOT NULL,
  `orderItemId` int(11) NOT NULL,
  `rating` int(11) NOT NULL,
  `comment` text DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `reviews`
--

INSERT INTO `reviews` (`id`, `productId`, `buyerId`, `orderItemId`, `rating`, `comment`, `createdAt`, `updatedAt`) VALUES
(1, 1, 4, 2, 5, 'bagus', '2026-12-02 07:13:33.692', '2026-12-02 07:13:33.692');

-- --------------------------------------------------------

--
-- Table structure for table `seller_orders`
--

CREATE TABLE `seller_orders` (
  `id` int(11) NOT NULL,
  `orderId` int(11) NOT NULL,
  `farmerId` int(11) NOT NULL,
  `subtotal` decimal(14,2) NOT NULL,
  `shippingCost` decimal(12,2) NOT NULL DEFAULT 0.00,
  `commissionAmount` decimal(12,2) NOT NULL DEFAULT 0.00,
  `netAmount` decimal(14,2) NOT NULL,
  `status` enum('PENDING','PROCESSING','SHIPPED','DELIVERED','COMPLETED','CANCELLED') NOT NULL DEFAULT 'PENDING',
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL,
  `distanceKm` decimal(7,2) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `seller_orders`
--

INSERT INTO `seller_orders` (`id`, `orderId`, `farmerId`, `subtotal`, `shippingCost`, `commissionAmount`, `netAmount`, `status`, `createdAt`, `updatedAt`, `distanceKm`) VALUES
(1, 1, 2, 14000.00, 10000.00, 700.00, 13300.00, 'CANCELLED', '2026-11-30 10:03:36.626', '2026-11-30 10:05:51.202', NULL),
(2, 2, 2, 14000.00, 10000.00, 700.00, 13300.00, 'COMPLETED', '2026-12-01 00:02:15.402', '2026-12-02 07:11:11.291', NULL),
(3, 3, 2, 14000.00, 10000.00, 700.00, 13300.00, 'PENDING', '2026-12-12 01:02:32.170', '2026-12-12 01:02:32.170', NULL),
(4, 4, 2, 14000.00, 10000.00, 700.00, 13300.00, 'CANCELLED', '2026-12-12 22:29:58.981', '2026-12-14 12:03:13.038', NULL),
(5, 5, 2, 14000.00, 10000.00, 700.00, 13300.00, 'PENDING', '2026-12-14 12:15:31.167', '2026-12-14 12:15:31.167', NULL),
(6, 6, 2, 14000.00, 10000.00, 700.00, 13300.00, 'PENDING', '2026-12-14 12:24:59.730', '2026-12-14 12:24:59.730', NULL),
(7, 7, 2, 28000.00, 10000.00, 1400.00, 26600.00, 'PENDING', '2026-12-14 12:55:38.619', '2026-12-14 12:55:38.619', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `shipments`
--

CREATE TABLE `shipments` (
  `id` int(11) NOT NULL,
  `sellerOrderId` int(11) NOT NULL,
  `courier` varchar(50) DEFAULT NULL,
  `trackingNumber` varchar(80) DEFAULT NULL,
  `status` enum('PENDING','PACKED','SHIPPED','IN_TRANSIT','DELIVERED','RETURNED') NOT NULL DEFAULT 'PENDING',
  `shippedAt` datetime(3) DEFAULT NULL,
  `deliveredAt` datetime(3) DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `shipments`
--

INSERT INTO `shipments` (`id`, `sellerOrderId`, `courier`, `trackingNumber`, `status`, `shippedAt`, `deliveredAt`, `createdAt`, `updatedAt`) VALUES
(1, 2, 'SiCepat', '00047', 'DELIVERED', '2026-12-02 07:09:20.956', '2026-12-02 07:11:11.292', '2026-12-01 00:03:58.229', '2026-12-02 07:11:11.293');

-- --------------------------------------------------------

--
-- Table structure for table `shipment_logs`
--

CREATE TABLE `shipment_logs` (
  `id` int(11) NOT NULL,
  `shipmentId` int(11) NOT NULL,
  `status` enum('PENDING','PACKED','SHIPPED','IN_TRANSIT','DELIVERED','RETURNED') NOT NULL,
  `note` varchar(255) DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `shipment_logs`
--

INSERT INTO `shipment_logs` (`id`, `shipmentId`, `status`, `note`, `createdAt`) VALUES
(1, 1, 'PACKED', 'Pesanan sedang dikemas oleh penjual', '2026-12-01 00:03:58.235'),
(2, 1, 'SHIPPED', 'Dikirim via SiCepat (resi 00047)', '2026-12-02 07:09:20.965'),
(3, 1, 'IN_TRANSIT', 'Paket dalam perjalanan', '2026-12-02 07:09:32.001'),
(4, 1, 'DELIVERED', 'Diterima oleh pembeli', '2026-12-02 07:11:11.296');

-- --------------------------------------------------------

--
-- Table structure for table `site_settings`
--

CREATE TABLE `site_settings` (
  `key` varchar(80) NOT NULL,
  `value` text NOT NULL,
  `updatedAt` datetime(3) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `site_settings`
--

INSERT INTO `site_settings` (`key`, `value`, `updatedAt`) VALUES
('bank_account_name', 'TaniMarket (contoh)', '2026-12-14 12:55:11.883'),
('bank_account_number', '1855135596', '2026-12-14 12:55:11.883'),
('bank_name', 'Bank Nasional Indonesia', '2026-12-14 12:55:11.883'),
('bank2_account_name', '', '2026-12-14 12:55:11.883'),
('bank2_account_number', '', '2026-12-14 12:55:11.883'),
('bank2_name', '', '2026-12-14 12:55:11.883'),
('commission_rate', '5', '2026-12-14 12:55:11.883'),
('ewallet_account_name', '', '2026-12-14 12:55:11.883'),
('ewallet_dana_number', '', '2026-12-14 12:55:11.883'),
('ewallet_gopay_number', '', '2026-12-14 12:55:11.883'),
('ewallet_ovo_number', '', '2026-12-14 12:55:11.883'),
('ewallet_shopeepay_number', '', '2026-12-14 12:55:11.883'),
('payment_expiry_hours', '24', '2026-12-14 12:55:11.883'),
('qris_image_url', '/uploads/qris/02874fbc9190d64cb2bea85fba22b199.png', '2026-12-14 12:54:32.994'),
('qris_merchant_name', 'IF-E SR, SERVIS ELEKTRONIK', '2026-12-14 12:55:11.883'),
('qris_static_payload', '00020101021126610014COM.GO-JEK.WWW01189360091438192921500210G8192921500303UMI51440014ID.CO.QRIS.WWW0215ID10254435774950303UMI5204762953033605802ID5925IF-E-SR, Servis Elektroni6005MEDAN61052012862140703A0111036216304DC71', '2026-12-14 12:55:11.883'),
('shipping_base_fee', '8000', '2026-12-14 12:55:11.883'),
('shipping_base_km', '3', '2026-12-14 12:55:11.883'),
('shipping_flat_per_seller', '10000', '2026-12-14 12:55:11.883'),
('shipping_max_km', '100', '2026-12-14 12:55:11.883'),
('shipping_per_km', '2000', '2026-12-14 12:55:11.883'),
('shipping_road_factor', '1.3', '2026-12-14 12:55:11.883'),
('site_name', 'TaniConnect', '2026-11-28 14:33:02.307'),
('site_tagline', 'Connecting Farmers to Consumers', '2026-11-28 14:33:02.319');

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id` int(11) NOT NULL,
  `name` varchar(100) NOT NULL,
  `email` varchar(150) NOT NULL,
  `passwordHash` varchar(255) NOT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `role` enum('ADMIN','FARMER','BUYER') NOT NULL DEFAULT 'BUYER',
  `isActive` tinyint(1) NOT NULL DEFAULT 1,
  `createdAt` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updatedAt` datetime(3) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `name`, `email`, `passwordHash`, `phone`, `role`, `isActive`, `createdAt`, `updatedAt`) VALUES
(1, 'Administrator', 'admin@taniconnect.test', '$2a$10$rfuu7Bxs.mUAVNyq5QOb1u18DerZQ3vaUOSQ1NVDLBjmA3K0o/1mS', '081200000001', 'ADMIN', 1, '2026-11-28 14:33:02.490', '2026-11-29 00:15:36.387'),
(2, 'Pak Budi Santoso', 'petani@taniconnect.test', '$2a$10$Y4XPtOV5HWuRClpwB3OD8O59PrldizeMlTXUzivqAePNoG6vtlEmi', '081200000002', 'FARMER', 1, '2026-11-28 14:33:02.617', '2026-11-28 14:33:02.617'),
(3, 'Siti Rahmawati', 'pembeli@taniconnect.test', '$2a$10$0uZ.De1mDKkhQNHmxvH.q.Z835y.5sxp8ISVc4PSQnDCRaOKEAJVy', '081200000003', 'BUYER', 1, '2026-11-28 14:33:02.731', '2026-11-28 14:33:02.731'),
(4, 'aji', 'budiasri16februari@gmail.com', '$2a$10$tHHIg4j/1YNACaEhD0y/IO7NTYU5Fxr4aBID3Yxi6xwYxWR268s.u', '082161897465', 'BUYER', 1, '2026-11-28 14:52:46.092', '2026-11-28 14:52:46.092'),
(5, 'raihan', 'aji03@gmail.com', '$2a$10$SCZNeao6xE23d7zvr7JsDuaRfXvy3z/7n1ZjDLh7zt5XA2CDoUc1W', '082161897465', 'FARMER', 1, '2026-11-28 14:55:59.680', '2026-11-28 14:55:59.680');

-- --------------------------------------------------------

--
-- Table structure for table `_prisma_migrations`
--

CREATE TABLE `_prisma_migrations` (
  `id` varchar(36) NOT NULL,
  `checksum` varchar(64) NOT NULL,
  `finished_at` datetime(3) DEFAULT NULL,
  `migration_name` varchar(255) NOT NULL,
  `logs` text DEFAULT NULL,
  `rolled_back_at` datetime(3) DEFAULT NULL,
  `started_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `applied_steps_count` int(10) UNSIGNED NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `_prisma_migrations`
--

INSERT INTO `_prisma_migrations` (`id`, `checksum`, `finished_at`, `migration_name`, `logs`, `rolled_back_at`, `started_at`, `applied_steps_count`) VALUES
('12b4642a-7741-4ece-a41f-087883b390e3', 'b371aa798112ec0773ff33cbb0dd615e4a8f26a68544c1cfc10bd8f41dfa4650', '2026-11-28 14:31:46.616', '20261128143142_init', NULL, NULL, '2026-11-28 14:31:42.262', 1),
('42a3946c-f0de-4e77-a43e-12417600fb64', '4ad5eb9a283fdca78905c5aef9f2b3f63f24f4e9c9756bb207f409935b12898b', '2026-12-12 22:38:55.267', '20261212000000_maps_shipping_payments', NULL, NULL, '2026-12-12 22:38:54.906', 1),
('9fe45bb9-0e6e-4272-9e40-043aaace44a1', '6f6c95f2aeb1822fa7ec66d520116d3ceb3787dda8df424c5da80af0365db89b', '2026-11-29 07:54:42.686', '20261129075442_product_rejection_reason', NULL, NULL, '2026-11-29 07:54:42.621', 1);

--
-- Indexes for dumped tables
--

--
-- Indexes for table `addresses`
--
ALTER TABLE `addresses`
  ADD PRIMARY KEY (`id`),
  ADD KEY `addresses_userId_idx` (`userId`);

--
-- Indexes for table `carts`
--
ALTER TABLE `carts`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `carts_userId_key` (`userId`);

--
-- Indexes for table `cart_items`
--
ALTER TABLE `cart_items`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `cart_items_cartId_productId_key` (`cartId`,`productId`),
  ADD KEY `cart_items_productId_fkey` (`productId`);

--
-- Indexes for table `categories`
--
ALTER TABLE `categories`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `categories_name_key` (`name`),
  ADD UNIQUE KEY `categories_slug_key` (`slug`);

--
-- Indexes for table `commissions`
--
ALTER TABLE `commissions`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `commissions_sellerOrderId_key` (`sellerOrderId`),
  ADD KEY `commissions_farmerId_idx` (`farmerId`);

--
-- Indexes for table `farmer_profiles`
--
ALTER TABLE `farmer_profiles`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `farmer_profiles_userId_key` (`userId`),
  ADD KEY `farmer_profiles_verificationStatus_idx` (`verificationStatus`);

--
-- Indexes for table `inventory_logs`
--
ALTER TABLE `inventory_logs`
  ADD PRIMARY KEY (`id`),
  ADD KEY `inventory_logs_productId_createdAt_idx` (`productId`,`createdAt`),
  ADD KEY `inventory_logs_createdById_fkey` (`createdById`);

--
-- Indexes for table `notifications`
--
ALTER TABLE `notifications`
  ADD PRIMARY KEY (`id`),
  ADD KEY `notifications_userId_isRead_idx` (`userId`,`isRead`);

--
-- Indexes for table `orders`
--
ALTER TABLE `orders`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `orders_invoiceNumber_key` (`invoiceNumber`),
  ADD KEY `orders_buyerId_idx` (`buyerId`),
  ADD KEY `orders_status_idx` (`status`),
  ADD KEY `orders_createdAt_idx` (`createdAt`),
  ADD KEY `orders_addressId_fkey` (`addressId`);

--
-- Indexes for table `order_items`
--
ALTER TABLE `order_items`
  ADD PRIMARY KEY (`id`),
  ADD KEY `order_items_sellerOrderId_idx` (`sellerOrderId`),
  ADD KEY `order_items_productId_idx` (`productId`);

--
-- Indexes for table `payments`
--
ALTER TABLE `payments`
  ADD PRIMARY KEY (`id`),
  ADD KEY `payments_orderId_idx` (`orderId`),
  ADD KEY `payments_status_idx` (`status`);

--
-- Indexes for table `products`
--
ALTER TABLE `products`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `products_slug_key` (`slug`),
  ADD KEY `products_farmerId_idx` (`farmerId`),
  ADD KEY `products_categoryId_idx` (`categoryId`),
  ADD KEY `products_status_idx` (`status`),
  ADD KEY `products_name_idx` (`name`);

--
-- Indexes for table `product_images`
--
ALTER TABLE `product_images`
  ADD PRIMARY KEY (`id`),
  ADD KEY `product_images_productId_idx` (`productId`);

--
-- Indexes for table `reviews`
--
ALTER TABLE `reviews`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `reviews_orderItemId_key` (`orderItemId`),
  ADD KEY `reviews_productId_idx` (`productId`),
  ADD KEY `reviews_buyerId_idx` (`buyerId`);

--
-- Indexes for table `seller_orders`
--
ALTER TABLE `seller_orders`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `seller_orders_orderId_farmerId_key` (`orderId`,`farmerId`),
  ADD KEY `seller_orders_farmerId_status_idx` (`farmerId`,`status`);

--
-- Indexes for table `shipments`
--
ALTER TABLE `shipments`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `shipments_sellerOrderId_key` (`sellerOrderId`);

--
-- Indexes for table `shipment_logs`
--
ALTER TABLE `shipment_logs`
  ADD PRIMARY KEY (`id`),
  ADD KEY `shipment_logs_shipmentId_idx` (`shipmentId`);

--
-- Indexes for table `site_settings`
--
ALTER TABLE `site_settings`
  ADD PRIMARY KEY (`key`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `users_email_key` (`email`),
  ADD KEY `users_role_idx` (`role`);

--
-- Indexes for table `_prisma_migrations`
--
ALTER TABLE `_prisma_migrations`
  ADD PRIMARY KEY (`id`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `addresses`
--
ALTER TABLE `addresses`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `carts`
--
ALTER TABLE `carts`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `cart_items`
--
ALTER TABLE `cart_items`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=9;

--
-- AUTO_INCREMENT for table `categories`
--
ALTER TABLE `categories`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT for table `commissions`
--
ALTER TABLE `commissions`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=8;

--
-- AUTO_INCREMENT for table `farmer_profiles`
--
ALTER TABLE `farmer_profiles`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `inventory_logs`
--
ALTER TABLE `inventory_logs`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;

--
-- AUTO_INCREMENT for table `notifications`
--
ALTER TABLE `notifications`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=21;

--
-- AUTO_INCREMENT for table `orders`
--
ALTER TABLE `orders`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=8;

--
-- AUTO_INCREMENT for table `order_items`
--
ALTER TABLE `order_items`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=8;

--
-- AUTO_INCREMENT for table `payments`
--
ALTER TABLE `payments`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT for table `products`
--
ALTER TABLE `products`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `product_images`
--
ALTER TABLE `product_images`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `reviews`
--
ALTER TABLE `reviews`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `seller_orders`
--
ALTER TABLE `seller_orders`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=8;

--
-- AUTO_INCREMENT for table `shipments`
--
ALTER TABLE `shipments`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `shipment_logs`
--
ALTER TABLE `shipment_logs`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `addresses`
--
ALTER TABLE `addresses`
  ADD CONSTRAINT `addresses_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `carts`
--
ALTER TABLE `carts`
  ADD CONSTRAINT `carts_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `cart_items`
--
ALTER TABLE `cart_items`
  ADD CONSTRAINT `cart_items_cartId_fkey` FOREIGN KEY (`cartId`) REFERENCES `carts` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `cart_items_productId_fkey` FOREIGN KEY (`productId`) REFERENCES `products` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `commissions`
--
ALTER TABLE `commissions`
  ADD CONSTRAINT `commissions_farmerId_fkey` FOREIGN KEY (`farmerId`) REFERENCES `farmer_profiles` (`id`) ON UPDATE CASCADE,
  ADD CONSTRAINT `commissions_sellerOrderId_fkey` FOREIGN KEY (`sellerOrderId`) REFERENCES `seller_orders` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `farmer_profiles`
--
ALTER TABLE `farmer_profiles`
  ADD CONSTRAINT `farmer_profiles_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `inventory_logs`
--
ALTER TABLE `inventory_logs`
  ADD CONSTRAINT `inventory_logs_createdById_fkey` FOREIGN KEY (`createdById`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `inventory_logs_productId_fkey` FOREIGN KEY (`productId`) REFERENCES `products` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `notifications`
--
ALTER TABLE `notifications`
  ADD CONSTRAINT `notifications_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `orders`
--
ALTER TABLE `orders`
  ADD CONSTRAINT `orders_addressId_fkey` FOREIGN KEY (`addressId`) REFERENCES `addresses` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `orders_buyerId_fkey` FOREIGN KEY (`buyerId`) REFERENCES `users` (`id`) ON UPDATE CASCADE;

--
-- Constraints for table `order_items`
--
ALTER TABLE `order_items`
  ADD CONSTRAINT `order_items_productId_fkey` FOREIGN KEY (`productId`) REFERENCES `products` (`id`) ON UPDATE CASCADE,
  ADD CONSTRAINT `order_items_sellerOrderId_fkey` FOREIGN KEY (`sellerOrderId`) REFERENCES `seller_orders` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `payments`
--
ALTER TABLE `payments`
  ADD CONSTRAINT `payments_orderId_fkey` FOREIGN KEY (`orderId`) REFERENCES `orders` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `products`
--
ALTER TABLE `products`
  ADD CONSTRAINT `products_categoryId_fkey` FOREIGN KEY (`categoryId`) REFERENCES `categories` (`id`) ON UPDATE CASCADE,
  ADD CONSTRAINT `products_farmerId_fkey` FOREIGN KEY (`farmerId`) REFERENCES `farmer_profiles` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `product_images`
--
ALTER TABLE `product_images`
  ADD CONSTRAINT `product_images_productId_fkey` FOREIGN KEY (`productId`) REFERENCES `products` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `reviews`
--
ALTER TABLE `reviews`
  ADD CONSTRAINT `reviews_buyerId_fkey` FOREIGN KEY (`buyerId`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `reviews_orderItemId_fkey` FOREIGN KEY (`orderItemId`) REFERENCES `order_items` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `reviews_productId_fkey` FOREIGN KEY (`productId`) REFERENCES `products` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `seller_orders`
--
ALTER TABLE `seller_orders`
  ADD CONSTRAINT `seller_orders_farmerId_fkey` FOREIGN KEY (`farmerId`) REFERENCES `farmer_profiles` (`id`) ON UPDATE CASCADE,
  ADD CONSTRAINT `seller_orders_orderId_fkey` FOREIGN KEY (`orderId`) REFERENCES `orders` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `shipments`
--
ALTER TABLE `shipments`
  ADD CONSTRAINT `shipments_sellerOrderId_fkey` FOREIGN KEY (`sellerOrderId`) REFERENCES `seller_orders` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;

--
-- Constraints for table `shipment_logs`
--
ALTER TABLE `shipment_logs`
  ADD CONSTRAINT `shipment_logs_shipmentId_fkey` FOREIGN KEY (`shipmentId`) REFERENCES `shipments` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
