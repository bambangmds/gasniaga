-- ============================================================================
-- DATA CONTOH (SEED DATA) - APLIKASI GASNIAGA
-- ============================================================================
-- Jalankan opsional setelah database/schema.sql jika ingin mengisi data contoh:
-- mysql -u username_mysql -p gasniaga < database/seed.sql
-- ============================================================================

SET NAMES utf8mb4;

-- Update stok awal sesuai contoh transaksi
UPDATE gas_products SET stock = 135, cost_price = 16500, sell_price = 19200 WHERE id = 'lpg-3kg';
UPDATE gas_products SET stock = 46,  cost_price = 88000, sell_price = 97000 WHERE id = 'bright-5kg';
UPDATE gas_products SET stock = 32,  cost_price = 185000, sell_price = 199000 WHERE id = 'lpg-12kg';
UPDATE gas_products SET stock = 8,   cost_price = 760000, sell_price = 798000 WHERE id = 'lpg-50kg';

-- Contoh Daftar Lapak Pelanggan
INSERT IGNORE INTO lapak_customers (id, name, owner_name, phone, area, address, notes) VALUES
  ('lpk-1', 'Lapak Sumber Rejeki', 'Pak Hendra', '0812-8490-1122', 'Pasar Baru Blok C', 'Jl. Pasar Baru No. 18, Kel. Mekar Sari', 'Pengiriman rutin setiap Senin & Kamis'),
  ('lpk-2', 'Warung Mbak Yanti', 'Ibu Yanti', '0856-9210-4481', 'Perumnas Harapan', 'Jl. Flamboyan Raya Kav. 4', 'Fokus LPG 3 kg & Bright Gas 5,5 kg'),
  ('lpk-3', 'Toko Kelontong Makmur', 'Koh Rudi', '0813-7752-9004', 'Pasar Induk Timur', 'Kios Pasar Induk No. 42', 'Tempo maksimal 7 hari'),
  ('lpk-4', 'Sentra Kuliner Nusantara', 'Pak Agus', '0878-3341-5520', 'Kawasan Niaga', 'Ruko Grand Niaga Blok B-7', 'Langganan LPG 12 kg & 50 kg'),
  ('lpk-5', 'Pangkalan Mini Berkah', 'Mas Fajar', '0821-4509-8833', 'Desa Sukamaju', 'Jl. Raya Sukamaju KM 5', 'Bayar tunai di tempat');

-- Contoh Belanja dari Pertamina
INSERT IGNORE INTO pertamina_purchases
  (id, purchase_date, invoice_no, supplier, product_id, product_name, quantity, unit_cost, transport_fee, total_amount, payment_method, notes, created_at)
VALUES
  ('pur-1', DATE_SUB(CURDATE(), INTERVAL 12 DAY), 'DO-PTM-2612-01', 'PT Pertamina Patra Niaga - Depot Plumpang', 'lpg-3kg', 'LPG 3 kg', 200, 16250, 50000, 3300000, 'Transfer', 'Droping kuota reguler minggu ke-1', CURDATE()),
  ('pur-2', DATE_SUB(CURDATE(), INTERVAL 10 DAY), 'DO-PTM-2612-02', 'SPPBE Mitra Energi Pertamina', 'bright-5kg', 'Bright Gas 5,5 kg', 60, 87500, 30000, 5280000, 'Transfer', 'Stok Bright Gas untuk lapak perumahan', CURDATE()),
  ('pur-3', DATE_SUB(CURDATE(), INTERVAL 8 DAY), 'DO-PTM-2612-03', 'PT Pertamina Patra Niaga - Depot Plumpang', 'lpg-12kg', 'LPG 12 kg', 50, 184000, 50000, 9250000, 'Transfer', 'Muatan truk engkel', CURDATE()),
  ('pur-4', DATE_SUB(CURDATE(), INTERVAL 6 DAY), 'DO-PTM-2612-04', 'PT Pertamina Patra Niaga - Depot Industri', 'lpg-50kg', 'LPG 50 kg', 12, 755000, 60000, 9120000, 'Transfer', 'Untuk langganan restoran & katering', CURDATE()),
  ('pur-5', DATE_SUB(CURDATE(), INTERVAL 2 DAY), 'DO-PTM-2612-05', 'PT Pertamina Patra Niaga - Depot Plumpang', 'lpg-3kg', 'LPG 3 kg', 150, 16500, 45000, 2520000, 'Tunai', 'Restock tambahan akhir pekan', CURDATE());

-- Contoh Penjualan ke Lapak-Lapak
INSERT IGNORE INTO sales_transactions
  (id, sale_date, invoice_no, lapak_id, lapak_name, subtotal, discount, total_amount, total_cost, gross_profit, paid_amount, payment_status, notes, created_at)
VALUES
  ('sal-1', DATE_SUB(CURDATE(), INTERVAL 9 DAY), 'INV-LPK-001', 'lpk-1', 'Lapak Sumber Rejeki', 2314000, 0, 2314000, 2035000, 279000, 2314000, 'Lunas', 'Transfer BCA lunas', CURDATE()),
  ('sal-2', DATE_SUB(CURDATE(), INTERVAL 7 DAY), 'INV-LPK-002', 'lpk-2', 'Warung Mbak Yanti', 1056000, 6000, 1050000, 907500, 142500, 1050000, 'Lunas', 'Tunai di lapak', CURDATE()),
  ('sal-3', DATE_SUB(CURDATE(), INTERVAL 5 DAY), 'INV-LPK-003', 'lpk-4', 'Sentra Kuliner Nusantara', 5580000, 30000, 5550000, 5260000, 290000, 3500000, 'Sebagian', 'DP Rp 3,5 jt, sisa tempo 7 hari', CURDATE()),
  ('sal-4', DATE_SUB(CURDATE(), INTERVAL 3 DAY), 'INV-LPK-004', 'lpk-3', 'Toko Kelontong Makmur', 2346000, 0, 2346000, 2100000, 246000, 0, 'Piutang', 'Nota tempo mingguan Pasar Induk', CURDATE());

INSERT IGNORE INTO sale_items
  (sale_id, product_id, product_name, quantity, unit_cost, unit_price, subtotal, cost_total, gross_profit)
VALUES
  ('sal-1', 'lpg-3kg', 'LPG 3 kg', 70, 16500, 19200, 1344000, 1155000, 189000),
  ('sal-1', 'bright-5kg', 'Bright Gas 5,5 kg', 10, 88000, 97000, 970000, 880000, 90000),
  ('sal-2', 'lpg-3kg', 'LPG 3 kg', 55, 16500, 19200, 1056000, 907500, 148500),
  ('sal-3', 'lpg-12kg', 'LPG 12 kg', 12, 185000, 199000, 2388000, 2220000, 168000),
  ('sal-3', 'lpg-50kg', 'LPG 50 kg', 4, 760000, 798000, 3192000, 3040000, 152000),
  ('sal-4', 'lpg-3kg', 'LPG 3 kg', 60, 16500, 19200, 1152000, 990000, 162000),
  ('sal-4', 'lpg-12kg', 'LPG 12 kg', 6, 185000, 199000, 1194000, 1110000, 84000);

-- Contoh Biaya Operasional
INSERT IGNORE INTO operational_expenses
  (id, expense_date, category, description, amount, created_at)
VALUES
  ('exp-1', DATE_SUB(CURDATE(), INTERVAL 9 DAY), 'BBM & Transport', 'Solar armada pick-up pengantaran ke Pasar Baru', 120000, CURDATE()),
  ('exp-2', DATE_SUB(CURDATE(), INTERVAL 6 DAY), 'Gaji & Komisi', 'Uang jalan & bongkar muat supir dan kernet', 250000, CURDATE()),
  ('exp-3', DATE_SUB(CURDATE(), INTERVAL 4 DAY), 'Perawatan & Tabung', 'Beli segel pengaman & karet seal regulator cadangan', 75000, CURDATE());
