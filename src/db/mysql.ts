import mysql from 'mysql2/promise';
import type { Pool, RowDataPacket } from 'mysql2/promise';
import type {
  AppDataState,
  ExpenseCategory,
  GasProduct,
  LapakCustomer,
  OperationalExpense,
  PaymentMethod,
  PaymentStatus,
  PertaminaPurchase,
  SaleItem,
  SaleTransaction,
} from '../types/gas.ts';

let pool: Pool | null = null;
let schemaInitialized = false;

export function isMysqlConfigured(): boolean {
  return Boolean(
    process.env.MYSQL_HOST?.trim() &&
      process.env.MYSQL_USER?.trim() &&
      process.env.MYSQL_DATABASE?.trim()
  );
}

export function getPool(): Pool {
  if (!isMysqlConfigured()) {
    throw new Error('MySQL environment variables are not configured.');
  }
  if (!pool) {
    pool = mysql.createPool({
      host: process.env.MYSQL_HOST,
      port: Number(process.env.MYSQL_PORT || '3306'),
      user: process.env.MYSQL_USER,
      password: process.env.MYSQL_PASSWORD || '',
      database: process.env.MYSQL_DATABASE,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      dateStrings: true,
    });
  }
  return pool;
}

export async function ensureSchema(): Promise<void> {
  if (schemaInitialized) return;
  const db = getPool();

  await db.execute(`
    CREATE TABLE IF NOT EXISTS app_settings (
      id INT PRIMARY KEY DEFAULT 1,
      business_name VARCHAR(160) NOT NULL DEFAULT 'Agen Gas Berkah Mandiri',
      owner_name VARCHAR(120) NOT NULL DEFAULT 'Pemilik Agen',
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS gas_products (
      id VARCHAR(64) PRIMARY KEY,
      name VARCHAR(120) NOT NULL,
      subtitle VARCHAR(180) NOT NULL DEFAULT '',
      weight_kg DECIMAL(6,2) NOT NULL DEFAULT 3.00,
      color_hex VARCHAR(16) NOT NULL DEFAULT '#10B981',
      stock INT NOT NULL DEFAULT 0,
      min_stock INT NOT NULL DEFAULT 10,
      cost_price BIGINT NOT NULL DEFAULT 0,
      sell_price BIGINT NOT NULL DEFAULT 0,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS lapak_customers (
      id VARCHAR(64) PRIMARY KEY,
      name VARCHAR(150) NOT NULL,
      owner_name VARCHAR(120) NOT NULL DEFAULT '',
      phone VARCHAR(40) NOT NULL DEFAULT '',
      area VARCHAR(120) NOT NULL DEFAULT '',
      address TEXT NULL,
      notes TEXT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await db.execute(`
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
      INDEX idx_purchases_product (product_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS sales_transactions (
      id VARCHAR(64) PRIMARY KEY,
      sale_date DATE NOT NULL,
      invoice_no VARCHAR(80) NOT NULL,
      lapak_id VARCHAR(64) NOT NULL,
      lapak_name VARCHAR(150) NOT NULL,
      subtotal BIGINT NOT NULL,
      discount BIGINT NOT NULL DEFAULT 0,
      total_amount BIGINT NOT NULL,
      total_cost BIGINT NOT NULL,
      gross_profit BIGINT NOT NULL,
      paid_amount BIGINT NOT NULL DEFAULT 0,
      payment_status ENUM('Lunas', 'Sebagian', 'Piutang') NOT NULL DEFAULT 'Lunas',
      notes TEXT NULL,
      created_at DATE NOT NULL,
      INDEX idx_sales_date (sale_date),
      INDEX idx_sales_lapak (lapak_id),
      INDEX idx_sales_status (payment_status)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await db.execute(`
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
      CONSTRAINT fk_sale_items_sale FOREIGN KEY (sale_id) REFERENCES sales_transactions(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS operational_expenses (
      id VARCHAR(64) PRIMARY KEY,
      expense_date DATE NOT NULL,
      category VARCHAR(80) NOT NULL,
      description VARCHAR(255) NOT NULL,
      amount BIGINT NOT NULL,
      created_at DATE NOT NULL,
      INDEX idx_expenses_date (expense_date),
      INDEX idx_expenses_category (category)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await db.execute(
    `INSERT IGNORE INTO app_settings (id, business_name, owner_name) VALUES (1, 'Agen Gas Berkah Mandiri', 'Pemilik Agen')`
  );

  const [productRows] = await db.execute<RowDataPacket[]>('SELECT COUNT(*) AS cnt FROM gas_products');
  if (Number(productRows[0]?.cnt || 0) === 0) {
    await db.execute(
      `INSERT INTO gas_products (id, name, subtitle, weight_kg, color_hex, stock, min_stock, cost_price, sell_price)
       VALUES
         ('lpg-3kg', 'LPG 3 kg', 'Tabung Subsidi (Melon)', 3.00, '#10B981', 0, 40, 16500, 19200),
         ('bright-5kg', 'Bright Gas 5,5 kg', 'Non-Subsidi Pink', 5.50, '#EC4899', 0, 15, 88000, 97000),
         ('lpg-12kg', 'LPG 12 kg', 'Biru / Bright Gas 12 kg', 12.00, '#2563EB', 0, 12, 185000, 199000),
         ('lpg-50kg', 'LPG 50 kg', 'Tabung Komersial / Restoran', 50.00, '#F97316', 0, 4, 760000, 798000)`
    );
  }

  schemaInitialized = true;
}

export async function fetchAllDataFromMysql(): Promise<AppDataState> {
  await ensureSchema();
  const db = getPool();

  const [settingRows] = await db.execute<RowDataPacket[]>(
    'SELECT business_name, owner_name FROM app_settings WHERE id = 1 LIMIT 1'
  );
  const [productRows] = await db.execute<RowDataPacket[]>(
    'SELECT id, name, subtitle, weight_kg, color_hex, stock, min_stock, cost_price, sell_price FROM gas_products ORDER BY weight_kg ASC'
  );
  const [lapakRows] = await db.execute<RowDataPacket[]>(
    'SELECT id, name, owner_name, phone, area, address, notes FROM lapak_customers ORDER BY name ASC'
  );
  const [purchaseRows] = await db.execute<RowDataPacket[]>(
    'SELECT id, purchase_date, invoice_no, supplier, product_id, product_name, quantity, unit_cost, transport_fee, total_amount, payment_method, notes, created_at FROM pertamina_purchases ORDER BY purchase_date DESC, id DESC'
  );
  const [saleRows] = await db.execute<RowDataPacket[]>(
    'SELECT id, sale_date, invoice_no, lapak_id, lapak_name, subtotal, discount, total_amount, total_cost, gross_profit, paid_amount, payment_status, notes, created_at FROM sales_transactions ORDER BY sale_date DESC, id DESC'
  );
  const [saleItemRows] = await db.execute<RowDataPacket[]>(
    'SELECT sale_id, product_id, product_name, quantity, unit_cost, unit_price, subtotal, cost_total, gross_profit FROM sale_items ORDER BY id ASC'
  );
  const [expenseRows] = await db.execute<RowDataPacket[]>(
    'SELECT id, expense_date, category, description, amount, created_at FROM operational_expenses ORDER BY expense_date DESC, id DESC'
  );

  const itemsBySale = new Map<string, SaleItem[]>();
  for (const r of saleItemRows) {
    const list = itemsBySale.get(String(r.sale_id)) || [];
    list.push({
      productId: String(r.product_id),
      productName: String(r.product_name),
      quantity: Number(r.quantity),
      unitCost: Number(r.unit_cost),
      unitPrice: Number(r.unit_price),
      subtotal: Number(r.subtotal),
      costTotal: Number(r.cost_total),
      grossProfit: Number(r.gross_profit),
    });
    itemsBySale.set(String(r.sale_id), list);
  }

  const products: GasProduct[] = productRows.map((r) => ({
    id: String(r.id),
    name: String(r.name),
    subtitle: String(r.subtitle || ''),
    weightKg: Number(r.weight_kg),
    colorHex: String(r.color_hex),
    stock: Number(r.stock),
    minStock: Number(r.min_stock),
    costPrice: Number(r.cost_price),
    sellPrice: Number(r.sell_price),
  }));

  const lapaks: LapakCustomer[] = lapakRows.map((r) => ({
    id: String(r.id),
    name: String(r.name),
    ownerName: String(r.owner_name || ''),
    phone: String(r.phone || ''),
    area: String(r.area || ''),
    address: String(r.address || ''),
    notes: String(r.notes || ''),
  }));

  const purchases: PertaminaPurchase[] = purchaseRows.map((r) => ({
    id: String(r.id),
    date: String(r.purchase_date).slice(0, 10),
    invoiceNo: String(r.invoice_no),
    supplier: String(r.supplier),
    productId: String(r.product_id),
    productName: String(r.product_name),
    quantity: Number(r.quantity),
    unitCost: Number(r.unit_cost),
    transportFee: Number(r.transport_fee),
    totalAmount: Number(r.total_amount),
    paymentMethod: String(r.payment_method) as PaymentMethod,
    notes: String(r.notes || ''),
    createdAt: String(r.created_at).slice(0, 10),
  }));

  const sales: SaleTransaction[] = saleRows.map((r) => ({
    id: String(r.id),
    date: String(r.sale_date).slice(0, 10),
    invoiceNo: String(r.invoice_no),
    lapakId: String(r.lapak_id),
    lapakName: String(r.lapak_name),
    items: itemsBySale.get(String(r.id)) || [],
    subtotal: Number(r.subtotal),
    discount: Number(r.discount),
    totalAmount: Number(r.total_amount),
    totalCost: Number(r.total_cost),
    grossProfit: Number(r.gross_profit),
    paidAmount: Number(r.paid_amount),
    paymentStatus: String(r.payment_status) as PaymentStatus,
    notes: String(r.notes || ''),
    createdAt: String(r.created_at).slice(0, 10),
  }));

  const expenses: OperationalExpense[] = expenseRows.map((r) => ({
    id: String(r.id),
    date: String(r.expense_date).slice(0, 10),
    category: String(r.category) as ExpenseCategory,
    description: String(r.description),
    amount: Number(r.amount),
    createdAt: String(r.created_at).slice(0, 10),
  }));

  return {
    businessName: String(settingRows[0]?.business_name || 'Agen Gas Berkah Mandiri'),
    ownerName: String(settingRows[0]?.owner_name || 'Pemilik Agen'),
    products,
    lapaks,
    purchases,
    sales,
    expenses,
  };
}

export async function replaceAllDataInMysql(state: AppDataState): Promise<void> {
  await ensureSchema();
  const conn = await getPool().getConnection();
  try {
    await conn.beginTransaction();
    await conn.execute('DELETE FROM sale_items');
    await conn.execute('DELETE FROM sales_transactions');
    await conn.execute('DELETE FROM pertamina_purchases');
    await conn.execute('DELETE FROM operational_expenses');
    await conn.execute('DELETE FROM lapak_customers');
    await conn.execute('DELETE FROM gas_products');

    await conn.execute(
      'INSERT INTO app_settings (id, business_name, owner_name) VALUES (1, ?, ?) ON DUPLICATE KEY UPDATE business_name = VALUES(business_name), owner_name = VALUES(owner_name)',
      [state.businessName, state.ownerName]
    );

    for (const p of state.products) {
      await conn.execute(
        'INSERT INTO gas_products (id, name, subtitle, weight_kg, color_hex, stock, min_stock, cost_price, sell_price) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [p.id, p.name, p.subtitle, p.weightKg, p.colorHex, p.stock, p.minStock, p.costPrice, p.sellPrice]
      );
    }

    for (const l of state.lapaks) {
      await conn.execute(
        'INSERT INTO lapak_customers (id, name, owner_name, phone, area, address, notes) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [l.id, l.name, l.ownerName, l.phone, l.area, l.address, l.notes || '']
      );
    }

    for (const pur of state.purchases) {
      await conn.execute(
        'INSERT INTO pertamina_purchases (id, purchase_date, invoice_no, supplier, product_id, product_name, quantity, unit_cost, transport_fee, total_amount, payment_method, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          pur.id,
          pur.date,
          pur.invoiceNo,
          pur.supplier,
          pur.productId,
          pur.productName,
          pur.quantity,
          pur.unitCost,
          pur.transportFee,
          pur.totalAmount,
          pur.paymentMethod,
          pur.notes || '',
          pur.createdAt || pur.date,
        ]
      );
    }

    for (const sal of state.sales) {
      await conn.execute(
        'INSERT INTO sales_transactions (id, sale_date, invoice_no, lapak_id, lapak_name, subtotal, discount, total_amount, total_cost, gross_profit, paid_amount, payment_status, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          sal.id,
          sal.date,
          sal.invoiceNo,
          sal.lapakId,
          sal.lapakName,
          sal.subtotal,
          sal.discount,
          sal.totalAmount,
          sal.totalCost,
          sal.grossProfit,
          sal.paidAmount,
          sal.paymentStatus,
          sal.notes || '',
          sal.createdAt || sal.date,
        ]
      );
      for (const item of sal.items) {
        await conn.execute(
          'INSERT INTO sale_items (sale_id, product_id, product_name, quantity, unit_cost, unit_price, subtotal, cost_total, gross_profit) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
          [
            sal.id,
            item.productId,
            item.productName,
            item.quantity,
            item.unitCost,
            item.unitPrice,
            item.subtotal,
            item.costTotal,
            item.grossProfit,
          ]
        );
      }
    }

    for (const exp of state.expenses) {
      await conn.execute(
        'INSERT INTO operational_expenses (id, expense_date, category, description, amount, created_at) VALUES (?, ?, ?, ?, ?, ?)',
        [exp.id, exp.date, exp.category, exp.description, exp.amount, exp.createdAt || exp.date]
      );
    }

    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}
