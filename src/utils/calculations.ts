import {
  ExpenseCategory,
  GasProduct,
  LapakCustomer,
  OperationalExpense,
  PeriodPreset,
  PertaminaPurchase,
  ProfitLossSummary,
  SaleTransaction,
} from '../types/gas';
import { daysAgoISO, toISODate } from './format';

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'BBM & Transport',
  'Gaji & Komisi',
  'Sewa & Listrik',
  'Perawatan & Tabung',
  'Lainnya',
];

export function getDateRangeForPreset(
  preset: PeriodPreset,
  customStart?: string,
  customEnd?: string
): { start: string; end: string; label: string } {
  const now = new Date();
  const today = toISODate(now);

  switch (preset) {
    case 'today':
      return { start: today, end: today, label: 'Hari Ini' };
    case '7d':
      return { start: daysAgoISO(6), end: today, label: '7 Hari Terakhir' };
    case 'this_month': {
      const start = toISODate(new Date(now.getFullYear(), now.getMonth(), 1));
      return { start, end: today, label: 'Bulan Ini' };
    }
    case 'last_month': {
      const firstLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const lastDayLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);
      return {
        start: toISODate(firstLastMonth),
        end: toISODate(lastDayLastMonth),
        label: 'Bulan Lalu',
      };
    }
    case 'custom':
      return {
        start: customStart || daysAgoISO(29),
        end: customEnd || today,
        label: 'Periode Kustom',
      };
    case 'all':
    default:
      return { start: '2000-01-01', end: '2099-12-31', label: 'Semua Waktu' };
  }
}

export function isDateInRange(date: string, start: string, end: string): boolean {
  return date >= start && date <= end;
}

export function calculateProfitLoss(
  sales: SaleTransaction[],
  purchases: PertaminaPurchase[],
  expenses: OperationalExpense[],
  start: string,
  end: string
): ProfitLossSummary {
  const filteredSales = sales.filter((s) => isDateInRange(s.date, start, end));
  const filteredPurchases = purchases.filter((p) => isDateInRange(p.date, start, end));
  const filteredExpenses = expenses.filter((e) => isDateInRange(e.date, start, end));

  let grossSales = 0;
  let totalDiscount = 0;
  let netRevenue = 0;
  let cogsSold = 0;
  let totalUnitsSold = 0;
  let cashCollected = 0;
  let outstandingReceivables = 0;

  for (const s of filteredSales) {
    grossSales += s.subtotal;
    totalDiscount += s.discount;
    netRevenue += s.totalAmount;
    cogsSold += s.totalCost;
    cashCollected += Math.min(s.paidAmount, s.totalAmount);
    outstandingReceivables += Math.max(0, s.totalAmount - s.paidAmount);
    for (const item of s.items) {
      totalUnitsSold += item.quantity;
    }
  }

  const grossProfit = netRevenue - cogsSold;
  const grossMarginPct = netRevenue > 0 ? (grossProfit / netRevenue) * 100 : 0;

  const expensesByCategory: Record<ExpenseCategory, number> = {
    'BBM & Transport': 0,
    'Gaji & Komisi': 0,
    'Sewa & Listrik': 0,
    'Perawatan & Tabung': 0,
    Lainnya: 0,
  };

  let totalExpenses = 0;
  for (const e of filteredExpenses) {
    expensesByCategory[e.category] = (expensesByCategory[e.category] || 0) + e.amount;
    totalExpenses += e.amount;
  }

  const netProfit = grossProfit - totalExpenses;
  const netMarginPct = netRevenue > 0 ? (netProfit / netRevenue) * 100 : 0;

  let totalPertaminaPurchases = 0;
  let totalUnitsPurchased = 0;
  for (const p of filteredPurchases) {
    totalPertaminaPurchases += p.totalAmount;
    totalUnitsPurchased += p.quantity;
  }

  return {
    grossSales,
    totalDiscount,
    netRevenue,
    cogsSold,
    grossProfit,
    grossMarginPct,
    expensesByCategory,
    totalExpenses,
    netProfit,
    netMarginPct,
    totalPertaminaPurchases,
    totalUnitsPurchased,
    totalUnitsSold,
    cashCollected,
    outstandingReceivables,
    salesCount: filteredSales.length,
    purchasesCount: filteredPurchases.length,
  };
}

export interface ProductBreakdownRow {
  productId: string;
  productName: string;
  colorHex: string;
  unitsSold: number;
  revenue: number;
  cogs: number;
  grossProfit: number;
  marginPct: number;
  unitsPurchased: number;
  purchaseSpend: number;
}

export function calculateProductBreakdown(
  products: GasProduct[],
  sales: SaleTransaction[],
  purchases: PertaminaPurchase[],
  start: string,
  end: string
): ProductBreakdownRow[] {
  const map = new Map<string, ProductBreakdownRow>();
  for (const p of products) {
    map.set(p.id, {
      productId: p.id,
      productName: p.name,
      colorHex: p.colorHex,
      unitsSold: 0,
      revenue: 0,
      cogs: 0,
      grossProfit: 0,
      marginPct: 0,
      unitsPurchased: 0,
      purchaseSpend: 0,
    });
  }

  for (const s of sales) {
    if (!isDateInRange(s.date, start, end)) continue;
    const discountRatio = s.subtotal > 0 ? s.discount / s.subtotal : 0;
    for (const item of s.items) {
      const existing = map.get(item.productId) || {
        productId: item.productId,
        productName: item.productName,
        colorHex: '#64748B',
        unitsSold: 0,
        revenue: 0,
        cogs: 0,
        grossProfit: 0,
        marginPct: 0,
        unitsPurchased: 0,
        purchaseSpend: 0,
      };
      const netItemRevenue = item.subtotal * (1 - discountRatio);
      existing.unitsSold += item.quantity;
      existing.revenue += netItemRevenue;
      existing.cogs += item.costTotal;
      existing.grossProfit += netItemRevenue - item.costTotal;
      map.set(item.productId, existing);
    }
  }

  for (const pur of purchases) {
    if (!isDateInRange(pur.date, start, end)) continue;
    const existing = map.get(pur.productId);
    if (existing) {
      existing.unitsPurchased += pur.quantity;
      existing.purchaseSpend += pur.totalAmount;
    }
  }

  return Array.from(map.values())
    .map((row) => ({
      ...row,
      marginPct: row.revenue > 0 ? (row.grossProfit / row.revenue) * 100 : 0,
    }))
    .sort((a, b) => b.revenue - a.revenue);
}

export interface LapakBreakdownRow {
  lapakId: string;
  lapakName: string;
  area: string;
  invoiceCount: number;
  unitsBought: number;
  totalRevenue: number;
  grossProfit: number;
  outstandingDebt: number;
}

export function calculateLapakBreakdown(
  lapaks: LapakCustomer[],
  sales: SaleTransaction[],
  start: string,
  end: string
): LapakBreakdownRow[] {
  const lapakAreaMap = new Map(lapaks.map((l) => [l.id, l.area]));
  const map = new Map<string, LapakBreakdownRow>();

  for (const s of sales) {
    if (!isDateInRange(s.date, start, end)) continue;
    const row = map.get(s.lapakId) || {
      lapakId: s.lapakId,
      lapakName: s.lapakName,
      area: lapakAreaMap.get(s.lapakId) || '-',
      invoiceCount: 0,
      unitsBought: 0,
      totalRevenue: 0,
      grossProfit: 0,
      outstandingDebt: 0,
    };
    row.invoiceCount += 1;
    row.unitsBought += s.items.reduce((acc, it) => acc + it.quantity, 0);
    row.totalRevenue += s.totalAmount;
    row.grossProfit += s.grossProfit;
    row.outstandingDebt += Math.max(0, s.totalAmount - s.paidAmount);
    map.set(s.lapakId, row);
  }

  return Array.from(map.values()).sort((a, b) => b.totalRevenue - a.totalRevenue);
}

export interface DailySeriesPoint {
  date: string;
  revenue: number;
  cogsAndExpense: number;
  netProfit: number;
}

export function buildDailyTrend(
  sales: SaleTransaction[],
  expenses: OperationalExpense[],
  days = 10
): DailySeriesPoint[] {
  const points: DailySeriesPoint[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = daysAgoISO(i);
    const daySales = sales.filter((s) => s.date === d);
    const dayExpenses = expenses.filter((e) => e.date === d);

    const revenue = daySales.reduce((acc, s) => acc + s.totalAmount, 0);
    const cogs = daySales.reduce((acc, s) => acc + s.totalCost, 0);
    const exp = dayExpenses.reduce((acc, e) => acc + e.amount, 0);

    points.push({
      date: d,
      revenue,
      cogsAndExpense: cogs + exp,
      netProfit: revenue - cogs - exp,
    });
  }
  return points;
}
