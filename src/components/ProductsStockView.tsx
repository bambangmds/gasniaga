import React, { useState } from 'react';
import { Boxes, Check, Edit3, Plus, SlidersHorizontal, TrendingUp, Wallet, X } from 'lucide-react';
import { useGasStore } from '../context/GasStoreContext';
import { GasProduct } from '../types/gas';
import { formatNumber, formatRp } from '../utils/format';
import { GasCylinderIcon } from './GasCylinderIcon';

interface ProductsStockViewProps {
  onQuickRestock: (productId: string) => void;
}

const COLOR_SWATCHES = [
  { label: 'Hijau Melon', hex: '#10B981' },
  { label: 'Pink Bright Gas', hex: '#EC4899' },
  { label: 'Biru Pertamina', hex: '#2563EB' },
  { label: 'Oranye Komersial', hex: '#F97316' },
  { label: 'Ungu', hex: '#7C3AED' },
  { label: 'Teal', hex: '#0D9488' },
];

export const ProductsStockView: React.FC<ProductsStockViewProps> = ({ onQuickRestock }) => {
  const { data, addProduct, updateProduct, adjustProductStock } = useGasStore();
  const [editingProduct, setEditingProduct] = useState<GasProduct | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [stockAdjustId, setStockAdjustId] = useState<string | null>(null);
  const [stockAdjustValue, setStockAdjustValue] = useState<string>('0');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [formState, setFormState] = useState({
    name: '',
    subtitle: '',
    weightKg: '3',
    colorHex: '#10B981',
    stock: '0',
    minStock: '20',
    costPrice: '16500',
    sellPrice: '19000',
  });

  const openEditModal = (product: GasProduct) => {
    setFormError(null);
    setEditingProduct(product);
    setFormState({
      name: product.name,
      subtitle: product.subtitle,
      weightKg: String(product.weightKg),
      colorHex: product.colorHex,
      stock: String(product.stock),
      minStock: String(product.minStock),
      costPrice: String(product.costPrice),
      sellPrice: String(product.sellPrice),
    });
  };

  const openAddModal = () => {
    setFormError(null);
    setFormState({
      name: '',
      subtitle: '',
      weightKg: '12',
      colorHex: '#2563EB',
      stock: '0',
      minStock: '10',
      costPrice: '185000',
      sellPrice: '199000',
    });
    setShowAddModal(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || !formState.name.trim()) return;
    setFormError(null);
    setIsSubmitting(true);

    try {
      if (editingProduct) {
        const res = await updateProduct({
          ...editingProduct,
          name: formState.name.trim(),
          subtitle: formState.subtitle.trim(),
          weightKg: Math.max(0.5, Number(formState.weightKg) || 3),
          colorHex: formState.colorHex,
          minStock: Math.max(0, Math.round(Number(formState.minStock) || 0)),
          costPrice: Math.max(0, Math.round(Number(formState.costPrice) || 0)),
          sellPrice: Math.max(0, Math.round(Number(formState.sellPrice) || 0)),
        });
        if (!res.ok) {
          setFormError(res.error || 'Gagal memperbarui produk.');
          return;
        }
        setEditingProduct(null);
      } else {
        const res = await addProduct({
          name: formState.name.trim(),
          subtitle: formState.subtitle.trim(),
          weightKg: Math.max(0.5, Number(formState.weightKg) || 3),
          colorHex: formState.colorHex,
          stock: Math.max(0, Math.round(Number(formState.stock) || 0)),
          minStock: Math.max(0, Math.round(Number(formState.minStock) || 0)),
          costPrice: Math.max(0, Math.round(Number(formState.costPrice) || 0)),
          sellPrice: Math.max(0, Math.round(Number(formState.sellPrice) || 0)),
        });
        if (!res.ok) {
          setFormError(res.error || 'Gagal menambah produk.');
          return;
        }
        setShowAddModal(false);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const totalInventoryValue = data.products.reduce((acc, p) => acc + p.stock * p.costPrice, 0);
  const totalPotentialRevenue = data.products.reduce((acc, p) => acc + p.stock * p.sellPrice, 0);
  const totalStockUnits = data.products.reduce((acc, p) => acc + p.stock, 0);

  return (
    <div className="space-y-6">
      {/* Header & Summary */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="text-sm text-slate-600">
            Atur jenis tabung gas Pertamina, harga modal (HPP), harga jual standar ke lapak, dan
            opname stok gudang.
          </p>
        </div>
        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 text-white text-xs sm:text-sm font-semibold hover:from-blue-700 hover:to-cyan-700 shadow-sm shadow-blue-600/20 transition-all whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          <span>Tambah Jenis Gas</span>
        </button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-cyan-600 via-sky-600 to-indigo-600 text-white p-5 flex items-center justify-between gap-3 shadow-lg shadow-cyan-600/20">
          <div className="pointer-events-none absolute -right-5 -top-5 h-20 w-20 rounded-full bg-white/15 blur-xl" />
          <div className="relative">
            <div className="text-xs font-semibold text-cyan-100">Total Tabung Ready</div>
            <div className="mt-1.5 font-mono-num text-2xl font-bold text-white">
              {formatNumber(totalStockUnits)}{' '}
              <span className="text-sm font-medium text-cyan-100">tabung</span>
            </div>
          </div>
          <div className="relative h-10 w-10 rounded-xl bg-white/20 border border-white/25 text-white flex items-center justify-center shrink-0">
            <Boxes className="h-5 w-5" />
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-slate-800 to-slate-950 text-white border border-amber-500/35 p-5 flex items-center justify-between gap-3 shadow-lg shadow-slate-900/25">
          <div className="pointer-events-none absolute -right-5 -top-5 h-20 w-20 rounded-full bg-amber-500/20 blur-xl" />
          <div className="relative">
            <div className="text-xs font-semibold text-amber-300">Nilai Stok (Harga Modal HPP)</div>
            <div className="mt-1.5 font-mono-num text-2xl font-bold text-white">
              {formatRp(totalInventoryValue)}
            </div>
          </div>
          <div className="relative h-10 w-10 rounded-xl bg-amber-500/20 border border-amber-400/40 text-amber-300 flex items-center justify-center shrink-0">
            <Wallet className="h-5 w-5" />
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-teal-600 via-emerald-600 to-green-600 text-white p-5 flex items-center justify-between gap-3 shadow-lg shadow-teal-600/20">
          <div className="pointer-events-none absolute -right-5 -top-5 h-20 w-20 rounded-full bg-white/15 blur-xl" />
          <div className="relative">
            <div className="text-xs font-semibold text-emerald-100">Estimasi Omzet Jika Terjual</div>
            <div className="mt-1.5 font-mono-num text-2xl font-bold text-white">
              {formatRp(totalPotentialRevenue)}
            </div>
          </div>
          <div className="relative h-10 w-10 rounded-xl bg-white/20 border border-white/25 text-white flex items-center justify-center shrink-0">
            <TrendingUp className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* Product Table */}
      <div className="bg-slate-950 rounded-2xl border border-slate-800/90 overflow-hidden shadow-lg shadow-slate-950/15 text-slate-100">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-900/90 text-xs font-semibold text-slate-400">
                <th className="py-2 px-3">Produk Gas</th>
                <th className="py-2 px-3 text-right">Stok Tersedia</th>
                <th className="py-2 px-3 text-right">HPP Pertamina</th>
                <th className="py-2 px-3 text-right">Harga Jual Lapak</th>
                <th className="py-2 px-3 text-right">Margin / Tabung</th>
                <th className="py-2 px-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 text-xs">
              {data.products.map((prod) => {
                const margin = prod.sellPrice - prod.costPrice;
                const marginPct = prod.sellPrice > 0 ? (margin / prod.sellPrice) * 100 : 0;
                const isLow = prod.stock <= prod.minStock;
                const isAdjusting = stockAdjustId === prod.id;

                return (
                  <tr key={prod.id} className="hover:bg-slate-900/75 transition-colors">
                    <td className="py-2 px-3">
                      <div className="flex items-center gap-2">
                        <div
                          className="h-7 w-7 rounded-md border flex items-center justify-center shrink-0"
                          style={{
                            backgroundColor: `${prod.colorHex}26`,
                            borderColor: `${prod.colorHex}55`,
                          }}
                        >
                          <GasCylinderIcon color={prod.colorHex} size={16} />
                        </div>
                        <div>
                          <div className="font-semibold text-white">{prod.name}</div>
                          <div className="text-[11px] text-slate-400">
                            {prod.subtitle} · {prod.weightKg} kg
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="py-2 px-3 text-right">
                      {isAdjusting ? (
                        <div className="inline-flex items-center gap-1.5 justify-end">
                          <input
                            type="number"
                            min={0}
                            value={stockAdjustValue}
                            onChange={(e) => setStockAdjustValue(e.target.value)}
                            className="w-16 px-1.5 py-0.5 text-right font-mono-num text-xs bg-slate-900 text-white border border-cyan-500 rounded focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={async () => {
                              await adjustProductStock(prod.id, Number(stockAdjustValue) || 0);
                              setStockAdjustId(null);
                            }}
                            className="p-1 rounded bg-emerald-600 text-white hover:bg-emerald-500"
                            title="Simpan"
                          >
                            <Check className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setStockAdjustId(null)}
                            className="p-1 rounded bg-slate-800 text-slate-300 hover:bg-slate-700"
                            title="Batal"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex flex-col items-end">
                          <div className="font-mono-num font-bold text-white text-sm">
                            {formatNumber(prod.stock)} tbg
                          </div>
                          <div className="mt-0.5">
                            {isLow ? (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-gradient-to-r from-amber-500/20 to-orange-500/20 border border-amber-500/40 text-amber-300">
                                <span className="h-1 w-1 rounded-full bg-amber-400 animate-pulse" />
                                <span>Min {prod.minStock}</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-gradient-to-r from-emerald-500/20 to-teal-500/20 border border-emerald-500/40 text-emerald-300">
                                <span className="h-1 w-1 rounded-full bg-emerald-400" />
                                <span>Aman</span>
                              </span>
                            )}
                          </div>
                        </div>
                      )}
                    </td>

                    <td className="py-2 px-3 text-right font-mono-num text-slate-300 font-medium whitespace-nowrap">
                      {formatRp(prod.costPrice)}
                    </td>

                    <td className="py-2 px-3 text-right font-mono-num text-amber-300 font-semibold whitespace-nowrap">
                      {formatRp(prod.sellPrice)}
                    </td>

                    <td className="py-2 px-3 text-right whitespace-nowrap">
                      <div className="font-mono-num font-semibold text-emerald-400">
                        +{formatRp(margin)}
                      </div>
                      <div className="font-mono-num text-[11px] text-slate-400">
                        {marginPct.toFixed(1)}%
                      </div>
                    </td>

                    <td className="py-2 px-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onQuickRestock(prod.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-orange-600 text-white text-xs font-semibold hover:bg-orange-700 transition-colors shadow-xs"
                          title="Belanja Stok dari Pertamina"
                        >
                          + Belanja
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setStockAdjustId(prod.id);
                            setStockAdjustValue(String(prod.stock));
                          }}
                          className="p-1.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition-colors shadow-xs"
                          title="Opname / Sesuaikan Stok"
                        >
                          <SlidersHorizontal className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(prod)}
                          className="p-1.5 rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors shadow-xs"
                          title="Edit Harga & Info"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal */}
      {(showAddModal || editingProduct) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-md shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-[#0B1736] to-[#132959] text-white">
              <h3 className="font-display text-base font-bold">
                {editingProduct ? `Edit ${editingProduct.name}` : 'Tambah Varian Gas Baru'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setEditingProduct(null);
                  setShowAddModal(false);
                }}
                className="p-1 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="p-6 space-y-4">
              {formError && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-medium text-rose-700">
                  {formError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Produk Gas
                </label>
                <input
                  type="text"
                  required
                  value={formState.name}
                  onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                  placeholder="Contoh: LPG 12 kg"
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Keterangan
                  </label>
                  <input
                    type="text"
                    value={formState.subtitle}
                    onChange={(e) => setFormState({ ...formState, subtitle: e.target.value })}
                    placeholder="Non-Subsidi / Tabung Biru"
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Berat Isi (kg)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0.5"
                    required
                    value={formState.weightKg}
                    onChange={(e) => setFormState({ ...formState, weightKg: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-200 font-mono-num text-sm focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Harga Modal / HPP (Rp)
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={formState.costPrice}
                    onChange={(e) => setFormState({ ...formState, costPrice: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-200 font-mono-num text-sm focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Harga Jual Lapak (Rp)
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={formState.sellPrice}
                    onChange={(e) => setFormState({ ...formState, sellPrice: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-200 font-mono-num text-sm focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {!editingProduct && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Stok Awal (Tabung)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={formState.stock}
                      onChange={(e) => setFormState({ ...formState, stock: e.target.value })}
                      className="w-full px-3.5 py-2 rounded-lg border border-slate-200 font-mono-num text-sm focus:outline-none focus:border-blue-500"
                    />
                  </div>
                )}
                <div className={editingProduct ? 'col-span-2' : ''}>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Batas Peringatan Stok Minimum
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={formState.minStock}
                    onChange={(e) => setFormState({ ...formState, minStock: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-200 font-mono-num text-sm focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">
                  Warna Identitas Tabung
                </label>
                <div className="flex flex-wrap gap-2">
                  {COLOR_SWATCHES.map((sw) => (
                    <button
                      key={sw.hex}
                      type="button"
                      onClick={() => setFormState({ ...formState, colorHex: sw.hex })}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium ${
                        formState.colorHex === sw.hex
                          ? 'border-blue-600 bg-blue-50 text-slate-900'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <span
                        className="h-3 w-3 rounded-full"
                        style={{ backgroundColor: sw.hex }}
                      />
                      <span>{sw.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingProduct(null);
                    setShowAddModal(false);
                  }}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 text-white text-xs font-semibold hover:from-blue-700 hover:to-cyan-700 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? 'Menyimpan...' : 'Simpan Produk'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
