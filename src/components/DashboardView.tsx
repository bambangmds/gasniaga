import React, { useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  CircleAlert,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { useGasStore } from '../context/GasStoreContext';
import { ActiveTab, PeriodPreset } from '../types/gas';
import {
  buildDailyTrend,
  calculateProductBreakdown,
  calculateProfitLoss,
  getDateRangeForPreset,
} from '../utils/calculations';
import { formatCompactRp, formatDateID, formatNumber, formatRp, formatShortDateID } from '../utils/format';
import { GasCylinderIcon } from './GasCylinderIcon';

interface DashboardViewProps {
  onNavigate: (tab: ActiveTab) => void;
  onQuickNewPurchase: (productId?: string) => void;
  onQuickNewSale: () => void;
}

const PERIOD_OPTIONS: Array<{ id: PeriodPreset; label: string }> = [
  { id: 'today', label: 'Hari Ini' },
  { id: '7d', label: '7 Hari' },
  { id: 'this_month', label: 'Bulan Ini' },
  { id: 'all', label: 'Semua' },
];

export const DashboardView: React.FC<DashboardViewProps> = ({
  onNavigate,
  onQuickNewPurchase,
  onQuickNewSale,
}) => {
  const { data } = useGasStore();
  const [period, setPeriod] = useState<PeriodPreset>('this_month');
  const [hoveredDay, setHoveredDay] = useState<string | null>(null);

  const range = useMemo(() => getDateRangeForPreset(period), [period]);

  const pnl = useMemo(
    () => calculateProfitLoss(data.sales, data.purchases, data.expenses, range.start, range.end),
    [data.sales, data.purchases, data.expenses, range.start, range.end]
  );

  const productBreakdown = useMemo(
    () =>
      calculateProductBreakdown(data.products, data.sales, data.purchases, range.start, range.end),
    [data.products, data.sales, data.purchases, range.start, range.end]
  );

  const dailyTrend = useMemo(
    () => buildDailyTrend(data.sales, data.expenses, 10),
    [data.sales, data.expenses]
  );

  const maxChartVal = useMemo(() => {
    const max = Math.max(...dailyTrend.map((d) => Math.max(d.revenue, d.cogsAndExpense)), 100000);
    return max;
  }, [dailyTrend]);

  const inventoryValue = useMemo(
    () => data.products.reduce((acc, p) => acc + p.stock * p.costPrice, 0),
    [data.products]
  );

  const totalUnitsInStock = useMemo(
    () => data.products.reduce((acc, p) => acc + p.stock, 0),
    [data.products]
  );

  const unpaidSales = useMemo(
    () => data.sales.filter((s) => s.paymentStatus !== 'Lunas').slice(0, 5),
    [data.sales]
  );

  const totalReceivablesAll = useMemo(
    () =>
      data.sales.reduce((acc, s) => acc + Math.max(0, s.totalAmount - s.paidAmount), 0),
    [data.sales]
  );

  const recentSales = useMemo(() => data.sales.slice(0, 6), [data.sales]);

  const totalRevenueMix = useMemo(
    () => productBreakdown.reduce((acc, row) => acc + row.revenue, 0),
    [productBreakdown]
  );

  const hoveredPoint = useMemo(
    () => dailyTrend.find((d) => d.date === hoveredDay) || null,
    [dailyTrend, hoveredDay]
  );

  return (
    <div className="space-y-6">
      {/* Workspace Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-sm text-slate-600">
            Pantau arus modal Pertamina, distribusi lapak, stok tabung, dan laba bersih{' '}
            <span className="font-semibold text-slate-900">{data.businessName}</span>.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-white border border-slate-200/80 rounded-xl self-start sm:self-auto shadow-2xs">
          {PERIOD_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setPeriod(opt.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                period === opt.id
                  ? 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* KPI 1: Omzet */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-600 via-blue-700 to-cyan-600 text-white p-5 flex flex-col justify-between shadow-lg shadow-blue-600/20">
          <div className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/15 blur-xl" />
          <div className="relative flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-blue-100">Omzet Penjualan Lapak</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/20 border border-white/25 text-white backdrop-blur-xs">
              <TrendingUp className="h-4 w-4" />
            </span>
          </div>
          <div className="relative mt-3">
            <div className="font-mono-num text-2xl font-bold text-white tracking-tight">
              {formatRp(pnl.netRevenue)}
            </div>
            <div className="mt-1.5 flex items-center gap-2 text-xs text-blue-100/90">
              <span className="font-mono-num font-semibold text-white">
                {formatNumber(pnl.totalUnitsSold)} tabung terjual
              </span>
              <span aria-hidden="true">·</span>
              <span>{pnl.salesCount} faktur</span>
            </div>
          </div>
        </div>

        {/* KPI 2: Modal / HPP */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-violet-600 via-purple-600 to-fuchsia-600 text-white p-5 flex flex-col justify-between shadow-lg shadow-purple-600/20">
          <div className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/15 blur-xl" />
          <div className="relative flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-purple-100">HPP Terjual & Belanja</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/20 border border-white/25 text-white backdrop-blur-xs">
              <ArrowDownRight className="h-4 w-4" />
            </span>
          </div>
          <div className="relative mt-3">
            <div className="font-mono-num text-2xl font-bold text-white tracking-tight">
              {formatRp(pnl.cogsSold)}
            </div>
            <div className="mt-1.5 flex items-center gap-2 text-xs text-purple-100/90">
              <span>Belanja Pertamina:</span>
              <span className="font-mono-num font-semibold text-white">
                {formatCompactRp(pnl.totalPertaminaPurchases)}
              </span>
            </div>
          </div>
        </div>

        {/* KPI 3: Laba Bersih */}
        <div
          className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${
            pnl.netProfit >= 0
              ? 'from-emerald-600 via-emerald-700 to-teal-600 shadow-emerald-600/20'
              : 'from-rose-600 via-red-600 to-orange-600 shadow-rose-600/20'
          } text-white p-5 flex flex-col justify-between shadow-lg`}
        >
          <div className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/15 blur-xl" />
          <div className="relative flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-emerald-100">
              Laba Bersih ({range.label})
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/20 border border-white/25 text-white backdrop-blur-xs">
              <ArrowUpRight className="h-4 w-4" />
            </span>
          </div>
          <div className="relative mt-3">
            <div className="font-mono-num text-2xl font-bold text-white tracking-tight">
              {formatRp(pnl.netProfit)}
            </div>
            <div className="mt-1.5 flex items-center gap-2 text-xs text-white/90">
              <span className="font-mono-num font-semibold text-white">
                Margin {pnl.netMarginPct.toFixed(1)}%
              </span>
              <span aria-hidden="true">·</span>
              <span>Biaya ops {formatCompactRp(pnl.totalExpenses)}</span>
            </div>
          </div>
        </div>

        {/* KPI 4: Nilai Stok & Piutang */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-amber-500 via-orange-500 to-orange-600 text-white p-5 flex flex-col justify-between shadow-lg shadow-amber-500/20">
          <div className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/20 blur-xl" />
          <div className="relative flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-amber-50">Nilai Aset Stok & Piutang</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/20 border border-white/25 text-white backdrop-blur-xs">
              <Wallet className="h-4 w-4" />
            </span>
          </div>
          <div className="relative mt-3">
            <div className="font-mono-num text-2xl font-bold text-white tracking-tight">
              {formatRp(inventoryValue)}
            </div>
            <div className="mt-1.5 flex items-center gap-2 text-xs text-amber-50/95">
              <span className="font-mono-num font-semibold text-white">
                {formatNumber(totalUnitsInStock)} tbg ready
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-semibold">
                Piutang {formatCompactRp(totalReceivablesAll)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Analytics Row: Trend Chart + Gas Mix */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Chart: 10-Day Omzet vs Modal & Biaya */}
        <div className="lg:col-span-7 bg-gradient-to-br from-[#0b2333] via-[#0f2c3f] to-[#091c2a] rounded-2xl border border-cyan-800/45 p-5 sm:p-6 flex flex-col justify-between shadow-lg shadow-cyan-950/20 text-slate-100">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-bold text-white">
                Arus Penjualan vs Modal &amp; Beban (10 Hari Terakhir)
              </h2>
              <p className="text-xs text-cyan-200/75 mt-0.5">
                Arahkan kursor ke batang grafik untuk melihat rincian harian
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-cyan-100/85 shrink-0">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-gradient-to-tr from-teal-400 to-cyan-400" />
                Omzet
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-slate-500" />
                HPP + Biaya
              </span>
            </div>
          </div>

          {/* Interactive Hover Readout */}
          <div className="mt-4 min-h-[38px] flex items-center justify-between rounded-xl bg-slate-950/55 text-white px-4 py-2 text-xs border border-cyan-800/40">
            {hoveredPoint ? (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <span className="font-semibold text-cyan-300">
                  {formatDateID(hoveredPoint.date)}
                </span>
                <span className="text-slate-300">
                  Omzet:{' '}
                  <strong className="font-mono-num text-white">
                    {formatRp(hoveredPoint.revenue)}
                  </strong>
                </span>
                <span className="text-slate-300">
                  HPP + Biaya:{' '}
                  <strong className="font-mono-num text-slate-300">
                    {formatRp(hoveredPoint.cogsAndExpense)}
                  </strong>
                </span>
                <span className="text-slate-300">
                  Laba Bersih:{' '}
                  <strong
                    className={`font-mono-num ${
                      hoveredPoint.netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {formatRp(hoveredPoint.netProfit)}
                  </strong>
                </span>
              </div>
            ) : (
              <span className="text-slate-200">
                Total Laba Kotor ({range.label}):{' '}
                <strong className="font-mono-num text-emerald-400">
                  {formatRp(pnl.grossProfit)}
                </strong>
                {' · '}
                Total Beban:{' '}
                <strong className="font-mono-num text-amber-300">
                  {formatRp(pnl.totalExpenses)}
                </strong>
              </span>
            )}
          </div>

          {/* Custom Responsive Bar Chart */}
          <div className="mt-5 h-56 flex items-end justify-between gap-2 sm:gap-3 pt-4 border-b border-cyan-800/40 pb-2">
            {dailyTrend.map((pt) => {
              const revHeightPct = Math.max(4, Math.round((pt.revenue / maxChartVal) * 100));
              const costHeightPct = Math.max(
                4,
                Math.round((pt.cogsAndExpense / maxChartVal) * 100)
              );
              const isHovered = hoveredDay === pt.date;

              return (
                <div
                  key={pt.date}
                  onMouseEnter={() => setHoveredDay(pt.date)}
                  onMouseLeave={() => setHoveredDay(null)}
                  className={`flex-1 h-full flex flex-col justify-end items-center group cursor-pointer rounded-xl px-0.5 transition-colors ${
                    isHovered ? 'bg-cyan-900/35' : ''
                  }`}
                >
                  <div className="w-full h-[170px] flex items-end justify-center gap-1">
                    <div
                      style={{ height: `${pt.revenue > 0 ? revHeightPct : 2}%` }}
                      className={`w-2.5 sm:w-3.5 rounded-t-md transition-all duration-150 ${
                        pt.revenue > 0
                          ? isHovered
                            ? 'bg-gradient-to-t from-teal-500 to-cyan-300'
                            : 'bg-gradient-to-t from-teal-600 to-cyan-400'
                          : 'bg-cyan-950/80'
                      }`}
                    />
                    <div
                      style={{ height: `${pt.cogsAndExpense > 0 ? costHeightPct : 2}%` }}
                      className={`w-2.5 sm:w-3.5 rounded-t-md transition-all duration-150 ${
                        pt.cogsAndExpense > 0
                          ? isHovered
                            ? 'bg-slate-400'
                            : 'bg-slate-600'
                          : 'bg-cyan-950/80'
                      }`}
                    />
                  </div>
                  <span className="mt-2 font-mono-num text-[10px] sm:text-[11px] text-cyan-200/75 whitespace-nowrap">
                    {formatShortDateID(pt.date)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Gas Mix Breakdown */}
        <div className="lg:col-span-5 bg-gradient-to-br from-[#0b2333] via-[#0f2c3f] to-[#091c2a] rounded-2xl border border-cyan-800/45 p-5 sm:p-6 flex flex-col justify-between shadow-lg shadow-cyan-950/20 text-slate-100">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold text-white">
                Kontribusi per Jenis Gas
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('report')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-300 hover:text-cyan-200 whitespace-nowrap"
              >
                <span>Buka Laporan</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
            <p className="text-xs text-cyan-200/75 mt-0.5">
              Porsi omzet &amp; laba kotor berdasarkan tipe tabung ({range.label})
            </p>

            <div className="mt-5 space-y-4">
              {productBreakdown.map((item) => {
                const sharePct =
                  totalRevenueMix > 0 ? Math.round((item.revenue / totalRevenueMix) * 100) : 0;
                return (
                  <div key={item.productId} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="h-3 w-3 rounded-sm shrink-0"
                          style={{ backgroundColor: item.colorHex }}
                        />
                        <span className="font-semibold text-white truncate">
                          {item.productName}
                        </span>
                        <span className="font-mono-num text-xs text-cyan-200/70 whitespace-nowrap">
                          {formatNumber(item.unitsSold)} tbg
                        </span>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="font-mono-num font-semibold text-amber-300">
                          {formatCompactRp(item.revenue)}
                        </span>
                      </div>
                    </div>

                    <div className="h-2.5 w-full rounded-full bg-slate-950/70 border border-cyan-900/40 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${Math.max(item.revenue > 0 ? 4 : 0, sharePct)}%`,
                          backgroundColor: item.colorHex,
                        }}
                      />
                    </div>

                    <div className="flex items-center justify-between text-xs text-cyan-200/75">
                      <span>Porsi {sharePct}%</span>
                      <span className="font-mono-num text-emerald-400 font-semibold">
                        Laba kotor {formatRp(item.grossProfit)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-cyan-800/45 flex items-center justify-between text-xs text-cyan-100/80">
            <span>Margin kotor rata-rata</span>
            <span className="font-mono-num font-bold text-cyan-300">
              {pnl.grossMarginPct.toFixed(1)}%
            </span>
          </div>
        </div>
      </div>

      {/* Inventory & Stock Status Cards */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display text-base font-bold text-slate-900">
            Stok Tabung Gas Siap Distribusi
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('stock')}
            className="text-xs font-semibold text-blue-600 hover:text-blue-700 whitespace-nowrap"
          >
            Kelola Harga & Stok
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {data.products.map((prod, idx) => {
            const isLow = prod.stock <= prod.minStock;
            const marginUnit = prod.sellPrice - prod.costPrice;

            // Distinct card background & border color palettes per index
            const CARD_ACCENTS = [
              {
                bg: 'bg-gradient-to-br from-blue-950/90 via-slate-900 to-slate-950 text-white border-blue-500/40 shadow-lg shadow-blue-950/20',
                title: 'text-white',
                subtitle: 'text-cyan-300',
                num: 'text-white',
                label: 'text-slate-300',
                border: 'border-slate-800',
              },
              {
                bg: 'bg-gradient-to-br from-emerald-950/90 via-slate-900 to-slate-950 text-white border-emerald-500/40 shadow-lg shadow-emerald-950/20',
                title: 'text-white',
                subtitle: 'text-emerald-300',
                num: 'text-white',
                label: 'text-slate-300',
                border: 'border-slate-800',
              },
              {
                bg: 'bg-gradient-to-br from-purple-950/90 via-slate-900 to-slate-950 text-white border-purple-500/40 shadow-lg shadow-purple-950/20',
                title: 'text-white',
                subtitle: 'text-fuchsia-300',
                num: 'text-white',
                label: 'text-slate-300',
                border: 'border-slate-800',
              },
              {
                bg: 'bg-gradient-to-br from-amber-950/90 via-slate-900 to-slate-950 text-white border-amber-500/40 shadow-lg shadow-amber-950/20',
                title: 'text-white',
                subtitle: 'text-amber-300',
                num: 'text-white',
                label: 'text-slate-300',
                border: 'border-slate-800',
              },
            ];
            const pal = CARD_ACCENTS[idx % CARD_ACCENTS.length];

            return (
              <div
                key={prod.id}
                className={`rounded-2xl border ${pal.bg} p-5 flex flex-col justify-between`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border"
                      style={{
                        backgroundColor: `${prod.colorHex}18`,
                        borderColor: `${prod.colorHex}30`,
                      }}
                    >
                      <GasCylinderIcon color={prod.colorHex} size={26} />
                    </div>
                    <div className="min-w-0">
                      <div className={`font-semibold text-sm ${pal.title} truncate`}>
                        {prod.name}
                      </div>
                      <div className={`text-xs ${pal.subtitle} truncate`}>{prod.subtitle}</div>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-baseline justify-between">
                  <div>
                    <div className={`font-mono-num text-2xl font-bold ${pal.num}`}>
                      {formatNumber(prod.stock)}
                      <span className={`ml-1 text-xs font-medium ${pal.label}`}>tabung</span>
                    </div>
                    {isLow ? (
                      <div className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-amber-300">
                        <CircleAlert className="h-3.5 w-3.5" />
                        <span>Stok menipis (min {prod.minStock})</span>
                      </div>
                    ) : (
                      <div className="mt-1 text-xs text-emerald-300 font-semibold">
                        Stok tersedia aman
                      </div>
                    )}
                  </div>
                </div>

                <div className={`mt-4 pt-3 border-t ${pal.border} space-y-1 text-xs`}>
                  <div className="flex justify-between text-slate-300">
                    <span>Modal Pertamina</span>
                    <span className="font-mono-num text-slate-200 font-medium">
                      {formatRp(prod.costPrice)}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>Harga Lapak</span>
                    <span className="font-mono-num text-amber-300 font-semibold">
                      {formatRp(prod.sellPrice)}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>Untung / tabung</span>
                    <span className="font-mono-num text-emerald-300 font-semibold">
                      +{formatRp(marginUnit)}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onQuickNewPurchase(prod.id)}
                  style={{
                    color: prod.colorHex,
                    borderColor: `${prod.colorHex}45`,
                  }}
                  className="mt-3 w-full py-2 px-3 rounded-xl border bg-white text-xs font-semibold hover:bg-slate-50 transition-colors"
                >
                  Belanja Stok dari Pertamina
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom Row: Recent Sales + Unpaid Lapak Receivables */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recent Sales */}
        <div className="lg:col-span-7 bg-slate-950 rounded-2xl border border-slate-800/90 overflow-hidden shadow-lg shadow-slate-950/15 text-slate-100">
          <div className="px-5 py-4 border-b border-slate-800/90 flex items-center justify-between bg-gradient-to-r from-slate-900 via-slate-950 to-slate-950">
            <h2 className="font-display text-base font-bold text-white">
              Penjualan Lapak Terbaru
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('sales')}
              className="text-xs font-semibold text-cyan-400 hover:text-cyan-300 whitespace-nowrap"
            >
              Lihat Semua
            </button>
          </div>

          {recentSales.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm text-slate-300">Belum ada transaksi penjualan ke lapak.</p>
              <button
                type="button"
                onClick={onQuickNewSale}
                className="mt-3 px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 text-white text-xs font-semibold hover:from-blue-700 hover:to-cyan-700"
              >
                Catat Penjualan Pertama
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-[11px] font-semibold text-slate-400 bg-slate-900/90">
                    <th className="py-3 px-4">Faktur &amp; Lapak</th>
                    <th className="py-3 px-4">Item Gas</th>
                    <th className="py-3 px-4 text-right">Omzet</th>
                    <th className="py-3 px-4 text-right">Laba Kotor</th>
                    <th className="py-3 px-4 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80 text-sm">
                  {recentSales.map((sale) => (
                    <tr key={sale.id} className="hover:bg-slate-900/75 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-white">{sale.lapakName}</div>
                        <div className="text-xs text-slate-400 font-mono-num">
                          {sale.invoiceNo} · {formatDateID(sale.date)}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-300">
                        {sale.items.map((it) => `${it.productName} (${it.quantity})`).join(', ')}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num font-semibold text-amber-300 whitespace-nowrap">
                        {formatRp(sale.totalAmount)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num font-semibold text-emerald-400 whitespace-nowrap">
                        +{formatRp(sale.grossProfit)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <span
                          className={`text-xs font-semibold ${
                            sale.paymentStatus === 'Lunas'
                              ? 'text-emerald-400'
                              : sale.paymentStatus === 'Sebagian'
                              ? 'text-amber-400'
                              : 'text-rose-400'
                          }`}
                        >
                          {sale.paymentStatus}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Unpaid Lapak Receivables */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-amber-50/70 to-white">
            <h2 className="font-display text-base font-bold text-slate-900">
              Tagihan & Piutang Lapak
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('sales')}
              className="text-xs font-semibold text-amber-700 hover:text-amber-800 whitespace-nowrap"
            >
              Kelola Piutang
            </button>
          </div>

          {unpaidSales.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm font-medium text-emerald-700">
                Semua faktur lapak sudah lunas.
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Tidak ada tagihan tempo yang tertunda saat ini.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {unpaidSales.map((sale) => {
                const remaining = Math.max(0, sale.totalAmount - sale.paidAmount);
                return (
                  <div
                    key={sale.id}
                    className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-amber-50/35 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-slate-900 truncate">
                        {sale.lapakName}
                      </div>
                      <div className="text-xs text-slate-500 font-mono-num">
                        {sale.invoiceNo} · {formatDateID(sale.date)}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-mono-num text-sm font-bold text-rose-600">
                        {formatRp(remaining)}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        dari {formatRp(sale.totalAmount)}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
