import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { createEmptyData, createSeedData } from '../data/seedData';
import {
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
} from '../types/gas';
import { generateId, toISODate } from '../utils/format';

const STORAGE_KEY = 'gasniaga_app_data_v1';

export interface NewPurchaseInput {
  date: string;
  invoiceNo: string;
  supplier: string;
  productId: string;
  quantity: number;
  unitCost: number;
  transportFee: number;
  paymentMethod: PaymentMethod;
  notes?: string;
}

export interface NewSaleLineInput {
  productId: string;
  quantity: number;
  unitPrice: number;
}

export interface NewSaleInput {
  date: string;
  invoiceNo: string;
  lapakId: string;
  items: NewSaleLineInput[];
  discount: number;
  paidAmount: number;
  notes?: string;
}

export interface NewExpenseInput {
  date: string;
  category: ExpenseCategory;
  description: string;
  amount: number;
}

export interface ActionResult {
  ok: boolean;
  error?: string;
}

interface GasStoreContextValue {
  data: AppDataState;
  isLoading: boolean;
  errorMessage: string | null;
  clearError: () => void;
  updateBusinessProfile: (businessName: string, ownerName: string) => Promise<ActionResult>;
  addPurchase: (input: NewPurchaseInput) => Promise<ActionResult>;
  deletePurchase: (purchaseId: string) => Promise<ActionResult>;
  addSale: (input: NewSaleInput) => Promise<ActionResult>;
  settleSaleDebt: (saleId: string, additionalPayment: number) => Promise<ActionResult>;
  deleteSale: (saleId: string) => Promise<ActionResult>;
  addLapak: (lapak: Omit<LapakCustomer, 'id'>) => Promise<LapakCustomer | null>;
  updateLapak: (lapak: LapakCustomer) => Promise<ActionResult>;
  deleteLapak: (lapakId: string) => Promise<ActionResult>;
  addProduct: (product: Omit<GasProduct, 'id'>) => Promise<ActionResult>;
  updateProduct: (product: GasProduct) => Promise<ActionResult>;
  adjustProductStock: (productId: string, newStock: number) => Promise<ActionResult>;
  addExpense: (input: NewExpenseInput) => Promise<ActionResult>;
  deleteExpense: (expenseId: string) => Promise<ActionResult>;
  resetToDemo: () => Promise<ActionResult>;
  resetToEmpty: () => Promise<ActionResult>;
  importBackupJSON: (rawJson: string) => Promise<ActionResult>;
}

const GasStoreContext = createContext<GasStoreContextValue | null>(null);

function loadLocalFallback(): AppDataState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedData();
    const parsed = JSON.parse(raw) as AppDataState;
    if (!parsed || !Array.isArray(parsed.products) || !Array.isArray(parsed.sales)) {
      return createSeedData();
    }
    return parsed;
  } catch {
    return createSeedData();
  }
}

async function parseErrorMessage(res: Response, fallback: string): Promise<string> {
  try {
    const body = (await res.json()) as { error?: string };
    return body?.error || fallback;
  } catch {
    return fallback;
  }
}

export const GasStoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [data, setData] = useState<AppDataState>(() => createEmptyData());
  const [backendMode, setBackendMode] = useState<'pending' | 'local' | 'mysql'>('pending');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const refreshFromBackend = useCallback(async (): Promise<'local' | 'mysql'> => {
    try {
      const res = await fetch('/api/bootstrap', { cache: 'no-store' });
      const contentType = res.headers.get('content-type') || '';
      const isJson = contentType.includes('application/json');

      if (!isJson) {
        setBackendMode((prev) => {
          if (prev === 'mysql') {
            setErrorMessage('Koneksi ke server database terganggu. Silakan coba lagi.');
            return 'mysql';
          }
          setData(loadLocalFallback());
          return 'local';
        });
        return 'local';
      }

      const payload = (await res.json().catch(() => ({}))) as {
        mode?: string;
        data?: AppDataState | null;
        error?: string;
      };

      if (payload.mode === 'mysql') {
        setBackendMode('mysql');
        if (res.ok && payload.data) {
          setData(payload.data);
        } else {
          setErrorMessage(payload.error || 'Gagal memuat data dari database MySQL VPS.');
        }
        return 'mysql';
      }

      if (res.ok && payload.mode === 'local') {
        setBackendMode((prev) => {
          if (prev === 'mysql') return 'mysql';
          setData(loadLocalFallback());
          return 'local';
        });
        return 'local';
      }

      if (res.status === 404 || !payload.mode) {
        setBackendMode((prev) => {
          if (prev === 'mysql') return 'mysql';
          setData(loadLocalFallback());
          return 'local';
        });
        return 'local';
      }

      setErrorMessage(payload.error || 'Gagal terhubung ke server.');
    } catch {
      setBackendMode((prev) => {
        if (prev === 'mysql') {
          setErrorMessage('Koneksi ke server database terganggu. Silakan coba lagi.');
          return 'mysql';
        }
        setData(loadLocalFallback());
        return 'local';
      });
    }
    return 'local';
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      await refreshFromBackend();
      if (active) setIsLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [refreshFromBackend]);

  useEffect(() => {
    if (backendMode !== 'local') return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (err) {
      console.error('Gagal menyimpan data lokal:', err);
    }
  }, [data, backendMode]);

  const clearError = () => setErrorMessage(null);

  const updateBusinessProfile = async (
    businessName: string,
    ownerName: string
  ): Promise<ActionResult> => {
    if (backendMode === 'mysql') {
      try {
        const res = await fetch('/api/settings', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ businessName, ownerName }),
        });
        if (!res.ok) {
          const msg = await parseErrorMessage(res, 'Gagal memperbarui profil usaha.');
          setErrorMessage(msg);
          return { ok: false, error: msg };
        }
        await refreshFromBackend();
        return { ok: true };
      } catch {
        const msg = 'Koneksi ke server MySQL gagal saat memperbarui profil.';
        setErrorMessage(msg);
        return { ok: false, error: msg };
      }
    }

    setData((prev) => ({
      ...prev,
      businessName: businessName.trim() || prev.businessName,
      ownerName: ownerName.trim() || prev.ownerName,
    }));
    return { ok: true };
  };

  const addPurchase = async (input: NewPurchaseInput): Promise<ActionResult> => {
    if (backendMode === 'mysql') {
      try {
        const res = await fetch('/api/purchases', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(input),
        });
        if (!res.ok) {
          const msg = await parseErrorMessage(res, 'Gagal mencatat pembelian Pertamina ke MySQL.');
          setErrorMessage(msg);
          return { ok: false, error: msg };
        }
        await refreshFromBackend();
        return { ok: true };
      } catch {
        const msg = 'Koneksi ke server MySQL gagal saat menyimpan pembelian.';
        setErrorMessage(msg);
        return { ok: false, error: msg };
      }
    }

    const product = data.products.find((p) => p.id === input.productId);
    if (!product) return { ok: false, error: 'Jenis gas tidak ditemukan.' };

    const qty = Math.max(1, Math.round(input.quantity));
    const unitCost = Math.max(0, Math.round(input.unitCost));
    const transportFee = Math.max(0, Math.round(input.transportFee));
    const totalAmount = qty * unitCost + transportFee;
    const effectiveNewUnitCost = Math.round(totalAmount / qty);

    const newPurchase: PertaminaPurchase = {
      id: generateId('pur'),
      date: input.date,
      invoiceNo: input.invoiceNo.trim() || `DO-PTM-${Date.now().toString().slice(-5)}`,
      supplier: input.supplier.trim() || 'PT Pertamina Patra Niaga',
      productId: product.id,
      productName: product.name,
      quantity: qty,
      unitCost,
      transportFee,
      totalAmount,
      paymentMethod: input.paymentMethod,
      notes: input.notes?.trim() || '',
      createdAt: toISODate(new Date()),
    };

    setData((prev) => ({
      ...prev,
      products: prev.products.map((p) => {
        if (p.id !== product.id) return p;
        const oldStock = Math.max(0, p.stock);
        const newStock = oldStock + qty;
        const weightedCost =
          newStock > 0
            ? Math.round((oldStock * p.costPrice + qty * effectiveNewUnitCost) / newStock)
            : effectiveNewUnitCost;
        return { ...p, stock: newStock, costPrice: weightedCost };
      }),
      purchases: [newPurchase, ...prev.purchases],
    }));
    return { ok: true };
  };

  const deletePurchase = async (purchaseId: string): Promise<ActionResult> => {
    if (backendMode === 'mysql') {
      try {
        const res = await fetch(`/api/purchases/${encodeURIComponent(purchaseId)}`, {
          method: 'DELETE',
        });
        if (!res.ok) {
          const msg = await parseErrorMessage(res, 'Gagal menghapus data pembelian dari MySQL.');
          setErrorMessage(msg);
          return { ok: false, error: msg };
        }
        await refreshFromBackend();
        return { ok: true };
      } catch {
        const msg = 'Koneksi ke server MySQL gagal saat menghapus pembelian.';
        setErrorMessage(msg);
        return { ok: false, error: msg };
      }
    }

    setData((prev) => {
      const target = prev.purchases.find((p) => p.id === purchaseId);
      if (!target) return prev;
      return {
        ...prev,
        products: prev.products.map((p) =>
          p.id === target.productId
            ? { ...p, stock: Math.max(0, p.stock - target.quantity) }
            : p
        ),
        purchases: prev.purchases.filter((p) => p.id !== purchaseId),
      };
    });
    return { ok: true };
  };

  const addSale = async (input: NewSaleInput): Promise<ActionResult> => {
    if (backendMode === 'mysql') {
      try {
        const res = await fetch('/api/sales', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(input),
        });
        if (!res.ok) {
          const msg = await parseErrorMessage(res, 'Gagal menyimpan penjualan ke MySQL.');
          setErrorMessage(msg);
          return { ok: false, error: msg };
        }
        await refreshFromBackend();
        return { ok: true };
      } catch {
        const msg = 'Koneksi ke server MySQL gagal saat menyimpan penjualan.';
        setErrorMessage(msg);
        return { ok: false, error: msg };
      }
    }

    const lapak = data.lapaks.find((l) => l.id === input.lapakId);
    if (!lapak) return { ok: false, error: 'Silakan pilih lapak tujuan terlebih dahulu.' };
    if (!input.items.length) return { ok: false, error: 'Tambahkan minimal 1 jenis gas.' };

    const qtyByProduct = new Map<string, number>();
    for (const line of input.items) {
      if (line.quantity <= 0) {
        return { ok: false, error: 'Jumlah tabung harus lebih dari 0.' };
      }
      qtyByProduct.set(line.productId, (qtyByProduct.get(line.productId) || 0) + line.quantity);
    }

    for (const [productId, reqQty] of qtyByProduct.entries()) {
      const prod = data.products.find((p) => p.id === productId);
      if (!prod) return { ok: false, error: 'Produk gas tidak ditemukan.' };
      if (prod.stock < reqQty) {
        return {
          ok: false,
          error: `Stok ${prod.name} tidak mencukupi (tersedia ${prod.stock} tabung, diminta ${reqQty} tabung).`,
        };
      }
    }

    const builtItems: SaleItem[] = [];
    let subtotal = 0;
    let totalCost = 0;

    for (const line of input.items) {
      const prod = data.products.find((p) => p.id === line.productId)!;
      const qty = Math.round(line.quantity);
      const unitPrice = Math.max(0, Math.round(line.unitPrice));
      const lineSub = qty * unitPrice;
      const lineCost = qty * prod.costPrice;
      builtItems.push({
        productId: prod.id,
        productName: prod.name,
        quantity: qty,
        unitCost: prod.costPrice,
        unitPrice,
        subtotal: lineSub,
        costTotal: lineCost,
        grossProfit: lineSub - lineCost,
      });
      subtotal += lineSub;
      totalCost += lineCost;
    }

    const discount = Math.max(0, Math.min(subtotal, Math.round(input.discount)));
    const totalAmount = Math.max(0, subtotal - discount);
    const grossProfit = totalAmount - totalCost;
    const paidAmount = Math.max(0, Math.min(totalAmount, Math.round(input.paidAmount)));

    let paymentStatus: PaymentStatus = 'Piutang';
    if (paidAmount >= totalAmount) {
      paymentStatus = 'Lunas';
    } else if (paidAmount > 0) {
      paymentStatus = 'Sebagian';
    }

    const newSale: SaleTransaction = {
      id: generateId('sal'),
      date: input.date,
      invoiceNo: input.invoiceNo.trim() || `INV-LPK-${Date.now().toString().slice(-5)}`,
      lapakId: lapak.id,
      lapakName: lapak.name,
      items: builtItems,
      subtotal,
      discount,
      totalAmount,
      totalCost,
      grossProfit,
      paidAmount,
      paymentStatus,
      notes: input.notes?.trim() || '',
      createdAt: toISODate(new Date()),
    };

    setData((prev) => ({
      ...prev,
      products: prev.products.map((p) => {
        const deducted = qtyByProduct.get(p.id) || 0;
        return deducted > 0 ? { ...p, stock: Math.max(0, p.stock - deducted) } : p;
      }),
      sales: [newSale, ...prev.sales],
    }));

    return { ok: true };
  };

  const settleSaleDebt = async (
    saleId: string,
    additionalPayment: number
  ): Promise<ActionResult> => {
    if (backendMode === 'mysql') {
      try {
        const res = await fetch(`/api/sales/${encodeURIComponent(saleId)}/settle`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ additionalPayment }),
        });
        if (!res.ok) {
          const msg = await parseErrorMessage(res, 'Gagal mencatat pelunasan ke MySQL.');
          setErrorMessage(msg);
          return { ok: false, error: msg };
        }
        await refreshFromBackend();
        return { ok: true };
      } catch {
        const msg = 'Koneksi ke server MySQL gagal saat mencatat pelunasan.';
        setErrorMessage(msg);
        return { ok: false, error: msg };
      }
    }

    setData((prev) => ({
      ...prev,
      sales: prev.sales.map((s) => {
        if (s.id !== saleId) return s;
        const nextPaid = Math.min(
          s.totalAmount,
          s.paidAmount + Math.max(0, Math.round(additionalPayment))
        );
        const nextStatus: PaymentStatus =
          nextPaid >= s.totalAmount ? 'Lunas' : nextPaid > 0 ? 'Sebagian' : 'Piutang';
        return {
          ...s,
          paidAmount: nextPaid,
          paymentStatus: nextStatus,
        };
      }),
    }));
    return { ok: true };
  };

  const deleteSale = async (saleId: string): Promise<ActionResult> => {
    if (backendMode === 'mysql') {
      try {
        const res = await fetch(`/api/sales/${encodeURIComponent(saleId)}`, {
          method: 'DELETE',
        });
        if (!res.ok) {
          const msg = await parseErrorMessage(res, 'Gagal menghapus transaksi penjualan.');
          setErrorMessage(msg);
          return { ok: false, error: msg };
        }
        await refreshFromBackend();
        return { ok: true };
      } catch {
        const msg = 'Koneksi ke server MySQL gagal saat menghapus penjualan.';
        setErrorMessage(msg);
        return { ok: false, error: msg };
      }
    }

    setData((prev) => {
      const target = prev.sales.find((s) => s.id === saleId);
      if (!target) return prev;
      const restoreMap = new Map<string, number>();
      for (const item of target.items) {
        restoreMap.set(item.productId, (restoreMap.get(item.productId) || 0) + item.quantity);
      }
      return {
        ...prev,
        products: prev.products.map((p) => {
          const restored = restoreMap.get(p.id) || 0;
          return restored > 0 ? { ...p, stock: p.stock + restored } : p;
        }),
        sales: prev.sales.filter((s) => s.id !== saleId),
      };
    });
    return { ok: true };
  };

  const addLapak = async (lapak: Omit<LapakCustomer, 'id'>): Promise<LapakCustomer | null> => {
    if (backendMode === 'mysql') {
      try {
        const res = await fetch('/api/lapaks', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(lapak),
        });
        if (!res.ok) {
          const msg = await parseErrorMessage(res, 'Gagal menambahkan lapak ke MySQL.');
          setErrorMessage(msg);
          return null;
        }
        const body = (await res.json()) as { lapak: LapakCustomer };
        await refreshFromBackend();
        return body.lapak;
      } catch {
        setErrorMessage('Koneksi ke server MySQL gagal saat menambahkan lapak.');
        return null;
      }
    }

    const created: LapakCustomer = {
      ...lapak,
      id: generateId('lpk'),
    };
    setData((prev) => ({
      ...prev,
      lapaks: [created, ...prev.lapaks],
    }));
    return created;
  };

  const updateLapak = async (lapak: LapakCustomer): Promise<ActionResult> => {
    if (backendMode === 'mysql') {
      try {
        const res = await fetch(`/api/lapaks/${encodeURIComponent(lapak.id)}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(lapak),
        });
        if (!res.ok) {
          const msg = await parseErrorMessage(res, 'Gagal memperbarui lapak di MySQL.');
          setErrorMessage(msg);
          return { ok: false, error: msg };
        }
        await refreshFromBackend();
        return { ok: true };
      } catch {
        const msg = 'Koneksi ke server MySQL gagal saat memperbarui lapak.';
        setErrorMessage(msg);
        return { ok: false, error: msg };
      }
    }

    setData((prev) => ({
      ...prev,
      lapaks: prev.lapaks.map((l) => (l.id === lapak.id ? lapak : l)),
      sales: prev.sales.map((s) =>
        s.lapakId === lapak.id ? { ...s, lapakName: lapak.name } : s
      ),
    }));
    return { ok: true };
  };

  const deleteLapak = async (lapakId: string): Promise<ActionResult> => {
    if (backendMode === 'mysql') {
      try {
        const res = await fetch(`/api/lapaks/${encodeURIComponent(lapakId)}`, {
          method: 'DELETE',
        });
        if (!res.ok) {
          const msg = await parseErrorMessage(res, 'Gagal menghapus lapak dari MySQL.');
          setErrorMessage(msg);
          return { ok: false, error: msg };
        }
        await refreshFromBackend();
        return { ok: true };
      } catch {
        const msg = 'Koneksi ke server MySQL gagal saat menghapus lapak.';
        setErrorMessage(msg);
        return { ok: false, error: msg };
      }
    }

    setData((prev) => ({
      ...prev,
      lapaks: prev.lapaks.filter((l) => l.id !== lapakId),
    }));
    return { ok: true };
  };

  const addProduct = async (product: Omit<GasProduct, 'id'>): Promise<ActionResult> => {
    if (backendMode === 'mysql') {
      try {
        const res = await fetch('/api/products', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(product),
        });
        if (!res.ok) {
          const msg = await parseErrorMessage(res, 'Gagal menambah produk gas ke MySQL.');
          setErrorMessage(msg);
          return { ok: false, error: msg };
        }
        await refreshFromBackend();
        return { ok: true };
      } catch {
        const msg = 'Koneksi ke server MySQL gagal saat menambah produk gas.';
        setErrorMessage(msg);
        return { ok: false, error: msg };
      }
    }

    const created: GasProduct = {
      ...product,
      id: generateId('gas'),
    };
    setData((prev) => ({
      ...prev,
      products: [...prev.products, created],
    }));
    return { ok: true };
  };

  const updateProduct = async (product: GasProduct): Promise<ActionResult> => {
    if (backendMode === 'mysql') {
      try {
        const res = await fetch(`/api/products/${encodeURIComponent(product.id)}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(product),
        });
        if (!res.ok) {
          const msg = await parseErrorMessage(res, 'Gagal memperbarui produk gas di MySQL.');
          setErrorMessage(msg);
          return { ok: false, error: msg };
        }
        await refreshFromBackend();
        return { ok: true };
      } catch {
        const msg = 'Koneksi ke server MySQL gagal saat memperbarui produk gas.';
        setErrorMessage(msg);
        return { ok: false, error: msg };
      }
    }

    setData((prev) => ({
      ...prev,
      products: prev.products.map((p) => (p.id === product.id ? product : p)),
    }));
    return { ok: true };
  };

  const adjustProductStock = async (
    productId: string,
    newStock: number
  ): Promise<ActionResult> => {
    const product = data.products.find((p) => p.id === productId);
    if (!product) return { ok: false, error: 'Produk gas tidak ditemukan.' };
    return await updateProduct({ ...product, stock: Math.max(0, Math.round(newStock)) });
  };

  const addExpense = async (input: NewExpenseInput): Promise<ActionResult> => {
    if (backendMode === 'mysql') {
      try {
        const res = await fetch('/api/expenses', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(input),
        });
        if (!res.ok) {
          const msg = await parseErrorMessage(res, 'Gagal mencatat biaya operasional ke MySQL.');
          setErrorMessage(msg);
          return { ok: false, error: msg };
        }
        await refreshFromBackend();
        return { ok: true };
      } catch {
        const msg = 'Koneksi ke server MySQL gagal saat mencatat biaya.';
        setErrorMessage(msg);
        return { ok: false, error: msg };
      }
    }

    const created: OperationalExpense = {
      id: generateId('exp'),
      date: input.date,
      category: input.category,
      description: input.description.trim(),
      amount: Math.max(0, Math.round(input.amount)),
      createdAt: toISODate(new Date()),
    };
    setData((prev) => ({
      ...prev,
      expenses: [created, ...prev.expenses],
    }));
    return { ok: true };
  };

  const deleteExpense = async (expenseId: string): Promise<ActionResult> => {
    if (backendMode === 'mysql') {
      try {
        const res = await fetch(`/api/expenses/${encodeURIComponent(expenseId)}`, {
          method: 'DELETE',
        });
        if (!res.ok) {
          const msg = await parseErrorMessage(res, 'Gagal menghapus biaya operasional di MySQL.');
          setErrorMessage(msg);
          return { ok: false, error: msg };
        }
        await refreshFromBackend();
        return { ok: true };
      } catch {
        const msg = 'Koneksi ke server MySQL gagal saat menghapus biaya.';
        setErrorMessage(msg);
        return { ok: false, error: msg };
      }
    }

    setData((prev) => ({
      ...prev,
      expenses: prev.expenses.filter((e) => e.id !== expenseId),
    }));
    return { ok: true };
  };

  const resetToDemo = async (): Promise<ActionResult> => {
    const seed = createSeedData();
    if (backendMode === 'mysql') {
      try {
        const res = await fetch('/api/replace-all', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(seed),
        });
        if (!res.ok) {
          const msg = await parseErrorMessage(res, 'Gagal mengisi data contoh ke MySQL.');
          setErrorMessage(msg);
          return { ok: false, error: msg };
        }
        await refreshFromBackend();
        return { ok: true };
      } catch {
        const msg = 'Koneksi ke server MySQL gagal.';
        setErrorMessage(msg);
        return { ok: false, error: msg };
      }
    }
    setData(seed);
    return { ok: true };
  };

  const resetToEmpty = async (): Promise<ActionResult> => {
    const empty = createEmptyData(data.businessName, data.ownerName);
    if (backendMode === 'mysql') {
      try {
        const res = await fetch('/api/replace-all', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(empty),
        });
        if (!res.ok) {
          const msg = await parseErrorMessage(res, 'Gagal mengosongkan data di MySQL.');
          setErrorMessage(msg);
          return { ok: false, error: msg };
        }
        await refreshFromBackend();
        return { ok: true };
      } catch {
        const msg = 'Koneksi ke server MySQL gagal.';
        setErrorMessage(msg);
        return { ok: false, error: msg };
      }
    }
    setData(empty);
    return { ok: true };
  };

  const importBackupJSON = async (rawJson: string): Promise<ActionResult> => {
    try {
      const parsed = JSON.parse(rawJson) as AppDataState;
      if (
        !parsed ||
        !Array.isArray(parsed.products) ||
        !Array.isArray(parsed.purchases) ||
        !Array.isArray(parsed.sales) ||
        !Array.isArray(parsed.lapaks) ||
        !Array.isArray(parsed.expenses)
      ) {
        return { ok: false, error: 'Format file backup JSON tidak valid.' };
      }

      if (backendMode === 'mysql') {
        const res = await fetch('/api/replace-all', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(parsed),
        });
        if (!res.ok) {
          const msg = await parseErrorMessage(res, 'Gagal mengimpor data ke MySQL.');
          return { ok: false, error: msg };
        }
        await refreshFromBackend();
        return { ok: true };
      }

      setData(parsed);
      return { ok: true };
    } catch {
      return { ok: false, error: 'File tidak dapat dibaca sebagai JSON yang valid.' };
    }
  };

  return (
    <GasStoreContext.Provider
      value={{
        data,
        isLoading,
        errorMessage,
        clearError,
        updateBusinessProfile,
        addPurchase,
        deletePurchase,
        addSale,
        settleSaleDebt,
        deleteSale,
        addLapak,
        updateLapak,
        deleteLapak,
        addProduct,
        updateProduct,
        adjustProductStock,
        addExpense,
        deleteExpense,
        resetToDemo,
        resetToEmpty,
        importBackupJSON,
      }}
    >
      {children}
    </GasStoreContext.Provider>
  );
};

export function useGasStore(): GasStoreContextValue {
  const ctx = useContext(GasStoreContext);
  if (!ctx) throw new Error('useGasStore must be used within GasStoreProvider');
  return ctx;
}
