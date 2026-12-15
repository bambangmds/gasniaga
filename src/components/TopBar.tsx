import React from 'react';
import { Menu, Plus, Truck } from 'lucide-react';
import { ActiveTab } from '../types/gas';
import { PWAInstallButton } from './PWAInstallButton';

interface TopBarProps {
  activeTab: ActiveTab;
  onOpenMobileMenu: () => void;
  onQuickNewSale: () => void;
  onQuickNewPurchase: () => void;
}

const TAB_TITLES: Record<ActiveTab, { title: string; parent: string }> = {
  dashboard: { parent: 'GasNiaga', title: 'Ringkasan Bisnis' },
  sales: { parent: 'Distribusi', title: 'Penjualan ke Lapak' },
  purchases: { parent: 'Pengadaan', title: 'Belanja dari Pertamina' },
  report: { parent: 'Keuangan', title: 'Laporan Laba Rugi' },
  lapak: { parent: 'Pelanggan', title: 'Daftar Lapak' },
  stock: { parent: 'Gudang', title: 'Produk & Stok Tabung' },
  expenses: { parent: 'Keuangan', title: 'Biaya Operasional' },
};

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  onOpenMobileMenu,
  onQuickNewSale,
  onQuickNewPurchase,
}) => {
  const meta = TAB_TITLES[activeTab];

  return (
    <header className="no-print sticky top-0 z-30 bg-slate-900/90 backdrop-blur-md border-b border-slate-800 px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 text-white">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden rounded-lg p-2 text-slate-300 hover:bg-slate-800 hover:text-white"
          aria-label="Buka navigasi"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2 text-sm min-w-0">
          <span className="hidden sm:inline text-amber-400 font-semibold whitespace-nowrap">
            {meta.parent}
          </span>
          <span className="hidden sm:inline text-slate-600" aria-hidden="true">
            /
          </span>
          <h1 className="font-display text-base sm:text-lg font-bold text-white truncate">
            {meta.title}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        <PWAInstallButton variant="topbar" />
        <button
          type="button"
          onClick={onQuickNewPurchase}
          className="hidden sm:inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-emerald-200 bg-emerald-50/70 text-emerald-700 text-xs sm:text-sm font-semibold hover:bg-emerald-100/70 transition-colors whitespace-nowrap shrink-0"
        >
          <Truck className="h-4 w-4 text-emerald-600" />
          <span>Belanja Pertamina</span>
        </button>
        <button
          type="button"
          onClick={onQuickNewSale}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 text-white text-xs sm:text-sm font-semibold hover:from-blue-700 hover:to-cyan-700 shadow-sm shadow-blue-600/20 transition-all whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>Catat Penjualan</span>
        </button>
      </div>
    </header>
  );
};
