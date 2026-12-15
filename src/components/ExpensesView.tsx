import React, { useMemo, useState } from 'react';
import {
  Building2,
  Fuel,
  MoreHorizontal,
  Plus,
  Receipt,
  Trash2,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { useGasStore } from '../context/GasStoreContext';
import { ExpenseCategory } from '../types/gas';
import { EXPENSE_CATEGORIES } from '../utils/calculations';
import { formatDateID, formatRp, toISODate } from '../utils/format';

const CATEGORY_STYLE: Record<
  ExpenseCategory,
  {
    cardGradient: string;
    labelText: string;
    text: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  'BBM & Transport': {
    cardGradient: 'from-amber-500 via-orange-500 to-orange-600 shadow-orange-500/20',
    labelText: 'text-amber-100',
    text: 'text-amber-400',
    icon: Fuel,
  },
  'Gaji & Komisi': {
    cardGradient: 'from-blue-600 via-blue-700 to-indigo-600 shadow-blue-600/20',
    labelText: 'text-blue-100',
    text: 'text-blue-400',
    icon: Users,
  },
  'Sewa & Listrik': {
    cardGradient: 'from-teal-600 via-emerald-600 to-green-600 shadow-emerald-600/20',
    labelText: 'text-emerald-100',
    text: 'text-teal-400',
    icon: Building2,
  },
  'Perawatan & Tabung': {
    cardGradient: 'from-purple-600 via-fuchsia-600 to-violet-600 shadow-purple-600/20',
    labelText: 'text-purple-100',
    text: 'text-purple-400',
    icon: Wrench,
  },
  Lainnya: {
    cardGradient: 'from-rose-600 via-pink-600 to-rose-500 shadow-rose-600/20',
    labelText: 'text-rose-100',
    text: 'text-rose-400',
    icon: MoreHorizontal,
  },
};

export const ExpensesView: React.FC = () => {
  const { data, addExpense, deleteExpense } = useGasStore();
  const [categoryFilter, setCategoryFilter] = useState<'all' | ExpenseCategory>('all');
  const [showModal, setShowModal] = useState(false);

  const [date, setDate] = useState(toISODate(new Date()));
  const [category, setCategory] = useState<ExpenseCategory>('BBM & Transport');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const filteredExpenses = useMemo(() => {
    return data.expenses.filter((e) =>
      categoryFilter === 'all' ? true : e.category === categoryFilter
    );
  }, [data.expenses, categoryFilter]);

  const totalAmount = useMemo(
    () => filteredExpenses.reduce((acc, e) => acc + e.amount, 0),
    [filteredExpenses]
  );

  const byCategory = useMemo(() => {
    const map = new Map<ExpenseCategory, number>();
    for (const cat of EXPENSE_CATEGORIES) map.set(cat, 0);
    for (const e of data.expenses) {
      map.set(e.category, (map.get(e.category) || 0) + e.amount);
    }
    return EXPENSE_CATEGORIES.map((cat) => ({ category: cat, amount: map.get(cat) || 0 }));
  }, [data.expenses]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setFormError(null);
    const num = Math.max(0, Math.round(Number(amount) || 0));
    if (!description.trim() || num <= 0) return;

    setIsSubmitting(true);
    try {
      const res = await addExpense({
        date,
        category,
        description,
        amount: num,
      });
      if (!res.ok) {
        setFormError(res.error || 'Gagal mencatat biaya.');
        return;
      }
      setDescription('');
      setAmount('');
      setShowModal(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'all' | ExpenseCategory)}
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm text-slate-700 focus:outline-none focus:border-blue-500"
          >
            <option value="all">Semua Kategori Biaya</option>
            {EXPENSE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => {
            setDate(toISODate(new Date()));
            setFormError(null);
            setShowModal(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 text-white text-sm font-semibold hover:from-amber-600 hover:to-orange-700 shadow-sm shadow-orange-600/20 transition-all whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          <span>Catat Biaya Operasional</span>
        </button>
      </div>

      {/* Category Breakdown KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        {byCategory.map((item) => {
          const st = CATEGORY_STYLE[item.category];
          const Icon = st.icon;
          return (
            <div
              key={item.category}
              className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${st.cardGradient} text-white p-4 flex items-start justify-between gap-2.5 shadow-lg`}
            >
              <div className="pointer-events-none absolute -right-5 -top-5 h-20 w-20 rounded-full bg-white/15 blur-xl" />
              <div className="relative min-w-0">
                <div className={`text-xs font-semibold ${st.labelText} truncate`}>
                  {item.category}
                </div>
                <div className="mt-2 font-mono-num text-lg font-bold text-white tracking-tight">
                  {formatRp(item.amount)}
                </div>
              </div>
              <div className="relative h-9 w-9 rounded-xl bg-white/20 border border-white/25 text-white flex items-center justify-center shrink-0 backdrop-blur-xs">
                <Icon className="h-4 w-4" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Table */}
      <div className="bg-slate-950 rounded-2xl border border-slate-800/90 overflow-hidden shadow-lg shadow-slate-950/15 text-slate-100">
        <div className="px-5 py-4 border-b border-slate-800/90 flex items-center justify-between bg-gradient-to-r from-slate-900 via-slate-950 to-slate-950">
          <h2 className="font-display text-base font-bold text-white">
            Rincian Pengeluaran Operasional
          </h2>
          <div className="font-mono-num text-sm font-bold text-rose-400">
            Total: {formatRp(totalAmount)}
          </div>
        </div>

        {filteredExpenses.length === 0 ? (
          <div className="p-10 text-center">
            <Receipt className="h-8 w-8 text-amber-400/70 mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-200">
              Belum ada biaya operasional tercatat
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Catat biaya BBM, uang jalan supir, sewa gudang, atau perawatan agar Laba Bersih
              akurat.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-900/90 text-xs font-semibold text-slate-400">
                  <th className="py-3 px-5">Tanggal</th>
                  <th className="py-3 px-4">Kategori</th>
                  <th className="py-3 px-4">Keterangan</th>
                  <th className="py-3 px-4 text-right">Nominal</th>
                  <th className="py-3 px-5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 text-sm">
                {filteredExpenses.map((exp) => {
                  const st = CATEGORY_STYLE[exp.category] || CATEGORY_STYLE.Lainnya;
                  return (
                    <tr key={exp.id} className="hover:bg-slate-900/75 transition-colors">
                      <td className="py-3.5 px-5 font-mono-num text-xs text-slate-400 whitespace-nowrap">
                        {formatDateID(exp.date)}
                      </td>
                      <td className={`py-3.5 px-4 font-semibold whitespace-nowrap ${st.text}`}>
                        {exp.category}
                      </td>
                      <td className="py-3.5 px-4 text-slate-200">{exp.description}</td>
                      <td className="py-3.5 px-4 text-right font-mono-num font-bold text-amber-300 whitespace-nowrap">
                        {formatRp(exp.amount)}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <button
                          type="button"
                          onClick={() => deleteExpense(exp.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/15 transition-colors"
                          title="Hapus biaya"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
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
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-amber-500 to-orange-600 text-white">
              <h3 className="font-display text-base font-bold">Catat Biaya Operasional</h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1 rounded-lg text-amber-100 hover:text-white"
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
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Tanggal</label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 font-mono-num text-sm focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Kategori
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm focus:outline-none focus:border-amber-500"
                  >
                    {EXPENSE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Keterangan Pengeluaran
                </label>
                <input
                  type="text"
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Contoh: Solar mobil pengantaran ke pasar"
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nominal (Rp)
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="100000"
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-200 font-mono-num text-sm focus:outline-none focus:border-amber-500"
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
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 text-white text-xs font-semibold hover:from-amber-600 hover:to-orange-700 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? 'Menyimpan...' : 'Simpan Biaya'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
