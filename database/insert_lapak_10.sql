-- ============================================================================
-- SCRIPT TAMBAH 10 DATA LAPAK PELANGGAN (TABEL lapak_customers)
-- ============================================================================
-- Cara penggunaan via terminal VPS MySQL:
-- mysql -u username_mysql -p gasniaga < database/insert_lapak_10.sql
-- Atau copy-paste langsung ke tab SQL di phpMyAdmin / HeidiSQL / DBeaver.
-- ============================================================================

SET NAMES utf8mb4;

INSERT IGNORE INTO lapak_customers (id, name, owner_name, phone, area, address, notes) VALUES
  ('lpk-6',  'Warung Sembako Barokah',    'Ibu Siti Aminah', '0812-3401-2211', 'Pasar Pagi Selatan',  'Jl. Kenanga No. 12, Kel. Sukasari',       'Rutin ambil LPG 3 kg 30 tabung tiap Selasa'),
  ('lpk-7',  'Lapak Gas Jaya Abadi',      'Pak Slamet',      '0813-8820-5541', 'Terminal Lama',       'Jl. Stasiun Barat No. 7',                 'Pembayaran transfer BCA di hari yang sama'),
  ('lpk-8',  'Toko Amanah Sentosa',       'Ibu Dewi Lestari','0857-6612-9034', 'Komplek Bumi Asri',   'Blok C2 No. 19, Perum Bumi Asri',         'Langganan LPG 3 kg dan Bright Gas 5,5 kg'),
  ('lpk-9',  'Warung Makan Sederhana',    'Pak Bambang',     '0877-4490-1188', 'Kawasan Industri',    'Jl. Raya Pabrik KM 3 No. 25',             'Kebutuhan rutin LPG 12 kg & 50 kg'),
  ('lpk-10', 'Kios Gas Mitra Warga',      'Mas Andi',        '0821-7734-6610', 'Kelurahan Harapan',   'Jl. Melati Raya No. 45',                  'Pengiriman pagi sebelum jam 09.00'),
  ('lpk-11', 'Toko Kelontong Sejahtera',  'Ko Hendrawan',    '0819-3302-7745', 'Pasar Tengah Blok A', 'Kios Pasar Tengah No. 14',                'Tempo maksimal 3 hari kerja'),
  ('lpk-12', 'Pangkalan Rizki Pratama',   'Pak Wahyu',       '0852-9901-4321', 'Desa Karanganyar',    'Jl. Pemuda No. 88, RT 03/02',             'Bayar tunai saat bongkar muatan'),
  ('lpk-13', 'Resto & Katering Nikmat',   'Ibu Ratna',       '0811-2234-8900', 'Pusat Kota',          'Jl. Ahmad Yani No. 102',                  'Prioritas pengiriman LPG 50 kg'),
  ('lpk-14', 'Warung Serba Ada Maju',     'Pak Dedi',        '0858-7710-3399', 'Perumahan Griya Indah','Ruko Griya Indah Blok A-3',              'Ambil campuran LPG 3 kg & 12 kg'),
  ('lpk-15', 'Lapak Subur Makmur',        'Ibu Ningsih',     '0812-6055-4812', 'Pasar Sore Timur',    'Jl. Flamboyan Timur No. 9',               'Rutin setiap hari Jumat dan Minggu');
