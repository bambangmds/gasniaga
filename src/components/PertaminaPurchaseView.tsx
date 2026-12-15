import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Boxes, FileText, Plus, Search, Trash2, Truck, Wallet, X } from 'lucide-react';
import { useGasStore } from '../context/GasStoreContext';
import { PaymentMethod } from '../types/gas';
import { formatDateID, formatNumber, formatRp, toISODate } from '../utils/format';

interface PertaminaPurchaseViewProps {
  preselectedProductId?: string | null;
  openModalTrigger?: number;
}

export const PertaminaPurchaseView: React.FC<PertaminaPurchaseViewProps> = ({
  preselectedProductId,
  openModalTrigger,
}) => {
  const { data, addPurchase, deletePurchase } = useGasStore();
  const [search, setSearch] = useState('');
  const [productFilter, setProductFilter] = useState('all');
  const [showModal, setShowModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const lastTriggerRef = useRef<number>(0);

  const [date, setDate] = useState(toISODate(new Date()));
  const [invoiceNo, setInvoiceNo] = useState('');
  const [supplier, setSupplier] = useState('PT Pertamina Patra Niaga - Depot Utama');
  const [productId, setProductId] = useState(data.products[0]?.id || 'lpg-3kg');
  const [quantity, setQuantity] = useState('50');
  const [unitCost, setUnitCost] = useState(String(data.products[0]?.costPrice || 16500));
  const [transportFee, setTransportFee] = useState('50000');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Transfer');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (
      openModalTrigger &&
      openModalTrigger > 0 &&
      openModalTrigger !== lastTriggerRef.current
    ) {
      lastTriggerRef.current = openModalTrigger;
      const targetProdId = preselectedProductId || data.products[0]?.id || 'lpg-3kg';
      const prod = data.products.find((p) => p.id === targetProdId) || data.products[0];
      setDate(toISODate(new Date()));
      setInvoiceNo(`DO-PTM-${new Date().toISOString().slice(2, 10).replace(/-/g, '')}`);
      if (prod) {
        setProductId(prod.id);
        setUnitCost(String(prod.costPrice));
      }
      setQuantity('50');
      setTransportFee('50000');
      setNotes('');
      setFormError(null);
      setShowModal(true);
    }
  }, [openModalTrigger, preselectedProductId, data.products]);

  const handleProductChange = (nextId: string) => {
    setProductId(nextId);
    const prod = data.products.find((p) => p.id === nextId);
    if (prod) {
      setUnitCost(String(prod.costPrice));
    }
  };

  const filteredPurchases = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.purchases.filter((pur) => {
      if (productFilter !== 'all' && pur.productId !== productFilter) return false;
      if (!q) return true;
      return (
        pur.invoiceNo.toLowerCase().includes(q) ||
        pur.supplier.toLowerCase().includes(q) ||
        pur.productName.toLowerCase().includes(q) ||
        (pur.notes || '').toLowerCase().includes(q)
      );
    });
  }, [data.purchases, productFilter, search]);

  const totalSpend = useMemo(
    () => filteredPurchases.reduce((acc, p) => acc + p.totalAmount, 0),
    [filteredPurchases]
  );

  const totalUnits = useMemo(
    () => filteredPurchases.reduce((acc, p) => acc + p.quantity, 0),
    [filteredPurchases]
  );

  const qtyNum = Math.max(0, Math.round(Number(quantity) || 0));
  const unitCostNum = Math.max(0, Math.round(Number(unitCost) || 0));
  const transportNum = Math.max(0, Math.round(Number(transportFee) || 0));
  const previewTotal = qtyNum * unitCostNum + transportNum;
  const effectiveUnitCost = qtyNum > 0 ? Math.round(previewTotal / qtyNum) : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setFormError(null);

    if (qtyNum <= 0) {
      setFormError('Jumlah tabung harus lebih dari 0.');
      return;
    }
    const targetProductId =
      data.products.find((p) => p.id === productId)?.id || data.products[0]?.id || '';
    if (!targetProductId) {
      setFormError('Jenis tabung gas belum tersedia.');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await addPurchase({
        date,
        invoiceNo,
        supplier,
        productId: targetProductId,
        quantity: qtyNum,
        unitCost: unitCostNum,
        transportFee: transportNum,
        paymentMethod,
        notes,
      });
      if (!result.ok) {
        setFormError(result.error || 'Gagal menyimpan pembelian ke database.');
        return;
      }
      setShowModal(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  const openNewModal = () => {
    const prod = data.products[0];
    setDate(toISODate(new Date()));
    setInvoiceNo(`DO-PTM-${new Date().toISOString().slice(2, 10).replace(/-/g, '')}`);
    if (prod) {
      setProductId(prod.id);
      setUnitCost(String(prod.costPrice));
    }
    setQuantity('50');
    setTransportFee('50000');
    setNotes('');
    setFormError(null);
    setShowModal(true);
  };

  return (
    <div className="space-y-6">
      {/* Top Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari no. DO atau pemasok..."
              className="pl-9 pr-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm text-slate-800 w-64 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <select
            value={productFilter}
            onChange={(e) => setProductFilter(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm text-slate-700 focus:outline-none focus:border-emerald-500"
          >
            <option value="all">Semua Jenis Gas</option>
            {data.products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={openNewModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-sm font-semibold hover:from-emerald-700 hover:to-teal-700 shadow-sm shadow-emerald-600/20 transition-all whitespace-nowrap self-start md:self-auto"
        >
          <Plus className="h-4 w-4" />
          <span>Catat Belanja Pertamina</span>
        </button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-fuchsia-600 via-purple-600 to-indigo-600 text-white p-5 flex items-center justify-between gap-3 shadow-lg shadow-fuchsia-600/20">
          <div className="pointer-events-none absolute -right-5 -top-5 h-20 w-20 rounded-full bg-white/15 blur-xl" />
          <div className="relative">
            <div className="text-xs font-semibold text-fuchsia-100">Total Belanja Terfilter</div>
            <div className="mt-1 font-mono-num text-2xl font-bold text-white">
              {formatRp(totalSpend)}
            </div>
          </div>
          <div className="relative h-10 w-10 rounded-xl bg-white/20 border border-white/25 text-white flex items-center justify-center shrink-0">
            <Wallet className="h-5 w-5" />
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-600 via-teal-600 to-emerald-700 text-white p-5 flex items-center justify-between gap-3 shadow-lg shadow-emerald-600/20">
          <div className="pointer-events-none absolute -right-5 -top-5 h-20 w-20 rounded-full bg-white/15 blur-xl" />
          <div className="relative">
            <div className="text-xs font-semibold text-emerald-100">Total Tabung Masuk</div>
            <div className="mt-1 font-mono-num text-2xl font-bold text-white">
              +{formatNumber(totalUnits)}{' '}
              <span className="text-sm font-medium text-emerald-100">tabung</span>
            </div>
          </div>
          <div className="relative h-10 w-10 rounded-xl bg-white/20 border border-white/25 text-white flex items-center justify-center shrink-0">
            <Boxes className="h-5 w-5" />
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-cyan-600 via-sky-600 to-blue-600 text-white p-5 flex items-center justify-between gap-3 shadow-lg shadow-cyan-600/20">
          <div className="pointer-events-none absolute -right-5 -top-5 h-20 w-20 rounded-full bg-white/15 blur-xl" />
          <div className="relative">
            <div className="text-xs font-semibold text-cyan-100">Jumlah Nota DO Pertamina</div>
            <div className="mt-1 font-mono-num text-2xl font-bold text-white">
              {formatNumber(filteredPurchases.length)}{' '}
              <span className="text-sm font-medium text-cyan-100">transaksi</span>
            </div>
          </div>
          <div className="relative h-10 w-10 rounded-xl bg-white/20 border border-white/25 text-white flex items-center justify-center shrink-0">
            <FileText className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* Purchases Table */}
      <div className="bg-slate-950 rounded-2xl border border-slate-800/90 overflow-hidden shadow-lg shadow-slate-950/15 text-slate-100">
        {filteredPurchases.length === 0 ? (
          <div className="p-10 text-center">
            <Truck className="h-8 w-8 text-emerald-400/70 mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-200">
              Belum ada catatan belanja gas dari Pertamina
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Catat pembelian DO dari depot Pertamina atau SPPBE untuk menambah stok gudang secara
              otomatis.
            </p>
            <button
              type="button"
              onClick={openNewModal}
              className="mt-4 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-xs font-semibold hover:from-emerald-700 hover:to-teal-700"
            >
              Catat Belanja Pertama
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-900/90 text-xs font-semibold text-slate-400">
                  <th className="py-2.5 px-4">Tanggal &amp; No. DO</th>
                  <th className="py-2.5 px-4">Pemasok / Depot</th>
                  <th className="py-2.5 px-4">Jenis Gas</th>
                  <th className="py-2.5 px-4 text-right">Jumlah</th>
                  <th className="py-2.5 px-4 text-right">Harga Beli</th>
                  <th className="py-2.5 px-4 text-right">Ongkos Angkut</th>
                  <th className="py-2.5 px-4 text-right">Total Bayar</th>
                  <th className="py-2.5 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 text-sm">
                {filteredPurchases.map((pur) => (
                  <tr key={pur.id} className="hover:bg-slate-900/75 transition-colors">
                    <td className="py-2.5 px-4">
                      <div className="font-mono-num font-semibold text-white">
                        {pur.invoiceNo}
                      </div>
                      <div className="text-xs text-slate-400">
                        {formatDateID(pur.date)} · {pur.paymentMethod}
                      </div>
                    </td>
                    <td className="py-2.5 px-4">
                      <div className="font-medium text-slate-200">{pur.supplier}</div>
                      {pur.notes && <div className="text-xs text-slate-400">{pur.notes}</div>}
                    </td>
                    <td className="py-2.5 px-4 font-semibold text-white">{pur.productName}</td>
                    <td className="py-2.5 px-4 text-right font-mono-num font-semibold text-emerald-400 whitespace-nowrap">
                      +{formatNumber(pur.quantity)} tbg
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono-num text-slate-300 whitespace-nowrap">
                      {formatRp(pur.unitCost)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono-num text-slate-400 whitespace-nowrap">
                      {formatRp(pur.transportFee)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono-num font-bold text-amber-300 whitespace-nowrap">
                      {formatRp(pur.totalAmount)}
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => deletePurchase(pur.id)}
                        className="p-1.5 rounded-lg bg-rose-600 text-white hover:bg-rose-700 transition-colors shadow-xs"
                        title="Hapus transaksi & kurangi stok"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* New Purchase Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-lg shadow-xl overflow-hidden max-h-[92vh] flex flex-col">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0 bg-gradient-to-r from-emerald-700 to-teal-600 text-white">
              <h3 className="font-display text-base font-bold">
                Catat Belanja Gas dari Pertamina
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1 rounded-lg text-emerald-100 hover:text-white hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
              {formError && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-medium text-rose-700">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tanggal Belanja
                  </label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 font-mono-num text-sm focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    No. DO / Nota Pertamina
                  </label>
                  <input
                    type="text"
                    required
                    value={invoiceNo}
                    onChange={(e) => setInvoiceNo(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 font-mono-num text-sm focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Depot / Agen Pemasok Pertamina
                </label>
                <input
                  type="text"
                  required
                  value={supplier}
                  onChange={(e) => setSupplier(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Jenis Tabung Gas
                  </label>
                  <select
                    value={productId}
                    onChange={(e) => handleProductChange(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white focus:outline-none focus:border-emerald-500"
                  >
                    {data.products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} (Stok: {p.stock})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Jumlah Tabung
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 font-mono-num text-sm focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Harga Beli Satuan (Rp)
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={unitCost}
                    onChange={(e) => setUnitCost(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 font-mono-num text-sm focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Ongkos Angkut / Bongkar (Rp)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={transportFee}
                    onChange={(e) => setTransportFee(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 font-mono-num text-sm focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Metode Pembayaran
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="Transfer">Transfer</option>
                    <option value="Tunai">Tunai</option>
                    <option value="Tempo">Tempo</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Catatan (Opsional)
                  </label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Keterangan pengiriman"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="rounded-xl bg-gradient-to-r from-emerald-50 to-teal-50/70 border border-emerald-200 p-4 space-y-1.5 text-sm">
                <div className="flex justify-between text-slate-700">
                  <span>Total Pembelian Pertamina</span>
                  <span className="font-mono-num font-bold text-slate-900">
                    {formatRp(previewTotal)}
                  </span>
                </div>
                <div className="flex justify-between text-xs text-emerald-800">
                  <span>HPP Efektif per Tabung (termasuk ongkos angkut)</span>
                  <span className="font-mono-num font-bold">{formatRp(effectiveUnitCost)}</span>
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
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-xs font-semibold hover:from-emerald-700 hover:to-teal-700 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? 'Menyimpan...' : 'Simpan & Tambah Stok'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
