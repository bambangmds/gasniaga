import React, { useMemo, useState } from 'react';
import { Edit3, Package, Plus, Search, Store, Trash2, Wallet, X } from 'lucide-react';
import { useGasStore } from '../context/GasStoreContext';
import { LapakCustomer } from '../types/gas';
import { formatNumber, formatRp } from '../utils/format';

const AVATAR_GRADIENTS = [
  'from-blue-600 to-cyan-500',
  'from-emerald-600 to-teal-500',
  'from-amber-500 to-orange-500',
  'from-indigo-600 to-blue-500',
  'from-pink-600 to-rose-500',
  'from-cyan-600 to-teal-500',
];

export const LapakDirectoryView: React.FC = () => {
  const { data, addLapak, updateLapak, deleteLapak } = useGasStore();
  const [search, setSearch] = useState('');
  const [debtFilter, setDebtFilter] = useState<'all' | 'debt' | 'paid'>('all');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<LapakCustomer | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [form, setForm] = useState({
    name: '',
    ownerName: '',
    phone: '',
    area: '',
    address: '',
    notes: '',
  });

  const statsByLapak = useMemo(() => {
    const map = new Map<
      string,
      { orders: number; units: number; revenue: number; debt: number }
    >();
    for (const s of data.sales) {
      const curr = map.get(s.lapakId) || { orders: 0, units: 0, revenue: 0, debt: 0 };
      curr.orders += 1;
      curr.units += s.items.reduce((acc, it) => acc + it.quantity, 0);
      curr.revenue += s.totalAmount;
      curr.debt += Math.max(0, s.totalAmount - s.paidAmount);
      map.set(s.lapakId, curr);
    }
    return map;
  }, [data.sales]);

  const directorySummary = useMemo(() => {
    let totalUnits = 0;
    let totalRevenue = 0;
    let totalDebt = 0;
    let lapaksWithDebt = 0;

    for (const lapak of data.lapaks) {
      const st = statsByLapak.get(lapak.id);
      if (st) {
        totalUnits += st.units;
        totalRevenue += st.revenue;
        totalDebt += st.debt;
        if (st.debt > 0) lapaksWithDebt += 1;
      }
    }

    return {
      totalLapaks: data.lapaks.length,
      totalOrders: data.sales.length,
      totalUnits,
      totalRevenue,
      totalDebt,
      lapaksWithDebt,
    };
  }, [data.lapaks, data.sales.length, statsByLapak]);

  const filteredLapaks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.lapaks.filter((lapak) => {
      const st = statsByLapak.get(lapak.id) || { orders: 0, units: 0, revenue: 0, debt: 0 };
      if (debtFilter === 'debt' && st.debt <= 0) return false;
      if (debtFilter === 'paid' && st.debt > 0) return false;
      if (!q) return true;
      return (
        lapak.name.toLowerCase().includes(q) ||
        lapak.ownerName.toLowerCase().includes(q) ||
        lapak.area.toLowerCase().includes(q) ||
        lapak.address.toLowerCase().includes(q) ||
        lapak.phone.toLowerCase().includes(q)
      );
    });
  }, [data.lapaks, search, debtFilter, statsByLapak]);

  const openAdd = () => {
    setEditing(null);
    setFormError(null);
    setForm({
      name: '',
      ownerName: '',
      phone: '',
      area: '',
      address: '',
      notes: '',
    });
    setShowModal(true);
  };

  const openEdit = (lapak: LapakCustomer) => {
    setEditing(lapak);
    setFormError(null);
    setForm({
      name: lapak.name,
      ownerName: lapak.ownerName,
      phone: lapak.phone,
      area: lapak.area,
      address: lapak.address,
      notes: lapak.notes || '',
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (!form.name.trim()) return;
    setFormError(null);
    setIsSubmitting(true);
    try {
      if (editing) {
        const res = await updateLapak({ ...editing, ...form });
        if (!res.ok) {
          setFormError(res.error || 'Gagal memperbarui lapak.');
          return;
        }
      } else {
        const created = await addLapak(form);
        if (!created) {
          setFormError('Gagal menambahkan lapak ke database.');
          return;
        }
      }
      setShowModal(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari lapak, pemilik, wilayah, HP..."
              className="pl-9 pr-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm w-64 sm:w-72 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="inline-flex items-center gap-1 p-1 bg-white border border-slate-200/80 rounded-xl shadow-2xs">
            {(
              [
                { id: 'all', label: 'Semua' },
                { id: 'debt', label: 'Ada Piutang' },
                { id: 'paid', label: 'Lunas' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setDebtFilter(opt.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  debtFilter === opt.id
                    ? 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 text-white text-sm font-semibold hover:from-blue-700 hover:to-cyan-700 shadow-sm shadow-blue-600/20 transition-all whitespace-nowrap self-start lg:self-auto"
        >
          <Plus className="h-4 w-4" />
          <span>Tambah Lapak Baru</span>
        </button>
      </div>

      {/* 3-Column KPI Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-cyan-600 via-sky-600 to-blue-600 text-white p-5 flex items-center justify-between gap-3 shadow-lg shadow-cyan-600/20">
          <div className="pointer-events-none absolute -right-5 -top-5 h-24 w-24 rounded-full bg-white/15 blur-xl" />
          <div className="relative">
            <div className="text-xs font-semibold text-cyan-100">Total Lapak Terdaftar</div>
            <div className="mt-1.5 font-mono-num text-2xl font-bold text-white tracking-tight">
              {formatNumber(directorySummary.totalLapaks)} Lapak
            </div>
            <div className="mt-1 text-xs text-cyan-100/90 font-mono-num">
              {formatNumber(directorySummary.totalOrders)} total order tercatat
            </div>
          </div>
          <span className="relative flex h-11 w-11 items-center justify-center rounded-xl bg-white/20 border border-white/25 text-white shrink-0 backdrop-blur-xs">
            <Store className="h-5 w-5" />
          </span>
        </div>

        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-600 via-purple-600 to-violet-600 text-white p-5 flex items-center justify-between gap-3 shadow-lg shadow-indigo-600/20">
          <div className="pointer-events-none absolute -right-5 -top-5 h-24 w-24 rounded-full bg-white/15 blur-xl" />
          <div className="relative">
            <div className="text-xs font-semibold text-indigo-100">Total Tabung Terkirim</div>
            <div className="mt-1.5 font-mono-num text-2xl font-bold text-white tracking-tight">
              {formatNumber(directorySummary.totalUnits)} Tabung
            </div>
            <div className="mt-1 text-xs text-indigo-100/90 font-mono-num">
              Omzet akumulasi {formatRp(directorySummary.totalRevenue)}
            </div>
          </div>
          <span className="relative flex h-11 w-11 items-center justify-center rounded-xl bg-white/20 border border-white/25 text-white shrink-0 backdrop-blur-xs">
            <Package className="h-5 w-5" />
          </span>
        </div>

        <div
          className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${
            directorySummary.totalDebt > 0
              ? 'from-rose-600 via-pink-600 to-orange-500 shadow-rose-600/20'
              : 'from-emerald-600 via-teal-600 to-green-600 shadow-emerald-600/20'
          } text-white p-5 flex items-center justify-between gap-3 shadow-lg`}
        >
          <div className="pointer-events-none absolute -right-5 -top-5 h-24 w-24 rounded-full bg-white/15 blur-xl" />
          <div className="relative">
            <div className="text-xs font-semibold text-white/90">Total Piutang Lapak</div>
            <div className="mt-1.5 font-mono-num text-2xl font-bold text-white tracking-tight">
              {formatRp(directorySummary.totalDebt)}
            </div>
            <div className="mt-1 text-xs text-white/90 font-mono-num">
              {directorySummary.lapaksWithDebt > 0
                ? `${directorySummary.lapaksWithDebt} lapak belum lunas`
                : 'Semua lapak lunas'}
            </div>
          </div>
          <span className="relative flex h-11 w-11 items-center justify-center rounded-xl bg-white/20 border border-white/25 text-white shrink-0 backdrop-blur-xs">
            <Wallet className="h-5 w-5" />
          </span>
        </div>
      </div>

      {/* Lapak Table */}
      <div className="bg-slate-950 rounded-2xl border border-slate-800/90 overflow-hidden shadow-lg shadow-slate-950/15 text-slate-100">
        {data.lapaks.length === 0 ? (
          <div className="p-10 text-center">
            <Store className="h-8 w-8 text-cyan-400/70 mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-200">Belum ada data lapak terdaftar</p>
            <p className="text-xs text-slate-400 mt-1">
              Tambahkan data warung atau lapak pelanggan untuk mempermudah pencatatan nota dan
              piutang.
            </p>
            <button
              type="button"
              onClick={openAdd}
              className="mt-4 px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 text-white text-xs font-semibold hover:from-blue-700 hover:to-cyan-700"
            >
              Tambah Lapak Pertama
            </button>
          </div>
        ) : filteredLapaks.length === 0 ? (
          <div className="p-10 text-center">
            <Store className="h-8 w-8 text-slate-500 mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-200">
              Tidak ada lapak yang cocok dengan filter
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Ubah kata kunci pencarian atau pilih filter Semua untuk melihat seluruh data lapak.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setDebtFilter('all');
              }}
              className="mt-4 px-4 py-2 rounded-xl border border-slate-700 text-xs font-semibold text-slate-200 hover:bg-slate-800"
            >
              Reset Filter
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-900/90 text-xs font-semibold text-slate-400">
                  <th className="py-3.5 px-5 w-12">No</th>
                  <th className="py-3.5 px-4">Nama Lapak &amp; Pemilik</th>
                  <th className="py-3.5 px-4">Wilayah &amp; Alamat</th>
                  <th className="py-3.5 px-4">No. HP / WA</th>
                  <th className="py-3.5 px-4 text-right">Order &amp; Tabung</th>
                  <th className="py-3.5 px-4 text-right">Total Belanja</th>
                  <th className="py-3.5 px-4 text-right">Piutang</th>
                  <th className="py-3.5 px-5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 text-sm">
                {filteredLapaks.map((lapak, idx) => {
                  const st = statsByLapak.get(lapak.id) || {
                    orders: 0,
                    units: 0,
                    revenue: 0,
                    debt: 0,
                  };
                  const avatarGradient = AVATAR_GRADIENTS[idx % AVATAR_GRADIENTS.length];
                  const initials = lapak.name
                    .split(' ')
                    .slice(0, 2)
                    .map((w) => w[0]?.toUpperCase() || '')
                    .join('');

                  return (
                    <tr key={lapak.id} className="hover:bg-slate-900/75 transition-colors">
                      <td className="py-3.5 px-5 font-mono-num text-xs text-slate-500">
                        {idx + 1}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3 min-w-[200px]">
                          <div
                            className={`h-8 w-8 rounded-lg bg-gradient-to-br ${avatarGradient} text-white font-display font-bold text-xs flex items-center justify-center shrink-0`}
                          >
                            {initials || 'LP'}
                          </div>
                          <div className="min-w-0">
                            <div className="font-semibold text-white truncate">
                              {lapak.name}
                            </div>
                            <div className="text-xs text-slate-400 truncate">
                              {lapak.ownerName ? `Pemilik: ${lapak.ownerName}` : 'Pelanggan Lapak'}
                              {lapak.notes ? ` · ${lapak.notes}` : ''}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-300 max-w-[240px]">
                        <div className="font-medium text-slate-200 truncate">
                          {lapak.area || '-'}
                        </div>
                        {lapak.address && (
                          <div className="text-slate-400 truncate">{lapak.address}</div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 font-mono-num text-xs text-slate-300 whitespace-nowrap">
                        {lapak.phone || '-'}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono-num text-xs text-slate-300 whitespace-nowrap">
                        <div className="font-semibold text-white">
                          {formatNumber(st.orders)}× order
                        </div>
                        <div className="text-slate-400">{formatNumber(st.units)} tabung</div>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono-num font-semibold text-amber-300 whitespace-nowrap">
                        {formatRp(st.revenue)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono-num whitespace-nowrap">
                        {st.debt > 0 ? (
                          <span className="font-bold text-rose-400">{formatRp(st.debt)}</span>
                        ) : (
                          <span className="text-xs font-semibold text-emerald-400">Lunas</span>
                        )}
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(lapak)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-cyan-300 hover:bg-slate-800 transition-colors"
                            title="Edit lapak"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteLapak(lapak.id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/15 transition-colors"
                            title="Hapus lapak"
                          >
                            <Trash2 className="h-4 w-4" />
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

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-md shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-[#0B1736] to-[#132959] text-white">
              <h3 className="font-display text-base font-bold">
                {editing ? 'Edit Data Lapak' : 'Tambah Lapak Pelanggan'}
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1 rounded-lg text-slate-300 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {formError && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-medium text-rose-700">
                  {formError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Lapak / Toko
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Contoh: Warung Sumber Rejeki"
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-blue-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nama Pemilik
                  </label>
                  <input
                    type="text"
                    value={form.ownerName}
                    onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
                    placeholder="Pak / Ibu..."
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    No. HP / WhatsApp
                  </label>
                  <input
                    type="text"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="0812-..."
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-200 font-mono-num text-sm focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Wilayah / Pasar
                </label>
                <input
                  type="text"
                  value={form.area}
                  onChange={(e) => setForm({ ...form, area: e.target.value })}
                  placeholder="Contoh: Pasar Baru Blok C"
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Alamat Lengkap
                </label>
                <input
                  type="text"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Catatan</label>
                <input
                  type="text"
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Jadwal kirim / syarat tempo"
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-blue-500"
                />
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 text-white text-xs font-semibold hover:from-blue-700 hover:to-cyan-700 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? 'Menyimpan...' : 'Simpan Lapak'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
