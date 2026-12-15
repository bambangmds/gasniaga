import React, { useMemo, useState } from 'react';
import { ArrowDownRight, Download, Flame, Printer, TrendingUp, Wallet } from 'lucide-react';
import { useGasStore } from '../context/GasStoreContext';
import { PeriodPreset } from '../types/gas';
import {
  calculateLapakBreakdown,
  calculateProductBreakdown,
  calculateProfitLoss,
  EXPENSE_CATEGORIES,
  getDateRangeForPreset,
} from '../utils/calculations';
import { daysAgoISO, downloadCSV, formatDateID, formatNumber, formatRp, toISODate } from '../utils/format';

const PRESETS: Array<{ id: PeriodPreset; label: string }> = [
  { id: 'today', label: 'Hari Ini' },
  { id: '7d', label: '7 Hari' },
  { id: 'this_month', label: 'Bulan Ini' },
  { id: 'last_month', label: 'Bulan Lalu' },
  { id: 'all', label: 'Semua' },
  { id: 'custom', label: 'Kustom' },
];

export const ProfitLossReportView: React.FC = () => {
  const { data } = useGasStore();
  const [preset, setPreset] = useState<PeriodPreset>('this_month');
  const [customStart, setCustomStart] = useState(daysAgoISO(29));
  const [customEnd, setCustomEnd] = useState(toISODate(new Date()));

  const range = useMemo(
    () => getDateRangeForPreset(preset, customStart, customEnd),
    [preset, customStart, customEnd]
  );

  const pnl = useMemo(
    () => calculateProfitLoss(data.sales, data.purchases, data.expenses, range.start, range.end),
    [data.sales, data.purchases, data.expenses, range.start, range.end]
  );

  const productBreakdown = useMemo(
    () =>
      calculateProductBreakdown(data.products, data.sales, data.purchases, range.start, range.end),
    [data.products, data.sales, data.purchases, range.start, range.end]
  );

  const lapakBreakdown = useMemo(
    () => calculateLapakBreakdown(data.lapaks, data.sales, range.start, range.end),
    [data.lapaks, data.sales, range.start, range.end]
  );

  const handleExportCSV = () => {
    const rows: (string | number)[][] = [
      ['LAPORAN LABA RUGI - ' + data.businessName],
      ['Periode', preset === 'all' ? 'Semua Waktu' : `${range.start} s.d. ${range.end}`],
      [],
      ['Komponen Keuangan', 'Nominal (Rp)'],
      ['Penjualan Kotor ke Lapak', pnl.grossSales],
      ['Potongan / Diskon Penjualan', -pnl.totalDiscount],
      ['Pendapatan Bersih (Omzet)', pnl.netRevenue],
      ['Harga Pokok Penjualan (HPP Gas Pertamina)', -pnl.cogsSold],
      ['Laba Kotor', pnl.grossProfit],
      ['Margin Laba Kotor (%)', `${pnl.grossMarginPct.toFixed(2)}%`],
      [],
      ['Beban Operasional', 'Nominal (Rp)'],
      ...EXPENSE_CATEGORIES.map((cat) => [cat, pnl.expensesByCategory[cat] || 0]),
      ['Total Beban Operasional', -pnl.totalExpenses],
      ['LABA / RUGI BERSIH', pnl.netProfit],
      ['Margin Laba Bersih (%)', `${pnl.netMarginPct.toFixed(2)}%`],
      [],
      ['Performa per Jenis Gas', 'Tabung Terjual', 'Omzet (Rp)', 'HPP (Rp)', 'Laba Kotor (Rp)'],
      ...productBreakdown.map((p) => [
        p.productName,
        p.unitsSold,
        Math.round(p.revenue),
        p.cogs,
        Math.round(p.grossProfit),
      ]),
      [],
      ['Performa per Lapak', 'Jumlah Faktur', 'Tabung Dibeli', 'Omzet (Rp)', 'Laba Kotor (Rp)', 'Piutang (Rp)'],
      ...lapakBreakdown.map((l) => [
        l.lapakName,
        l.invoiceCount,
        l.unitsBought,
        l.totalRevenue,
        l.grossProfit,
        l.outstandingDebt,
      ]),
    ];

    downloadCSV(`laporan-laba-rugi-${range.start}-sd-${range.end}.csv`, rows);
  };

  const isProfit = pnl.netProfit >= 0;

  return (
    <div className="space-y-6">
      {/* Filter & Export Bar */}
      <div className="no-print flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-white border border-slate-200/80 rounded-xl shadow-2xs">
            {PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPreset(p.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  preset === p.id
                    ? 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {preset === 'custom' && (
            <div className="flex items-center gap-2 text-xs">
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white font-mono-num text-xs"
              />
              <span className="text-slate-400">s.d.</span>
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white font-mono-num text-xs"
              />
            </div>
          )}
        </div>

        <div className="flex items-center gap-2.5 self-start xl:self-auto">
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-emerald-200 bg-emerald-50/70 text-emerald-700 text-xs sm:text-sm font-semibold hover:bg-emerald-100/70 transition-colors whitespace-nowrap"
          >
            <Download className="h-4 w-4 text-emerald-600" />
            <span>Unduh CSV</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 text-white text-xs sm:text-sm font-semibold hover:from-blue-700 hover:to-cyan-700 shadow-sm shadow-blue-600/20 transition-all whitespace-nowrap"
          >
            <Printer className="h-4 w-4" />
            <span>Cetak Laporan</span>
          </button>
        </div>
      </div>

      {/* 4-Column Vibrant KPI Strip */}
      <div className="no-print grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-600 via-blue-700 to-cyan-600 text-white p-5 flex flex-col justify-between shadow-lg shadow-blue-600/20">
          <div className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/15 blur-xl" />
          <div className="relative flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-blue-100">Pendapatan Bersih</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/20 border border-white/25 text-white backdrop-blur-xs">
              <TrendingUp className="h-4 w-4" />
            </span>
          </div>
          <div className="relative mt-3">
            <div className="font-mono-num text-2xl font-bold text-white tracking-tight">
              {formatRp(pnl.netRevenue)}
            </div>
            <div className="mt-1 text-xs text-blue-100/90 font-mono-num">
              {formatNumber(pnl.totalUnitsSold)} tabung · {pnl.salesCount} faktur
            </div>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-violet-600 via-purple-600 to-fuchsia-600 text-white p-5 flex flex-col justify-between shadow-lg shadow-purple-600/20">
          <div className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/15 blur-xl" />
          <div className="relative flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-purple-100">HPP Gas Terjual</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/20 border border-white/25 text-white backdrop-blur-xs">
              <ArrowDownRight className="h-4 w-4" />
            </span>
          </div>
          <div className="relative mt-3">
            <div className="font-mono-num text-2xl font-bold text-white tracking-tight">
              {formatRp(pnl.cogsSold)}
            </div>
            <div className="mt-1 text-xs text-purple-100/90 font-mono-num">
              Laba Kotor {formatRp(pnl.grossProfit)} ({pnl.grossMarginPct.toFixed(1)}%)
            </div>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-amber-500 via-orange-500 to-orange-600 text-white p-5 flex flex-col justify-between shadow-lg shadow-orange-500/20">
          <div className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/15 blur-xl" />
          <div className="relative flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-amber-100">Beban Operasional</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/20 border border-white/25 text-white backdrop-blur-xs">
              <Wallet className="h-4 w-4" />
            </span>
          </div>
          <div className="relative mt-3">
            <div className="font-mono-num text-2xl font-bold text-white tracking-tight">
              {formatRp(pnl.totalExpenses)}
            </div>
            <div className="mt-1 text-xs text-amber-100/90 font-mono-num">
              Belanja Pertamina: {formatRp(pnl.totalPertaminaPurchases)}
            </div>
          </div>
        </div>

        <div
          className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${
            isProfit
              ? 'from-emerald-600 via-emerald-600 to-teal-500 shadow-emerald-600/20'
              : 'from-rose-600 via-red-600 to-orange-600 shadow-rose-600/20'
          } text-white p-5 flex flex-col justify-between shadow-lg`}
        >
          <div className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/15 blur-xl" />
          <div className="relative flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-white/90">
              {isProfit ? 'Laba Bersih Usaha' : 'Rugi Bersih Usaha'}
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/20 border border-white/25 text-white backdrop-blur-xs">
              <Flame className="h-4 w-4" />
            </span>
          </div>
          <div className="relative mt-3">
            <div className="font-mono-num text-2xl font-bold text-white tracking-tight">
              {formatRp(pnl.netProfit)}
            </div>
            <div className="mt-1 text-xs text-white/90 font-mono-num">
              Net Margin {pnl.netMarginPct.toFixed(1)}%
            </div>
          </div>
        </div>
      </div>

      {/* Main Statement + Cashflow Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Formal Accounting P&L Statement */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200/80 overflow-hidden print-container">
          <div className="px-6 py-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 bg-gradient-to-r from-[#0B1736] via-[#132959] to-[#0F3460] text-white">
            <div>
              <h2 className="font-display text-lg font-bold text-white">
                Laporan Laba Rugi — {data.businessName}
              </h2>
              <p className="text-xs text-cyan-200/85 mt-0.5">
                Periode:{' '}
                <span className="font-semibold text-white">
                  {preset === 'all'
                    ? 'Semua Waktu'
                    : `${formatDateID(range.start)} — ${formatDateID(range.end)}`}
                </span>
              </p>
            </div>
            <div className="text-left sm:text-right">
              <div className="text-xs text-cyan-200/80">Status Periode</div>
              <div
                className={`font-display font-bold text-sm ${
                  isProfit ? 'text-emerald-300' : 'text-rose-300'
                }`}
              >
                {isProfit ? 'SURPLUS / LABA BERSIH' : 'DEFISIT / RUGI BERSIH'}
              </div>
            </div>
          </div>

          <div className="p-6 space-y-6 text-sm">
            {/* Section I: Pendapatan */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-blue-700 mb-3">
                I. Pendapatan Penjualan ke Lapak
              </h3>
              <div className="space-y-2">
                <div className="flex justify-between text-slate-700">
                  <span>Penjualan Kotor ({formatNumber(pnl.totalUnitsSold)} tabung terjual)</span>
                  <span className="font-mono-num">{formatRp(pnl.grossSales)}</span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>Dikurangi: Potongan / Diskon Nota</span>
                  <span className="font-mono-num">({formatRp(pnl.totalDiscount)})</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-slate-200 font-bold text-slate-900">
                  <span>Pendapatan Bersih (Omzet)</span>
                  <span className="font-mono-num text-blue-700">{formatRp(pnl.netRevenue)}</span>
                </div>
              </div>
            </div>

            {/* Section II: HPP & Laba Kotor */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-700 mb-3">
                II. Harga Pokok Penjualan (Modal Pertamina)
              </h3>
              <div className="space-y-2">
                <div className="flex justify-between text-slate-700">
                  <span>HPP Tabung Gas Terjual</span>
                  <span className="font-mono-num text-rose-600">({formatRp(pnl.cogsSold)})</span>
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-slate-200 font-bold text-slate-900">
                  <div>
                    <span>Laba Kotor (Gross Profit)</span>
                    <span className="ml-2 font-mono-num text-xs font-medium text-slate-500">
                      Margin {pnl.grossMarginPct.toFixed(1)}%
                    </span>
                  </div>
                  <span
                    className={`font-mono-num ${
                      pnl.grossProfit >= 0 ? 'text-emerald-600' : 'text-rose-600'
                    }`}
                  >
                    {formatRp(pnl.grossProfit)}
                  </span>
                </div>
              </div>
            </div>

            {/* Section III: Beban Operasional */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-amber-700 mb-3">
                III. Beban Operasional Distribusi
              </h3>
              <div className="space-y-2">
                {EXPENSE_CATEGORIES.map((cat) => (
                  <div key={cat} className="flex justify-between text-slate-700">
                    <span>{cat}</span>
                    <span className="font-mono-num">
                      {formatRp(pnl.expensesByCategory[cat] || 0)}
                    </span>
                  </div>
                ))}
                <div className="flex justify-between pt-2 border-t border-slate-200 font-semibold text-slate-900">
                  <span>Total Beban Operasional</span>
                  <span className="font-mono-num text-rose-600">
                    ({formatRp(pnl.totalExpenses)})
                  </span>
                </div>
              </div>
            </div>

            {/* Section IV: Net Profit */}
            <div
              className={`rounded-xl p-4 border ${
                isProfit
                  ? 'bg-gradient-to-r from-emerald-50 via-teal-50/80 to-white border-emerald-200'
                  : 'bg-gradient-to-r from-rose-50 via-orange-50/60 to-white border-rose-200'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <div className="font-display font-bold text-base text-slate-900">
                    IV. Laba / Rugi Bersih Usaha
                  </div>
                  <div className="text-xs text-slate-600 mt-0.5">
                    Laba Kotor dikurangi Total Beban Operasional · Net Margin{' '}
                    <span className="font-mono-num font-semibold">
                      {pnl.netMarginPct.toFixed(1)}%
                    </span>
                  </div>
                </div>
                <div
                  className={`font-mono-num text-2xl font-bold ${
                    isProfit ? 'text-emerald-700' : 'text-rose-700'
                  }`}
                >
                  {formatRp(pnl.netProfit)}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side: Arus Kas & Restock Pertamina */}
        <div className="lg:col-span-4 space-y-4">
          <div className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900 rounded-2xl border border-cyan-500/30 p-5 space-y-4 text-white shadow-lg shadow-slate-950/20">
            <div className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-cyan-500/15 blur-2xl" />
            <h3 className="relative font-display text-base font-bold text-white">
              Posisi Kas & Belanja Pertamina
            </h3>
            <p className="relative text-xs text-slate-400">
              Membandingkan uang masuk dari lapak dengan belanja stok ke Pertamina pada periode ini.
            </p>

            <div className="relative space-y-3 text-sm pt-3 border-t border-slate-800">
              <div className="flex justify-between">
                <span className="text-slate-300">Kas Diterima dari Lapak</span>
                <span className="font-mono-num font-semibold text-emerald-400">
                  {formatRp(pnl.cashCollected)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-300">Piutang Belum Tertagih</span>
                <span className="font-mono-num font-semibold text-amber-400">
                  {formatRp(pnl.outstandingReceivables)}
                </span>
              </div>
              <div className="flex justify-between pt-2.5 border-t border-slate-800">
                <span className="text-slate-300">
                  Belanja Pertamina ({formatNumber(pnl.totalUnitsPurchased)} tbg)
                </span>
                <span className="font-mono-num font-semibold text-cyan-300">
                  {formatRp(pnl.totalPertaminaPurchases)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-300">Beban Operasional</span>
                <span className="font-mono-num font-semibold text-rose-300">
                  {formatRp(pnl.totalExpenses)}
                </span>
              </div>
            </div>

            <div className="relative pt-3 border-t border-slate-800 flex justify-between items-center text-sm">
              <span className="font-semibold text-slate-200">Arus Kas Bersih Periode</span>
              <span
                className={`font-mono-num font-bold ${
                  pnl.cashCollected - pnl.totalPertaminaPurchases - pnl.totalExpenses >= 0
                    ? 'text-emerald-400'
                    : 'text-amber-300'
                }`}
              >
                {formatRp(pnl.cashCollected - pnl.totalPertaminaPurchases - pnl.totalExpenses)}
              </span>
            </div>
            <p className="relative text-[11px] text-slate-400 leading-relaxed">
              Catatan: Arus kas bisa bernilai negatif saat Anda menyetok banyak tabung baru dari
              Pertamina yang belum terjual habis ke lapak.
            </p>
          </div>
        </div>
      </div>

      {/* Product & Lapak Profitability Tables */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Per Product */}
        <div className="bg-slate-950 rounded-2xl border border-slate-800/90 overflow-hidden shadow-lg shadow-slate-950/15 text-slate-100">
          <div className="px-5 py-4 border-b border-slate-800/90 bg-gradient-to-r from-slate-900 via-slate-950 to-slate-950">
            <h3 className="font-display text-base font-bold text-white">
              Laba Kotor per Jenis Gas
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-900/90 text-xs font-semibold text-slate-400">
                  <th className="py-3 px-4">Jenis Gas</th>
                  <th className="py-3 px-4 text-right">Terjual</th>
                  <th className="py-3 px-4 text-right">Omzet</th>
                  <th className="py-3 px-4 text-right">Laba Kotor</th>
                  <th className="py-3 px-4 text-right">Margin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 text-sm">
                {productBreakdown.map((row) => (
                  <tr key={row.productId} className="hover:bg-slate-900/75 transition-colors">
                    <td className="py-3 px-4 font-semibold text-white">
                      <span className="inline-flex items-center gap-2">
                        <span
                          className="h-3 w-3 rounded-sm"
                          style={{ backgroundColor: row.colorHex }}
                        />
                        {row.productName}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num text-slate-300">
                      {formatNumber(row.unitsSold)} tbg
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num text-white">
                      {formatRp(row.revenue)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num font-semibold text-emerald-400">
                      {formatRp(row.grossProfit)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono-num text-xs text-slate-400">
                      {row.marginPct.toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Per Lapak */}
        <div className="bg-slate-950 rounded-2xl border border-slate-800/90 overflow-hidden shadow-lg shadow-slate-950/15 text-slate-100">
          <div className="px-5 py-4 border-b border-slate-800/90 bg-gradient-to-r from-slate-900 via-slate-950 to-slate-950">
            <h3 className="font-display text-base font-bold text-white">
              Peringkat Kontribusi Lapak
            </h3>
          </div>
          {lapakBreakdown.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">
              Belum ada transaksi penjualan pada periode ini.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-900/90 text-xs font-semibold text-slate-400">
                    <th className="py-3 px-4">Nama Lapak</th>
                    <th className="py-3 px-4 text-right">Tabung</th>
                    <th className="py-3 px-4 text-right">Omzet</th>
                    <th className="py-3 px-4 text-right">Laba Kotor</th>
                    <th className="py-3 px-4 text-right">Piutang</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80 text-sm">
                  {lapakBreakdown.map((row) => (
                    <tr key={row.lapakId} className="hover:bg-slate-900/75 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-white">{row.lapakName}</div>
                        <div className="text-xs text-slate-400">
                          {row.invoiceCount} faktur · {row.area}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num text-slate-300">
                        {formatNumber(row.unitsBought)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num text-amber-300 font-semibold">
                        {formatRp(row.totalRevenue)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num font-semibold text-emerald-400">
                        {formatRp(row.grossProfit)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num text-xs">
                        {row.outstandingDebt > 0 ? (
                          <span className="font-semibold text-rose-400">
                            {formatRp(row.outstandingDebt)}
                          </span>
                        ) : (
                          <span className="text-emerald-400 font-medium">Lunas</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
