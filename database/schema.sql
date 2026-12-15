-- ============================================================================
-- SKEMA DATABASE MYSQL - APLIKASI GASNIAGA (DISTRIBUSI GAS & LABA RUGI)
-- ============================================================================
-- Cara penggunaan di VPS MySQL / MariaDB / phpMyAdmin:
-- mysql -u username_mysql -p < database/schema.sql
-- ============================================================================

SET NAMES utf8mb4;

CREATE DATABASE IF NOT EXISTS gasniaga
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE gasniaga;

-- 1. Profil & Pengaturan Usaha
CREATE TABLE IF NOT EXISTS app_settings (
  id INT PRIMARY KEY DEFAULT 1,
  business_name VARCHAR(160) NOT NULL DEFAULT 'Agen Gas Berkah Mandiri',
  owner_name VARCHAR(120) NOT NULL DEFAULT 'Pemilik Agen',
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Master Produk Gas Pertamina & Stok Tabung
CREATE TABLE IF NOT EXISTS gas_products (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  subtitle VARCHAR(180) NOT NULL DEFAULT '',
  weight_kg DECIMAL(6,2) NOT NULL DEFAULT 3.00,
  color_hex VARCHAR(16) NOT NULL DEFAULT '#10B981',
  stock INT NOT NULL DEFAULT 0,
  min_stock INT NOT NULL DEFAULT 10,
  cost_price BIGINT NOT NULL DEFAULT 0 COMMENT 'HPP rata-rata / modal beli dari Pertamina',
  sell_price BIGINT NOT NULL DEFAULT 0 COMMENT 'Harga jual default ke lapak-lapak',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Daftar Pelanggan Lapak / Warung / Pangkalan
CREATE TABLE IF NOT EXISTS lapak_customers (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  owner_name VARCHAR(120) NOT NULL DEFAULT '',
  phone VARCHAR(40) NOT NULL DEFAULT '',
  area VARCHAR(120) NOT NULL DEFAULT '',
  address TEXT NULL,
  notes TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_lapak_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Transaksi Belanja Gas dari Pertamina / SPPBE
CREATE TABLE IF NOT EXISTS pertamina_purchases (
  id VARCHAR(64) PRIMARY KEY,
  purchase_date DATE NOT NULL,
  invoice_no VARCHAR(80) NOT NULL,
  supplier VARCHAR(180) NOT NULL,
  product_id VARCHAR(64) NOT NULL,
  product_name VARCHAR(120) NOT NULL,
  quantity INT NOT NULL,
  unit_cost BIGINT NOT NULL,
  transport_fee BIGINT NOT NULL DEFAULT 0,
  total_amount BIGINT NOT NULL,
  payment_method ENUM('Tunai', 'Transfer', 'Tempo') NOT NULL DEFAULT 'Transfer',
  notes TEXT NULL,
  created_at DATE NOT NULL,
  INDEX idx_purchases_date (purchase_date),
  INDEX idx_purchases_product (product_id),
  CONSTRAINT fk_purchases_product
    FOREIGN KEY (product_id) REFERENCES gas_products(id)
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Header Faktur Penjualan ke Lapak-Lapak
CREATE TABLE IF NOT EXISTS sales_transactions (
  id VARCHAR(64) PRIMARY KEY,
  sale_date DATE NOT NULL,
  invoice_no VARCHAR(80) NOT NULL,
  lapak_id VARCHAR(64) NOT NULL,
  lapak_name VARCHAR(150) NOT NULL,
  subtotal BIGINT NOT NULL,
  discount BIGINT NOT NULL DEFAULT 0,
  total_amount BIGINT NOT NULL,
  total_cost BIGINT NOT NULL COMMENT 'Total HPP tabung yang terjual',
  gross_profit BIGINT NOT NULL COMMENT 'total_amount - total_cost',
  paid_amount BIGINT NOT NULL DEFAULT 0,
  payment_status ENUM('Lunas', 'Sebagian', 'Piutang') NOT NULL DEFAULT 'Lunas',
  notes TEXT NULL,
  created_at DATE NOT NULL,
  INDEX idx_sales_date (sale_date),
  INDEX idx_sales_lapak (lapak_id),
  INDEX idx_sales_status (payment_status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Detail Item Tabung per Faktur Penjualan
CREATE TABLE IF NOT EXISTS sale_items (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  sale_id VARCHAR(64) NOT NULL,
  product_id VARCHAR(64) NOT NULL,
  product_name VARCHAR(120) NOT NULL,
  quantity INT NOT NULL,
  unit_cost BIGINT NOT NULL,
  unit_price BIGINT NOT NULL,
  subtotal BIGINT NOT NULL,
  cost_total BIGINT NOT NULL,
  gross_profit BIGINT NOT NULL,
  INDEX idx_sale_items_sale (sale_id),
  INDEX idx_sale_items_product (product_id),
  CONSTRAINT fk_sale_items_sale
    FOREIGN KEY (sale_id) REFERENCES sales_transactions(id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Catatan Biaya Operasional Distribusi
CREATE TABLE IF NOT EXISTS operational_expenses (
  id VARCHAR(64) PRIMARY KEY,
  expense_date DATE NOT NULL,
  category VARCHAR(80) NOT NULL,
  description VARCHAR(255) NOT NULL,
  amount BIGINT NOT NULL,
  created_at DATE NOT NULL,
  INDEX idx_expenses_date (expense_date),
  INDEX idx_expenses_category (category)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- DATA AWAL WAJIB (PENGATURAN & MASTER PRODUK GAS PERTAMINA)
-- ============================================================================

INSERT IGNORE INTO app_settings (id, business_name, owner_name)
VALUES (1, 'Agen Gas Berkah Mandiri', 'Pemilik Agen');

INSERT IGNORE INTO gas_products (id, name, subtitle, weight_kg, color_hex, stock, min_stock, cost_price, sell_price)
VALUES
  ('lpg-3kg', 'LPG 3 kg', 'Tabung Subsidi (Melon)', 3.00, '#10B981', 0, 40, 16500, 19200),
  ('bright-5kg', 'Bright Gas 5,5 kg', 'Non-Subsidi Pink', 5.50, '#EC4899', 0, 15, 88000, 97000),
  ('lpg-12kg', 'LPG 12 kg', 'Biru / Bright Gas 12 kg', 12.00, '#2563EB', 0, 12, 185000, 199000),
  ('lpg-50kg', 'LPG 50 kg', 'Tabung Komersial / Restoran', 50.00, '#F97316', 0, 4, 760000, 798000);

-- ============================================================================
-- VIEW LAPORAN SQL (OPSIONAL UNTUK QUERY LANGSUNG DI MYSQL)
-- ============================================================================

-- View Ringkasan Laba Rugi Bulanan
CREATE OR REPLACE VIEW v_laporan_laba_rugi_bulanan AS
SELECT
  m.bulan,
  COALESCE(s.omzet_bersih, 0) AS omzet_bersih,
  COALESCE(s.hpp_terjual, 0) AS hpp_terjual,
  COALESCE(s.laba_kotor, 0) AS laba_kotor,
  COALESCE(e.beban_operasional, 0) AS beban_operasional,
  COALESCE(s.laba_kotor, 0) - COALESCE(e.beban_operasional, 0) AS laba_bersih,
  COALESCE(p.belanja_pertamina, 0) AS belanja_pertamina
FROM (
  SELECT DATE_FORMAT(sale_date, '%Y-%m') AS bulan FROM sales_transactions
  UNION
  SELECT DATE_FORMAT(expense_date, '%Y-%m') AS bulan FROM operational_expenses
  UNION
  SELECT DATE_FORMAT(purchase_date, '%Y-%m') AS bulan FROM pertamina_purchases
) m
LEFT JOIN (
  SELECT
    DATE_FORMAT(sale_date, '%Y-%m') AS bulan,
    SUM(total_amount) AS omzet_bersih,
    SUM(total_cost) AS hpp_terjual,
    SUM(gross_profit) AS laba_kotor
  FROM sales_transactions
  GROUP BY DATE_FORMAT(sale_date, '%Y-%m')
) s ON s.bulan = m.bulan
LEFT JOIN (
  SELECT
    DATE_FORMAT(expense_date, '%Y-%m') AS bulan,
    SUM(amount) AS beban_operasional
  FROM operational_expenses
  GROUP BY DATE_FORMAT(expense_date, '%Y-%m')
) e ON e.bulan = m.bulan
LEFT JOIN (
  SELECT
    DATE_FORMAT(purchase_date, '%Y-%m') AS bulan,
    SUM(total_amount) AS belanja_pertamina
  FROM pertamina_purchases
  GROUP BY DATE_FORMAT(purchase_date, '%Y-%m')
) p ON p.bulan = m.bulan
ORDER BY m.bulan DESC;

-- View Sisa Piutang per Lapak
CREATE OR REPLACE VIEW v_piutang_lapak AS
SELECT
  lapak_id,
  lapak_name,
  COUNT(*) AS jumlah_faktur_belum_lunas,
  SUM(total_amount) AS total_tagihan,
  SUM(paid_amount) AS total_dibayar,
  SUM(total_amount - paid_amount) AS sisa_piutang
FROM sales_transactions
WHERE payment_status IN ('Piutang', 'Sebagian')
GROUP BY lapak_id, lapak_name
ORDER BY sisa_piutang DESC;
