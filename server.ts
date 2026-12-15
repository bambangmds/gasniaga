import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import type { RowDataPacket } from 'mysql2/promise';
import {
  ensureSchema,
  fetchAllDataFromMysql,
  getPool,
  isMysqlConfigured,
  replaceAllDataInMysql,
} from './src/db/mysql.ts';
import type { AppDataState } from './src/types/gas.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '2mb' }));

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

app.get('/api/bootstrap', async (_req, res) => {
  if (!isMysqlConfigured()) {
    res.json({ mode: 'local', data: null });
    return;
  }
  try {
    const data = await fetchAllDataFromMysql();
    res.json({ mode: 'mysql', data });
  } catch (err) {
    console.error('MySQL bootstrap error:', err);
    res.status(500).json({ mode: 'mysql', error: 'Gagal memuat data dari MySQL VPS.' });
  }
});

app.put('/api/settings', async (req, res) => {
  if (!isMysqlConfigured()) {
    res.status(400).json({ error: 'MySQL belum dikonfigurasi.' });
    return;
  }
  try {
    await ensureSchema();
    const businessName = String(req.body?.businessName || '').trim().slice(0, 160);
    const ownerName = String(req.body?.ownerName || '').trim().slice(0, 120);
    if (!businessName || !ownerName) {
      res.status(400).json({ error: 'Nama usaha dan nama pemilik wajib diisi.' });
      return;
    }
    await getPool().execute(
      'UPDATE app_settings SET business_name = ?, owner_name = ? WHERE id = 1',
      [businessName, ownerName]
    );
    res.json({ ok: true });
  } catch (err) {
    console.error('Update settings error:', err);
    res.status(500).json({ error: 'Gagal memperbarui profil usaha.' });
  }
});

app.post('/api/products', async (req, res) => {
  if (!isMysqlConfigured()) {
    res.status(400).json({ error: 'MySQL belum dikonfigurasi.' });
    return;
  }
  try {
    await ensureSchema();
    const id = makeId('gas');
    const name = String(req.body?.name || '').trim().slice(0, 120);
    const subtitle = String(req.body?.subtitle || '').trim().slice(0, 180);
    const weightKg = Math.max(0.5, Number(req.body?.weightKg || 3));
    const colorHex = /^#[0-9A-Fa-f]{6}$/.test(String(req.body?.colorHex || ''))
      ? String(req.body.colorHex)
      : '#10B981';
    const stock = Math.max(0, Math.round(Number(req.body?.stock || 0)));
    const minStock = Math.max(0, Math.round(Number(req.body?.minStock || 5)));
    const costPrice = Math.max(0, Math.round(Number(req.body?.costPrice || 0)));
    const sellPrice = Math.max(0, Math.round(Number(req.body?.sellPrice || 0)));

    if (!name) {
      res.status(400).json({ error: 'Nama produk gas wajib diisi.' });
      return;
    }

    await getPool().execute(
      'INSERT INTO gas_products (id, name, subtitle, weight_kg, color_hex, stock, min_stock, cost_price, sell_price) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [id, name, subtitle, weightKg, colorHex, stock, minStock, costPrice, sellPrice]
    );
    res.json({ ok: true, id });
  } catch (err) {
    console.error('Add product error:', err);
    res.status(500).json({ error: 'Gagal menambahkan produk gas.' });
  }
});

app.put('/api/products/:id', async (req, res) => {
  if (!isMysqlConfigured()) {
    res.status(400).json({ error: 'MySQL belum dikonfigurasi.' });
    return;
  }
  try {
    await ensureSchema();
    const id = String(req.params.id || '').slice(0, 64);
    const name = String(req.body?.name || '').trim().slice(0, 120);
    const subtitle = String(req.body?.subtitle || '').trim().slice(0, 180);
    const weightKg = Math.max(0.5, Number(req.body?.weightKg || 3));
    const colorHex = /^#[0-9A-Fa-f]{6}$/.test(String(req.body?.colorHex || ''))
      ? String(req.body.colorHex)
      : '#10B981';
    const stock = Math.max(0, Math.round(Number(req.body?.stock || 0)));
    const minStock = Math.max(0, Math.round(Number(req.body?.minStock || 5)));
    const costPrice = Math.max(0, Math.round(Number(req.body?.costPrice || 0)));
    const sellPrice = Math.max(0, Math.round(Number(req.body?.sellPrice || 0)));

    if (!name) {
      res.status(400).json({ error: 'Nama produk gas wajib diisi.' });
      return;
    }

    await getPool().execute(
      'UPDATE gas_products SET name = ?, subtitle = ?, weight_kg = ?, color_hex = ?, stock = ?, min_stock = ?, cost_price = ?, sell_price = ? WHERE id = ?',
      [name, subtitle, weightKg, colorHex, stock, minStock, costPrice, sellPrice, id]
    );
    res.json({ ok: true });
  } catch (err) {
    console.error('Update product error:', err);
    res.status(500).json({ error: 'Gagal memperbarui produk gas.' });
  }
});

app.post('/api/lapaks', async (req, res) => {
  if (!isMysqlConfigured()) {
    res.status(400).json({ error: 'MySQL belum dikonfigurasi.' });
    return;
  }
  try {
    await ensureSchema();
    const id = makeId('lpk');
    const name = String(req.body?.name || '').trim().slice(0, 150);
    const ownerName = String(req.body?.ownerName || '').trim().slice(0, 120);
    const phone = String(req.body?.phone || '').trim().slice(0, 40);
    const area = String(req.body?.area || '').trim().slice(0, 120);
    const address = String(req.body?.address || '').trim();
    const notes = String(req.body?.notes || '').trim();

    if (!name) {
      res.status(400).json({ error: 'Nama lapak wajib diisi.' });
      return;
    }

    await getPool().execute(
      'INSERT INTO lapak_customers (id, name, owner_name, phone, area, address, notes) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [id, name, ownerName, phone, area, address, notes]
    );
    res.json({ ok: true, id, lapak: { id, name, ownerName, phone, area, address, notes } });
  } catch (err) {
    console.error('Add lapak error:', err);
    res.status(500).json({ error: 'Gagal menambahkan data lapak.' });
  }
});

app.put('/api/lapaks/:id', async (req, res) => {
  if (!isMysqlConfigured()) {
    res.status(400).json({ error: 'MySQL belum dikonfigurasi.' });
    return;
  }
  try {
    await ensureSchema();
    const id = String(req.params.id || '').slice(0, 64);
    const name = String(req.body?.name || '').trim().slice(0, 150);
    const ownerName = String(req.body?.ownerName || '').trim().slice(0, 120);
    const phone = String(req.body?.phone || '').trim().slice(0, 40);
    const area = String(req.body?.area || '').trim().slice(0, 120);
    const address = String(req.body?.address || '').trim();
    const notes = String(req.body?.notes || '').trim();

    if (!name) {
      res.status(400).json({ error: 'Nama lapak wajib diisi.' });
      return;
    }

    await getPool().execute(
      'UPDATE lapak_customers SET name = ?, owner_name = ?, phone = ?, area = ?, address = ?, notes = ? WHERE id = ?',
      [name, ownerName, phone, area, address, notes, id]
    );
    await getPool().execute(
      'UPDATE sales_transactions SET lapak_name = ? WHERE lapak_id = ?',
      [name, id]
    );
    res.json({ ok: true });
  } catch (err) {
    console.error('Update lapak error:', err);
    res.status(500).json({ error: 'Gagal memperbarui data lapak.' });
  }
});

app.delete('/api/lapaks/:id', async (req, res) => {
  if (!isMysqlConfigured()) {
    res.status(400).json({ error: 'MySQL belum dikonfigurasi.' });
    return;
  }
  try {
    await ensureSchema();
    const id = String(req.params.id || '').slice(0, 64);
    await getPool().execute('DELETE FROM lapak_customers WHERE id = ?', [id]);
    res.json({ ok: true });
  } catch (err) {
    console.error('Delete lapak error:', err);
    res.status(500).json({ error: 'Gagal menghapus lapak.' });
  }
});

app.post('/api/purchases', async (req, res) => {
  if (!isMysqlConfigured()) {
    res.status(400).json({ error: 'MySQL belum dikonfigurasi.' });
    return;
  }
  await ensureSchema();
  const conn = await getPool().getConnection();
  try {
    await conn.beginTransaction();
    const productId = String(req.body?.productId || '').slice(0, 64);
    const [prodRows] = await conn.execute<RowDataPacket[]>(
      'SELECT id, name, stock, cost_price FROM gas_products WHERE id = ? FOR UPDATE',
      [productId]
    );
    if (!prodRows.length) {
      await conn.rollback();
      res.status(404).json({ error: 'Produk gas tidak ditemukan.' });
      return;
    }

    const prod = prodRows[0];
    const quantity = Math.max(1, Math.round(Number(req.body?.quantity || 0)));
    const unitCost = Math.max(0, Math.round(Number(req.body?.unitCost || 0)));
    const transportFee = Math.max(0, Math.round(Number(req.body?.transportFee || 0)));
    const totalAmount = quantity * unitCost + transportFee;
    const effectiveNewUnitCost = Math.round(totalAmount / quantity);

    const oldStock = Math.max(0, Number(prod.stock));
    const newStock = oldStock + quantity;
    const weightedCost =
      newStock > 0
        ? Math.round((oldStock * Number(prod.cost_price) + quantity * effectiveNewUnitCost) / newStock)
        : effectiveNewUnitCost;

    const id = makeId('pur');
    const date = String(req.body?.date || todayISO()).slice(0, 10);
    const invoiceNo = String(req.body?.invoiceNo || `DO-PTM-${Date.now().toString().slice(-5)}`).slice(0, 80);
    const supplier = String(req.body?.supplier || 'PT Pertamina Patra Niaga').slice(0, 180);
    const paymentMethodRaw = String(req.body?.paymentMethod || 'Transfer');
    const paymentMethod = ['Tunai', 'Transfer', 'Tempo'].includes(paymentMethodRaw)
      ? paymentMethodRaw
      : 'Transfer';
    const notes = String(req.body?.notes || '').trim();

    await conn.execute(
      'INSERT INTO pertamina_purchases (id, purchase_date, invoice_no, supplier, product_id, product_name, quantity, unit_cost, transport_fee, total_amount, payment_method, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [id, date, invoiceNo, supplier, productId, String(prod.name), quantity, unitCost, transportFee, totalAmount, paymentMethod, notes, todayISO()]
    );

    await conn.execute(
      'UPDATE gas_products SET stock = ?, cost_price = ? WHERE id = ?',
      [newStock, weightedCost, productId]
    );

    await conn.commit();
    res.json({ ok: true, id });
  } catch (err) {
    await conn.rollback();
    console.error('Add purchase error:', err);
    res.status(500).json({ error: 'Gagal menyimpan pembelian Pertamina.' });
  } finally {
    conn.release();
  }
});

app.delete('/api/purchases/:id', async (req, res) => {
  if (!isMysqlConfigured()) {
    res.status(400).json({ error: 'MySQL belum dikonfigurasi.' });
    return;
  }
  await ensureSchema();
  const conn = await getPool().getConnection();
  try {
    await conn.beginTransaction();
    const id = String(req.params.id || '').slice(0, 64);
    const [rows] = await conn.execute<RowDataPacket[]>(
      'SELECT product_id, quantity FROM pertamina_purchases WHERE id = ? FOR UPDATE',
      [id]
    );
    if (!rows.length) {
      await conn.rollback();
      res.status(404).json({ error: 'Data pembelian tidak ditemukan.' });
      return;
    }

    const { product_id: productId, quantity } = rows[0];
    await conn.execute(
      'UPDATE gas_products SET stock = GREATEST(0, stock - ?) WHERE id = ?',
      [Number(quantity), String(productId)]
    );
    await conn.execute('DELETE FROM pertamina_purchases WHERE id = ?', [id]);
    await conn.commit();
    res.json({ ok: true });
  } catch (err) {
    await conn.rollback();
    console.error('Delete purchase error:', err);
    res.status(500).json({ error: 'Gagal menghapus pembelian.' });
  } finally {
    conn.release();
  }
});

app.post('/api/sales', async (req, res) => {
  if (!isMysqlConfigured()) {
    res.status(400).json({ error: 'MySQL belum dikonfigurasi.' });
    return;
  }
  await ensureSchema();
  const conn = await getPool().getConnection();
  try {
    await conn.beginTransaction();
    const lapakId = String(req.body?.lapakId || '').slice(0, 64);
    const [lapakRows] = await conn.execute<RowDataPacket[]>(
      'SELECT id, name FROM lapak_customers WHERE id = ?',
      [lapakId]
    );
    if (!lapakRows.length) {
      await conn.rollback();
      res.status(400).json({ error: 'Lapak tujuan tidak ditemukan.' });
      return;
    }

    const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];
    if (!rawItems.length) {
      await conn.rollback();
      res.status(400).json({ error: 'Tambahkan minimal 1 item gas.' });
      return;
    }

    const qtyByProduct = new Map<string, number>();
    for (const line of rawItems) {
      const pid = String(line?.productId || '').slice(0, 64);
      const qty = Math.round(Number(line?.quantity || 0));
      if (qty <= 0) {
        await conn.rollback();
        res.status(400).json({ error: 'Jumlah tabung harus lebih dari 0.' });
        return;
      }
      qtyByProduct.set(pid, (qtyByProduct.get(pid) || 0) + qty);
    }

    const productMap = new Map<string, { name: string; stock: number; costPrice: number }>();
    for (const [pid, reqQty] of qtyByProduct.entries()) {
      const [pRows] = await conn.execute<RowDataPacket[]>(
        'SELECT id, name, stock, cost_price FROM gas_products WHERE id = ? FOR UPDATE',
        [pid]
      );
      if (!pRows.length) {
        await conn.rollback();
        res.status(400).json({ error: 'Produk gas tidak ditemukan.' });
        return;
      }
      const p = pRows[0];
      if (Number(p.stock) < reqQty) {
        await conn.rollback();
        res.status(400).json({
          error: `Stok ${p.name} tidak mencukupi (tersedia ${p.stock}, diminta ${reqQty}).`,
        });
        return;
      }
      productMap.set(pid, {
        name: String(p.name),
        stock: Number(p.stock),
        costPrice: Number(p.cost_price),
      });
    }

    let subtotal = 0;
    let totalCost = 0;
    const builtItems: Array<{
      productId: string;
      productName: string;
      quantity: number;
      unitCost: number;
      unitPrice: number;
      subtotal: number;
      costTotal: number;
      grossProfit: number;
    }> = [];

    for (const line of rawItems) {
      const pid = String(line.productId).slice(0, 64);
      const pInfo = productMap.get(pid)!;
      const qty = Math.round(Number(line.quantity));
      const unitPrice = Math.max(0, Math.round(Number(line.unitPrice || 0)));
      const lineSub = qty * unitPrice;
      const lineCost = qty * pInfo.costPrice;
      builtItems.push({
        productId: pid,
        productName: pInfo.name,
        quantity: qty,
        unitCost: pInfo.costPrice,
        unitPrice,
        subtotal: lineSub,
        costTotal: lineCost,
        grossProfit: lineSub - lineCost,
      });
      subtotal += lineSub;
      totalCost += lineCost;
    }

    const discount = Math.max(0, Math.min(subtotal, Math.round(Number(req.body?.discount || 0))));
    const totalAmount = Math.max(0, subtotal - discount);
    const grossProfit = totalAmount - totalCost;
    const paidAmount = Math.max(0, Math.min(totalAmount, Math.round(Number(req.body?.paidAmount ?? totalAmount))));
    const paymentStatus = paidAmount >= totalAmount ? 'Lunas' : paidAmount > 0 ? 'Sebagian' : 'Piutang';

    const saleId = makeId('sal');
    const date = String(req.body?.date || todayISO()).slice(0, 10);
    const invoiceNo = String(req.body?.invoiceNo || `INV-LPK-${Date.now().toString().slice(-5)}`).slice(0, 80);
    const notes = String(req.body?.notes || '').trim();

    await conn.execute(
      'INSERT INTO sales_transactions (id, sale_date, invoice_no, lapak_id, lapak_name, subtotal, discount, total_amount, total_cost, gross_profit, paid_amount, payment_status, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [
        saleId,
        date,
        invoiceNo,
        lapakId,
        String(lapakRows[0].name),
        subtotal,
        discount,
        totalAmount,
        totalCost,
        grossProfit,
        paidAmount,
        paymentStatus,
        notes,
        todayISO(),
      ]
    );

    for (const item of builtItems) {
      await conn.execute(
        'INSERT INTO sale_items (sale_id, product_id, product_name, quantity, unit_cost, unit_price, subtotal, cost_total, gross_profit) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          saleId,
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

    for (const [pid, deducted] of qtyByProduct.entries()) {
      await conn.execute('UPDATE gas_products SET stock = GREATEST(0, stock - ?) WHERE id = ?', [
        deducted,
        pid,
      ]);
    }

    await conn.commit();
    res.json({ ok: true, id: saleId });
  } catch (err) {
    await conn.rollback();
    console.error('Add sale error:', err);
    res.status(500).json({ error: 'Gagal menyimpan transaksi penjualan.' });
  } finally {
    conn.release();
  }
});

app.patch('/api/sales/:id/settle', async (req, res) => {
  if (!isMysqlConfigured()) {
    res.status(400).json({ error: 'MySQL belum dikonfigurasi.' });
    return;
  }
  try {
    await ensureSchema();
    const id = String(req.params.id || '').slice(0, 64);
    const additionalPayment = Math.max(0, Math.round(Number(req.body?.additionalPayment || 0)));
    const [rows] = await getPool().execute<RowDataPacket[]>(
      'SELECT total_amount, paid_amount FROM sales_transactions WHERE id = ?',
      [id]
    );
    if (!rows.length) {
      res.status(404).json({ error: 'Transaksi penjualan tidak ditemukan.' });
      return;
    }
    const totalAmount = Number(rows[0].total_amount);
    const nextPaid = Math.min(totalAmount, Number(rows[0].paid_amount) + additionalPayment);
    const nextStatus = nextPaid >= totalAmount ? 'Lunas' : nextPaid > 0 ? 'Sebagian' : 'Piutang';
    await getPool().execute(
      'UPDATE sales_transactions SET paid_amount = ?, payment_status = ? WHERE id = ?',
      [nextPaid, nextStatus, id]
    );
    res.json({ ok: true });
  } catch (err) {
    console.error('Settle debt error:', err);
    res.status(500).json({ error: 'Gagal memperbarui status pembayaran.' });
  }
});

app.delete('/api/sales/:id', async (req, res) => {
  if (!isMysqlConfigured()) {
    res.status(400).json({ error: 'MySQL belum dikonfigurasi.' });
    return;
  }
  await ensureSchema();
  const conn = await getPool().getConnection();
  try {
    await conn.beginTransaction();
    const id = String(req.params.id || '').slice(0, 64);
    const [items] = await conn.execute<RowDataPacket[]>(
      'SELECT product_id, quantity FROM sale_items WHERE sale_id = ?',
      [id]
    );
    for (const item of items) {
      await conn.execute('UPDATE gas_products SET stock = stock + ? WHERE id = ?', [
        Number(item.quantity),
        String(item.product_id),
      ]);
    }
    await conn.execute('DELETE FROM sales_transactions WHERE id = ?', [id]);
    await conn.commit();
    res.json({ ok: true });
  } catch (err) {
    await conn.rollback();
    console.error('Delete sale error:', err);
    res.status(500).json({ error: 'Gagal menghapus transaksi penjualan.' });
  } finally {
    conn.release();
  }
});

app.post('/api/expenses', async (req, res) => {
  if (!isMysqlConfigured()) {
    res.status(400).json({ error: 'MySQL belum dikonfigurasi.' });
    return;
  }
  try {
    await ensureSchema();
    const id = makeId('exp');
    const date = String(req.body?.date || todayISO()).slice(0, 10);
    const category = String(req.body?.category || 'Lainnya').slice(0, 80);
    const description = String(req.body?.description || '').trim().slice(0, 255);
    const amount = Math.max(0, Math.round(Number(req.body?.amount || 0)));

    if (!description || amount <= 0) {
      res.status(400).json({ error: 'Keterangan dan nominal biaya wajib diisi.' });
      return;
    }

    await getPool().execute(
      'INSERT INTO operational_expenses (id, expense_date, category, description, amount, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      [id, date, category, description, amount, todayISO()]
    );
    res.json({ ok: true, id });
  } catch (err) {
    console.error('Add expense error:', err);
    res.status(500).json({ error: 'Gagal menyimpan biaya operasional.' });
  }
});

app.delete('/api/expenses/:id', async (req, res) => {
  if (!isMysqlConfigured()) {
    res.status(400).json({ error: 'MySQL belum dikonfigurasi.' });
    return;
  }
  try {
    await ensureSchema();
    const id = String(req.params.id || '').slice(0, 64);
    await getPool().execute('DELETE FROM operational_expenses WHERE id = ?', [id]);
    res.json({ ok: true });
  } catch (err) {
    console.error('Delete expense error:', err);
    res.status(500).json({ error: 'Gagal menghapus biaya operasional.' });
  }
});

app.post('/api/replace-all', async (req, res) => {
  if (!isMysqlConfigured()) {
    res.status(400).json({ error: 'MySQL belum dikonfigurasi.' });
    return;
  }
  try {
    const state = req.body as AppDataState;
    if (
      !state ||
      !Array.isArray(state.products) ||
      !Array.isArray(state.purchases) ||
      !Array.isArray(state.sales) ||
      !Array.isArray(state.lapaks) ||
      !Array.isArray(state.expenses)
    ) {
      res.status(400).json({ error: 'Format payload tidak valid.' });
      return;
    }
    await replaceAllDataInMysql(state);
    res.json({ ok: true });
  } catch (err) {
    console.error('Replace all error:', err);
    res.status(500).json({ error: 'Gagal menyinkronkan data ke MySQL.' });
  }
});

const DISABLED_HMR_CLIENT_STUB = `
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    style.remove();
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url, queryToInject) {
  if (!url || (url[0] !== '.' && url[0] !== '/')) return url;
  const pathname = url.replace(/[?#].*$/, '');
  const parsed = new URL(url, 'http://vite.dev');
  return pathname + '?' + queryToInject + (parsed.search ? '&' + parsed.search.slice(1) : '') + (parsed.hash || '');
}
export class ErrorOverlay {}
`;

async function startServer(): Promise<void> {
  const isProd = process.env.NODE_ENV === 'production';
  const httpServer = http.createServer(app);

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        hmr: hmrDisabled ? false : true,
        ws: hmrDisabled ? false : { server: httpServer },
        watch: hmrDisabled ? null : {},
      },
      appType: 'spa',
    });

    if (hmrDisabled) {
      app.get('/@vite/client', (_req, res) => {
        res.type('application/javascript');
        res.setHeader('Cache-Control', 'no-cache');
        res.send(DISABLED_HMR_CLIENT_STUB);
      });
    }

    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT || '3000');
  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

export { app };

if (!process.env.VERCEL) {
  startServer();
}
