export type PaymentMethod = 'Tunai' | 'Transfer' | 'Tempo';

export type PaymentStatus = 'Lunas' | 'Sebagian' | 'Piutang';

export type ExpenseCategory =
  | 'BBM & Transport'
  | 'Gaji & Komisi'
  | 'Sewa & Listrik'
  | 'Perawatan & Tabung'
  | 'Lainnya';

export type PeriodPreset =
  | 'today'
  | '7d'
  | 'this_month'
  | 'last_month'
  | 'all'
  | 'custom';

export type ActiveTab =
  | 'dashboard'
  | 'sales'
  | 'purchases'
  | 'lapak'
  | 'stock'
  | 'expenses'
  | 'report';

export interface GasProduct {
  id: string;
  name: string;
  subtitle: string;
  weightKg: number;
  colorHex: string;
  stock: number;
  minStock: number;
  costPrice: number; // HPP rata-rata / terakhir dari Pertamina
  sellPrice: number; // Harga jual default ke lapak
}

export interface PertaminaPurchase {
  id: string;
  date: string; // YYYY-MM-DD
  invoiceNo: string;
  supplier: string;
  productId: string;
  productName: string;
  quantity: number;
  unitCost: number;
  transportFee: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  notes?: string;
  createdAt: string;
}

export interface LapakCustomer {
  id: string;
  name: string;
  ownerName: string;
  phone: string;
  area: string;
  address: string;
  notes?: string;
}

export interface SaleItem {
  productId: string;
  productName: string;
  quantity: number;
  unitCost: number; // HPP snapshot saat transaksi
  unitPrice: number; // Harga jual ke lapak
  subtotal: number;
  costTotal: number;
  grossProfit: number;
}

export interface SaleTransaction {
  id: string;
  date: string; // YYYY-MM-DD
  invoiceNo: string;
  lapakId: string;
  lapakName: string;
  items: SaleItem[];
  subtotal: number;
  discount: number;
  totalAmount: number;
  totalCost: number; // Total HPP
  grossProfit: number; // totalAmount - totalCost
  paidAmount: number;
  paymentStatus: PaymentStatus;
  notes?: string;
  createdAt: string;
}

export interface OperationalExpense {
  id: string;
  date: string; // YYYY-MM-DD
  category: ExpenseCategory;
  description: string;
  amount: number;
  createdAt: string;
}

export interface AppDataState {
  businessName: string;
  ownerName: string;
  products: GasProduct[];
  purchases: PertaminaPurchase[];
  lapaks: LapakCustomer[];
  sales: SaleTransaction[];
  expenses: OperationalExpense[];
}

export interface ProfitLossSummary {
  grossSales: number;
  totalDiscount: number;
  netRevenue: number;
  cogsSold: number; // HPP atas tabung yang terjual
  grossProfit: number;
  grossMarginPct: number;
  expensesByCategory: Record<ExpenseCategory, number>;
  totalExpenses: number;
  netProfit: number;
  netMarginPct: number;
  totalPertaminaPurchases: number; // Total belanja kas ke Pertamina pada periode ini
  totalUnitsPurchased: number;
  totalUnitsSold: number;
  cashCollected: number;
  outstandingReceivables: number;
  salesCount: number;
  purchasesCount: number;
}
