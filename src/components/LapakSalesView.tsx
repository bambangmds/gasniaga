import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  CircleDollarSign,
  Download,
  FileText,
  Plus,
  Search,
  ShoppingCart,
  Trash2,
  TrendingUp,
  Wallet,
  X,
} from 'lucide-react';
import { useGasStore } from '../context/GasStoreContext';
import { PaymentStatus, SaleTransaction } from '../types/gas';
import { downloadCSV, formatDateID, formatNumber, formatRp, toISODate } from '../utils/format';
import { SaleDocumentsModal } from './SaleDocumentsModal';

interface LapakSalesViewProps {
  openModalTrigger?: number;
}

interface CartLine {
  productId: string;
  quantity: string;
  unitPrice: string;
}

export const LapakSalesView: React.FC<LapakSalesViewProps> = ({ openModalTrigger }) => {
  const { data, addSale, addLapak, settleSaleDebt, deleteSale } = useGasStore();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | PaymentStatus>('all');
  const [showModal, setShowModal] = useState(false);
  const [invoiceModalSale, setInvoiceModalSale] = useState<SaleTransaction | null>(null);
  const [settleSale, setSettleSale] = useState<SaleTransaction | null>(null);
  const [settleAmount, setSettleAmount] = useState('');

  const [date, setDate] = useState(toISODate(new Date()));
  const [invoiceNo, setInvoiceNo] = useState('');
  const [lapakId, setLapakId] = useState(data.lapaks[0]?.id || '');
  const [showQuickLapak, setShowQuickLapak] = useState(false);
  const [quickLapakName, setQuickLapakName] = useState('');
  const [quickLapakArea, setQuickLapakArea] = useState('');
  const [items, setItems] = useState<CartLine[]>([
    {
      productId: data.products[0]?.id || 'lpg-3kg',
      quantity: '20',
      unitPrice: String(data.products[0]?.sellPrice || 19200),
    },
  ]);
  const [discount, setDiscount] = useState('0');
  const [paymentMode, setPaymentMode] = useState<'lunas' | 'tempo' | 'dp'>('lunas');
  const [dpAmount, setDpAmount] = useState('0');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const lastTriggerRef = useRef<number>(0);

  const openNewSaleModal = () => {
    const defaultProd = data.products[0];
    setDate(toISODate(new Date()));
    setInvoiceNo(
      `INV-LPK-${new Date().toISOString().slice(2, 10).replace(/-/g, '')}-${String(
        data.sales.length + 1
      ).padStart(2, '0')}`
    );
    setLapakId(data.lapaks[0]?.id || '');
    setShowQuickLapak(data.lapaks.length === 0);
    setQuickLapakName('');
    setQuickLapakArea('');
    setItems([
      {
        productId: defaultProd?.id || 'lpg-3kg',
        quantity: '20',
        unitPrice: String(defaultProd?.sellPrice || 19200),
      },
    ]);
    setDiscount('0');
    setPaymentMode('lunas');
    setDpAmount('0');
    setNotes('');
    setFormError(null);
    setShowModal(true);
  };

  useEffect(() => {
    if (
      openModalTrigger &&
      openModalTrigger > 0 &&
      openModalTrigger !== lastTriggerRef.current
    ) {
      lastTriggerRef.current = openModalTrigger;
      openNewSaleModal();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openModalTrigger]);

  const filteredSales = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.sales.filter((s) => {
      if (statusFilter !== 'all' && s.paymentStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        s.lapakName.toLowerCase().includes(q) ||
        s.invoiceNo.toLowerCase().includes(q) ||
        s.items.some((it) => it.productName.toLowerCase().includes(q))
      );
    });
  }, [data.sales, search, statusFilter]);

  const summary = useMemo(() => {
    return filteredSales.reduce(
      (acc, s) => {
        acc.revenue += s.totalAmount;
        acc.profit += s.grossProfit;
        acc.receivable += Math.max(0, s.totalAmount - s.paidAmount);
        return acc;
      },
      { revenue: 0, profit: 0, receivable: 0 }
    );
  }, [filteredSales]);

  const calcPreview = useMemo(() => {
    let subtotal = 0;
    let totalCost = 0;
    for (const line of items) {
      const prod = data.products.find((p) => p.id === line.productId);
      const qty = Math.max(0, Math.round(Number(line.quantity) || 0));
      const price = Math.max(0, Math.round(Number(line.unitPrice) || 0));
      subtotal += qty * price;
      if (prod) {
        totalCost += qty * prod.costPrice;
      }
    }
    const disc = Math.max(0, Math.min(subtotal, Math.round(Number(discount) || 0)));
    const total = Math.max(0, subtotal - disc);
    const grossProfit = total - totalCost;
    return { subtotal, disc, total, totalCost, grossProfit };
  }, [items, discount, data.products]);

  const handleLineProductChange = (idx: number, nextProdId: string) => {
    const prod = data.products.find((p) => p.id === nextProdId);
    setItems((prev) =>
      prev.map((line, i) =>
        i === idx
          ? {
              ...line,
              productId: nextProdId,
              unitPrice: prod ? String(prod.sellPrice) : line.unitPrice,
            }
          : line
      )
    );
  };

  const handleAddLine = () => {
    const prod =
      data.products.find((p) => !items.some((it) => it.productId === p.id)) || data.products[0];
    if (!prod) return;
    setItems((prev) => [
      ...prev,
      {
        productId: prod.id,
        quantity: '10',
        unitPrice: String(prod.sellPrice),
      },
    ]);
  };

  const handleRemoveLine = (idx: number) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmitSale = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setFormError(null);
    setIsSubmitting(true);

    try {
      let targetLapakId = lapakId;
      if (showQuickLapak) {
        if (!quickLapakName.trim()) {
          setFormError('Isi nama lapak baru terlebih dahulu.');
          return;
        }
        const created = await addLapak({
          name: quickLapakName.trim(),
          ownerName: '',
          phone: '',
          area: quickLapakArea.trim() || 'Sekitar Agen',
          address: '',
        });
        if (!created) {
          setFormError('Gagal menambahkan lapak baru ke database.');
          return;
        }
        targetLapakId = created.id;
      }

      const paidAmount =
        paymentMode === 'lunas'
          ? calcPreview.total
          : paymentMode === 'tempo'
          ? 0
          : Math.max(0, Math.round(Number(dpAmount) || 0));

      const result = await addSale({
        date,
        invoiceNo,
        lapakId: targetLapakId,
        items: items.map((line) => ({
          productId: line.productId,
          quantity: Math.max(0, Math.round(Number(line.quantity) || 0)),
          unitPrice: Math.max(0, Math.round(Number(line.unitPrice) || 0)),
        })),
        discount: calcPreview.disc,
        paidAmount,
        notes,
      });

      if (!result.ok) {
        setFormError(result.error || 'Transaksi gagal disimpan.');
        return;
      }
      setShowModal(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmSettle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settleSale || isSubmitting) return;
    const amt = Math.max(0, Math.round(Number(settleAmount) || 0));
    if (amt <= 0) return;
    setIsSubmitting(true);
    try {
      const result = await settleSaleDebt(settleSale.id, amt);
      if (result.ok) {
        setSettleSale(null);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleExportSalesCSV = () => {
    const rows: (string | number)[][] = [
      ['REKAP PENJUALAN GAS KE LAPAK - ' + data.businessName],
      ['Tanggal Ekspor', toISODate(new Date())],
      [],
      [
        'Tanggal',
        'No. Faktur',
        'Nama Lapak',
        'Rincian Tabung',
        'Total Tabung',
        'Subtotal (Rp)',
        'Diskon (Rp)',
        'Total Tagihan (Rp)',
        'HPP (Rp)',
        'Laba Kotor (Rp)',
        'Sudah Dibayar (Rp)',
        'Sisa Piutang (Rp)',
        'Status',
      ],
      ...filteredSales.map((sale) => {
        const totalUnits = sale.items.reduce((acc, it) => acc + it.quantity, 0);
        const itemSummary = sale.items
          .map((it) => `${it.productName} (${it.quantity} x ${it.unitPrice})`)
          .join('; ');
        const remaining = Math.max(0, sale.totalAmount - sale.paidAmount);
        return [
          sale.date,
          sale.invoiceNo,
          sale.lapakName,
          itemSummary,
          totalUnits,
          sale.subtotal,
          sale.discount,
          sale.totalAmount,
          sale.totalCost,
          sale.grossProfit,
          sale.paidAmount,
          remaining,
          sale.paymentStatus,
        ];
      }),
    ];
    downloadCSV(`rekap-penjualan-lapak-${toISODate(new Date())}.csv`, rows);
  };

  return (
    <div className="space-y-6">
      <div className={invoiceModalSale ? 'no-print space-y-6' : 'space-y-6'}>
      {/* Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama lapak atau no. faktur..."
              className="pl-9 pr-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm w-64 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="inline-flex items-center gap-1 p-1 bg-white border border-slate-200/80 rounded-xl shadow-2xs">
            {(['all', 'Lunas', 'Sebagian', 'Piutang'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  statusFilter === status
                    ? 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                {status === 'all' ? 'Semua' : status}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-auto">
          <button
            type="button"
            onClick={handleExportSalesCSV}
            disabled={filteredSales.length === 0}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 text-emerald-700 text-xs sm:text-sm font-semibold hover:bg-emerald-100/70 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
          >
            <Download className="h-4 w-4 text-emerald-600" />
            <span>Rekap CSV</span>
          </button>

          <button
            type="button"
            onClick={openNewSaleModal}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 text-white text-sm font-semibold hover:from-blue-700 hover:to-cyan-700 shadow-sm shadow-blue-600/20 transition-all whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>Catat Penjualan ke Lapak</span>
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-600 via-indigo-600 to-cyan-600 text-white p-5 flex items-center justify-between gap-3 shadow-lg shadow-blue-600/20">
          <div className="pointer-events-none absolute -right-5 -top-5 h-20 w-20 rounded-full bg-white/15 blur-xl" />
          <div className="relative">
            <div className="text-xs font-semibold text-blue-100">Omzet Terfilter</div>
            <div className="mt-1 font-mono-num text-2xl font-bold text-white">
              {formatRp(summary.revenue)}
            </div>
          </div>
          <div className="relative h-10 w-10 rounded-xl bg-white/20 border border-white/25 text-white flex items-center justify-center shrink-0">
            <CircleDollarSign className="h-5 w-5" />
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-600 text-white p-5 flex items-center justify-between gap-3 shadow-lg shadow-emerald-600/20">
          <div className="pointer-events-none absolute -right-5 -top-5 h-20 w-20 rounded-full bg-white/15 blur-xl" />
          <div className="relative">
            <div className="text-xs font-semibold text-emerald-100">Laba Kotor (Omzet - HPP)</div>
            <div className="mt-1 font-mono-num text-2xl font-bold text-white">
              +{formatRp(summary.profit)}
            </div>
          </div>
          <div className="relative h-10 w-10 rounded-xl bg-white/20 border border-white/25 text-white flex items-center justify-center shrink-0">
            <TrendingUp className="h-5 w-5" />
          </div>
        </div>

        <div
          className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${
            summary.receivable > 0
              ? 'from-rose-600 via-pink-600 to-orange-500 shadow-rose-600/20'
              : 'from-slate-800 via-slate-900 to-slate-950 shadow-slate-900/20'
          } text-white p-5 flex items-center justify-between gap-3 shadow-lg`}
        >
          <div className="pointer-events-none absolute -right-5 -top-5 h-20 w-20 rounded-full bg-white/15 blur-xl" />
          <div className="relative">
            <div className="text-xs font-semibold text-rose-100">Sisa Piutang Lapak</div>
            <div className="mt-1 font-mono-num text-2xl font-bold text-white">
              {formatRp(summary.receivable)}
            </div>
          </div>
          <div className="relative h-10 w-10 rounded-xl bg-white/20 border border-white/25 text-white flex items-center justify-center shrink-0">
            <Wallet className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* Sales Table */}
      <div className="bg-slate-950 rounded-2xl border border-slate-800/90 overflow-hidden shadow-lg shadow-slate-950/15 text-slate-100">
        {filteredSales.length === 0 ? (
          <div className="p-10 text-center">
            <ShoppingCart className="h-8 w-8 text-blue-400/70 mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-200">
              Belum ada transaksi penjualan ke lapak
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Catat pengiriman tabung ke lapak-lapak untuk menghitung omzet, piutang, dan laba
              otomatis.
            </p>
            <button
              type="button"
              onClick={openNewSaleModal}
              className="mt-4 px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 text-white text-xs font-semibold hover:from-blue-700 hover:to-cyan-700"
            >
              Catat Penjualan Pertama
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-900/90 text-xs font-semibold text-slate-400">
                  <th className="py-3.5 px-5">Faktur &amp; Lapak</th>
                  <th className="py-3.5 px-4">Rincian Tabung</th>
                  <th className="py-3.5 px-4 text-right">Total Tagihan</th>
                  <th className="py-3.5 px-4 text-right">Laba Kotor</th>
                  <th className="py-3.5 px-4 text-right">Pembayaran</th>
                  <th className="py-3.5 px-5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 text-sm">
                {filteredSales.map((sale) => {
                  const remaining = Math.max(0, sale.totalAmount - sale.paidAmount);
                  return (
                    <tr key={sale.id} className="hover:bg-slate-900/75 transition-colors">
                      <td className="py-3.5 px-5">
                        <div className="font-semibold text-white">{sale.lapakName}</div>
                        <div className="text-xs text-slate-400 font-mono-num">
                          {sale.invoiceNo} · {formatDateID(sale.date)}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-300">
                        <div className="space-y-0.5">
                          {sale.items.map((it, idx) => (
                            <div key={idx}>
                              <span className="font-medium text-slate-100">{it.productName}</span>{' '}
                              <span className="font-mono-num text-slate-400">
                                × {it.quantity} ({formatRp(it.unitPrice)})
                              </span>
                            </div>
                          ))}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono-num font-bold text-amber-300 whitespace-nowrap">
                        {formatRp(sale.totalAmount)}
                        {sale.discount > 0 && (
                          <div className="text-[11px] font-normal text-slate-400">
                            Diskon {formatRp(sale.discount)}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono-num font-semibold text-emerald-400 whitespace-nowrap">
                        +{formatRp(sale.grossProfit)}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div
                          className={`text-xs font-semibold ${
                            sale.paymentStatus === 'Lunas'
                              ? 'text-emerald-400'
                              : sale.paymentStatus === 'Sebagian'
                              ? 'text-amber-400'
                              : 'text-rose-400'
                          }`}
                        >
                          {sale.paymentStatus}
                        </div>
                        {remaining > 0 && (
                          <div className="text-[11px] font-mono-num text-rose-400">
                            Sisa {formatRp(remaining)}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {remaining > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                setSettleSale(sale);
                                setSettleAmount(String(remaining));
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/15 text-emerald-300 text-xs font-semibold hover:bg-emerald-500/25 transition-colors"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>Lunasi</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setInvoiceModalSale(sale)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-cyan-500/35 bg-cyan-500/15 text-cyan-300 text-xs font-semibold hover:bg-cyan-500/25 transition-colors whitespace-nowrap"
                            title="Buka Faktur, Surat Jalan, Kwitansi & Struk"
                          >
                            <FileText className="h-3.5 w-3.5" />
                            <span>Dokumen</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteSale(sale.id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/15 transition-colors"
                            title="Hapus faktur & kembalikan stok"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
      </div>

      {/* New Sale Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-2xl shadow-xl overflow-hidden max-h-[92vh] flex flex-col">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0 bg-gradient-to-r from-[#0B1736] to-[#132959] text-white">
              <h3 className="font-display text-base font-bold">
                Catat Penjualan Gas ke Lapak
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitSale} className="p-6 space-y-4 overflow-y-auto">
              {formError && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-medium text-rose-700">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tanggal Kirim / Jual
                  </label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 font-mono-num text-sm focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nomor Faktur / Nota
                  </label>
                  <input
                    type="text"
                    required
                    value={invoiceNo}
                    onChange={(e) => setInvoiceNo(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 font-mono-num text-sm focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-slate-700">Lapak Tujuan</label>
                  <button
                    type="button"
                    onClick={() => setShowQuickLapak(!showQuickLapak)}
                    className="text-xs font-semibold text-blue-600 hover:text-blue-700"
                  >
                    {showQuickLapak ? 'Pilih Lapak Terdaftar' : '+ Tambah Lapak Baru'}
                  </button>
                </div>

                {showQuickLapak ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      required
                      value={quickLapakName}
                      onChange={(e) => setQuickLapakName(e.target.value)}
                      placeholder="Nama Lapak / Warung"
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-blue-500"
                    />
                    <input
                      type="text"
                      value={quickLapakArea}
                      onChange={(e) => setQuickLapakArea(e.target.value)}
                      placeholder="Area / Pasar (opsional)"
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-blue-500"
                    />
                  </div>
                ) : (
                  <select
                    value={lapakId}
                    onChange={(e) => setLapakId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white focus:outline-none focus:border-blue-500"
                  >
                    {data.lapaks.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.name} ({l.area || 'Umum'})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700">Daftar Tabung Gas</label>
                  <button
                    type="button"
                    onClick={handleAddLine}
                    className="text-xs font-semibold text-blue-600 hover:text-blue-700"
                  >
                    + Tambah Baris Gas
                  </button>
                </div>

                {items.map((line, idx) => {
                  const selectedProd = data.products.find((p) => p.id === line.productId);
                  const lineSub =
                    Math.max(0, Number(line.quantity) || 0) *
                    Math.max(0, Number(line.unitPrice) || 0);

                  return (
                    <div
                      key={idx}
                      className="grid grid-cols-12 gap-2 items-center bg-blue-50/40 p-2.5 rounded-xl border border-blue-100"
                    >
                      <div className="col-span-12 sm:col-span-5">
                        <select
                          value={line.productId}
                          onChange={(e) => handleLineProductChange(idx, e.target.value)}
                          className="w-full px-2.5 py-2 rounded-lg border border-slate-200 bg-white text-xs sm:text-sm focus:outline-none focus:border-blue-500"
                        >
                          {data.products.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name} (Stok: {p.stock})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="col-span-4 sm:col-span-2">
                        <input
                          type="number"
                          min="1"
                          max={selectedProd?.stock || 9999}
                          required
                          value={line.quantity}
                          onChange={(e) =>
                            setItems((prev) =>
                              prev.map((it, i) =>
                                i === idx ? { ...it, quantity: e.target.value } : it
                              )
                            )
                          }
                          placeholder="Qty"
                          className="w-full px-2.5 py-2 rounded-lg border border-slate-200 bg-white font-mono-num text-xs sm:text-sm text-right focus:outline-none focus:border-blue-500"
                        />
                      </div>
                      <div className="col-span-5 sm:col-span-3">
                        <input
                          type="number"
                          min="0"
                          required
                          value={line.unitPrice}
                          onChange={(e) =>
                            setItems((prev) =>
                              prev.map((it, i) =>
                                i === idx ? { ...it, unitPrice: e.target.value } : it
                              )
                            )
                          }
                          placeholder="Harga"
                          className="w-full px-2.5 py-2 rounded-lg border border-slate-200 bg-white font-mono-num text-xs sm:text-sm text-right focus:outline-none focus:border-blue-500"
                        />
                      </div>
                      <div className="col-span-3 sm:col-span-2 flex items-center justify-end gap-1">
                        <span className="font-mono-num text-xs font-semibold text-slate-700 truncate">
                          {formatNumber(lineSub)}
                        </span>
                        {items.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveLine(idx)}
                            className="p-1 text-slate-400 hover:text-rose-600"
                            title="Hapus baris"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Potongan / Diskon (Rp)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={discount}
                    onChange={(e) => setDiscount(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 font-mono-num text-sm focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Status Pembayaran
                  </label>
                  <select
                    value={paymentMode}
                    onChange={(e) => setPaymentMode(e.target.value as 'lunas' | 'tempo' | 'dp')}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm focus:outline-none focus:border-blue-500"
                  >
                    <option value="lunas">Bayar Lunas</option>
                    <option value="dp">Bayar Sebagian (DP)</option>
                    <option value="tempo">Piutang / Tempo</option>
                  </select>
                </div>
                {paymentMode === 'dp' ? (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Nominal DP Diterima (Rp)
                    </label>
                    <input
                      type="number"
                      min="0"
                      max={calcPreview.total}
                      value={dpAmount}
                      onChange={(e) => setDpAmount(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 font-mono-num text-sm focus:outline-none focus:border-blue-500"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Catatan (Opsional)
                    </label>
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Contoh: Transfer / Tunai"
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-blue-500"
                    />
                  </div>
                )}
              </div>

              <div className="rounded-xl bg-gradient-to-r from-[#0B1736] to-[#132959] text-white p-4 space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-300">Total Tagihan ke Lapak</span>
                  <span className="font-mono-num font-bold text-lg">
                    {formatRp(calcPreview.total)}
                  </span>
                </div>
                <div className="flex justify-between text-xs text-slate-300">
                  <span>HPP Modal Pertamina</span>
                  <span className="font-mono-num">{formatRp(calcPreview.totalCost)}</span>
                </div>
                <div className="flex justify-between text-xs pt-1 border-t border-white/15">
                  <span className="text-emerald-300 font-semibold">Estimasi Laba Kotor Faktur Ini</span>
                  <span className="font-mono-num font-bold text-emerald-300">
                    +{formatRp(calcPreview.grossProfit)}
                  </span>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 text-white text-xs font-semibold hover:from-blue-700 hover:to-cyan-700 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? 'Menyimpan...' : 'Simpan Penjualan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Settle Debt Modal */}
      {settleSale && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-sm shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-emerald-600 to-teal-600 text-white">
              <h3 className="font-display text-base font-bold">
                Catat Pelunasan Piutang
              </h3>
              <button
                type="button"
                onClick={() => setSettleSale(null)}
                className="p-1 rounded-lg text-emerald-100 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleConfirmSettle} className="p-6 space-y-4">
              <div className="text-xs text-slate-600 space-y-1">
                <div className="font-semibold text-sm text-slate-900">{settleSale.lapakName}</div>
                <div className="font-mono-num">
                  {settleSale.invoiceNo} · Sisa tagihan:{' '}
                  <strong className="text-rose-600">
                    {formatRp(settleSale.totalAmount - settleSale.paidAmount)}
                  </strong>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Jumlah Pembayaran Diterima (Rp)
                </label>
                <input
                  type="number"
                  min="1"
                  max={settleSale.totalAmount - settleSale.paidAmount}
                  required
                  value={settleAmount}
                  onChange={(e) => setSettleAmount(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-200 font-mono-num text-sm focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSettleSale(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-xs font-semibold hover:from-emerald-700 hover:to-teal-700 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? 'Menyimpan...' : 'Simpan Pelunasan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Printable Sales Documents Modal (Faktur, Surat Jalan, Kwitansi, Struk) */}
      {invoiceModalSale && (
        <SaleDocumentsModal
          sale={invoiceModalSale}
          lapak={data.lapaks.find((l) => l.id === invoiceModalSale.lapakId)}
          businessName={data.businessName}
          ownerName={data.ownerName}
          onClose={() => setInvoiceModalSale(null)}
          onOpenSettle={(targetSale) => {
            const rem = Math.max(0, targetSale.totalAmount - targetSale.paidAmount);
            setSettleSale(targetSale);
            setSettleAmount(String(rem));
          }}
        />
      )}
    </div>
  );
};
