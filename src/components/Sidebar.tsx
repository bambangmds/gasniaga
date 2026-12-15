import React from 'react';
import {
  BarChart3,
  Boxes,
  ChevronRight,
  Flame,
  LayoutDashboard,
  MapPin,
  Receipt,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Store,
  Truck,
  UserCheck,
  X,
  Zap,
} from 'lucide-react';
import { ActiveTab } from '../types/gas';
import { useGasStore } from '../context/GasStoreContext';

interface SidebarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onOpenSettings: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

interface MenuColorConfig {
  idleBtn: string;
  hoverBtn: string;
  activeBorderLeft: string;
  activeGradient: string;
  activeNeonShadow: string;
  iconIdle: string;
  iconActive: string;
  labelIdle: string;
  labelActive: string;
  arrowColor: string;
}

const MENU_COLOR_CONFIG = {
  emerald: {
    idleBtn: 'border-l-4 border-transparent',
    hoverBtn: 'hover:bg-emerald-950/30 hover:border-emerald-400',
    activeBorderLeft: 'border-l-4 border-emerald-300',
    activeGradient: 'bg-gradient-to-r from-emerald-500/25 via-emerald-500/10 to-transparent',
    activeNeonShadow:
      'shadow-[0_0_25px_rgba(16,185,129,0.45),inset_0_0_15px_rgba(16,185,129,0.15)]',
    iconIdle:
      'bg-emerald-950/60 text-emerald-400 border border-emerald-800/70 shadow-[0_0_10px_rgba(16,185,129,0.2)]',
    iconActive:
      'bg-emerald-500/35 text-emerald-200 border border-emerald-400/80 shadow-[0_0_18px_rgba(16,185,129,0.65)]',
    labelIdle: 'text-slate-200 group-hover:text-emerald-300',
    labelActive: 'text-white font-extrabold drop-shadow-[0_0_8px_rgba(255,255,255,0.35)]',
    arrowColor: 'text-emerald-400',
  },
  electricBlue: {
    idleBtn: 'border-l-4 border-transparent',
    hoverBtn: 'hover:bg-blue-950/30 hover:border-blue-400',
    activeBorderLeft: 'border-l-4 border-blue-300',
    activeGradient: 'bg-gradient-to-r from-blue-500/25 via-blue-500/10 to-transparent',
    activeNeonShadow:
      'shadow-[0_0_25px_rgba(37,99,235,0.45),inset_0_0_15px_rgba(37,99,235,0.15)]',
    iconIdle:
      'bg-blue-950/60 text-blue-400 border border-blue-800/70 shadow-[0_0_10px_rgba(37,99,235,0.22)]',
    iconActive:
      'bg-blue-600 text-white border border-blue-400 shadow-[0_0_18px_rgba(37,99,235,0.75)]',
    labelIdle: 'text-slate-200 group-hover:text-blue-300',
    labelActive: 'text-white font-extrabold drop-shadow-[0_0_8px_rgba(255,255,255,0.35)]',
    arrowColor: 'text-blue-400',
  },
  cyan: {
    idleBtn: 'border-l-4 border-transparent',
    hoverBtn: 'hover:bg-cyan-950/30 hover:border-cyan-400',
    activeBorderLeft: 'border-l-4 border-cyan-300',
    activeGradient: 'bg-gradient-to-r from-cyan-500/25 via-cyan-500/10 to-transparent',
    activeNeonShadow:
      'shadow-[0_0_25px_rgba(6,182,212,0.45),inset_0_0_15px_rgba(6,182,212,0.15)]',
    iconIdle:
      'bg-cyan-950/60 text-cyan-400 border border-cyan-800/70 shadow-[0_0_10px_rgba(6,182,212,0.2)]',
    iconActive:
      'bg-cyan-500/35 text-cyan-200 border border-cyan-400/80 shadow-[0_0_18px_rgba(6,182,212,0.65)]',
    labelIdle: 'text-slate-200 group-hover:text-cyan-300',
    labelActive: 'text-white font-extrabold drop-shadow-[0_0_8px_rgba(255,255,255,0.35)]',
    arrowColor: 'text-cyan-400',
  },
  fuchsia: {
    idleBtn: 'border-l-4 border-transparent',
    hoverBtn: 'hover:bg-fuchsia-950/30 hover:border-fuchsia-400',
    activeBorderLeft: 'border-l-4 border-fuchsia-300',
    activeGradient: 'bg-gradient-to-r from-fuchsia-500/25 via-fuchsia-500/10 to-transparent',
    activeNeonShadow:
      'shadow-[0_0_25px_rgba(217,70,239,0.45),inset_0_0_15px_rgba(217,70,239,0.15)]',
    iconIdle:
      'bg-fuchsia-950/60 text-fuchsia-400 border border-fuchsia-800/70 shadow-[0_0_10px_rgba(217,70,239,0.2)]',
    iconActive:
      'bg-fuchsia-500/35 text-fuchsia-200 border border-fuchsia-400/80 shadow-[0_0_18px_rgba(217,70,239,0.65)]',
    labelIdle: 'text-slate-200 group-hover:text-fuchsia-300',
    labelActive: 'text-white font-extrabold drop-shadow-[0_0_8px_rgba(255,255,255,0.35)]',
    arrowColor: 'text-fuchsia-400',
  },
  purple: {
    idleBtn: 'border-l-4 border-transparent',
    hoverBtn: 'hover:bg-purple-950/30 hover:border-purple-400',
    activeBorderLeft: 'border-l-4 border-purple-300',
    activeGradient: 'bg-gradient-to-r from-purple-500/25 via-purple-500/10 to-transparent',
    activeNeonShadow:
      'shadow-[0_0_25px_rgba(168,85,247,0.45),inset_0_0_15px_rgba(168,85,247,0.15)]',
    iconIdle:
      'bg-purple-950/60 text-purple-400 border border-purple-800/70 shadow-[0_0_10px_rgba(168,85,247,0.2)]',
    iconActive:
      'bg-purple-500/35 text-purple-200 border border-purple-400/80 shadow-[0_0_18px_rgba(168,85,247,0.65)]',
    labelIdle: 'text-slate-200 group-hover:text-purple-300',
    labelActive: 'text-white font-extrabold drop-shadow-[0_0_8px_rgba(255,255,255,0.35)]',
    arrowColor: 'text-purple-400',
  },
  teal: {
    idleBtn: 'border-l-4 border-transparent',
    hoverBtn: 'hover:bg-teal-950/30 hover:border-teal-400',
    activeBorderLeft: 'border-l-4 border-teal-300',
    activeGradient: 'bg-gradient-to-r from-teal-500/25 via-teal-500/10 to-transparent',
    activeNeonShadow:
      'shadow-[0_0_25px_rgba(20,184,166,0.45),inset_0_0_15px_rgba(20,184,166,0.15)]',
    iconIdle:
      'bg-teal-950/60 text-teal-400 border border-teal-800/70 shadow-[0_0_10px_rgba(20,184,166,0.2)]',
    iconActive:
      'bg-teal-500/35 text-teal-200 border border-teal-400/80 shadow-[0_0_18px_rgba(20,184,166,0.65)]',
    labelIdle: 'text-slate-200 group-hover:text-teal-300',
    labelActive: 'text-white font-extrabold drop-shadow-[0_0_8px_rgba(255,255,255,0.35)]',
    arrowColor: 'text-teal-400',
  },
  rose: {
    idleBtn: 'border-l-4 border-transparent',
    hoverBtn: 'hover:bg-rose-950/30 hover:border-rose-400',
    activeBorderLeft: 'border-l-4 border-rose-300',
    activeGradient: 'bg-gradient-to-r from-rose-500/25 via-rose-500/10 to-transparent',
    activeNeonShadow:
      'shadow-[0_0_25px_rgba(244,63,94,0.45),inset_0_0_15px_rgba(244,63,94,0.15)]',
    iconIdle:
      'bg-rose-950/60 text-rose-400 border border-rose-800/70 shadow-[0_0_10px_rgba(244,63,94,0.2)]',
    iconActive:
      'bg-rose-500/35 text-rose-200 border border-rose-400/80 shadow-[0_0_18px_rgba(244,63,94,0.65)]',
    labelIdle: 'text-slate-200 group-hover:text-rose-300',
    labelActive: 'text-white font-extrabold drop-shadow-[0_0_8px_rgba(255,255,255,0.35)]',
    arrowColor: 'text-rose-400',
  },
  amber: {
    idleBtn: 'border-l-4 border-transparent',
    hoverBtn: 'hover:bg-amber-950/30 hover:border-amber-400',
    activeBorderLeft: 'border-l-4 border-amber-300',
    activeGradient: 'bg-gradient-to-r from-amber-500/25 via-amber-500/10 to-transparent',
    activeNeonShadow:
      'shadow-[0_0_25px_rgba(245,158,11,0.45),inset_0_0_15px_rgba(245,158,11,0.15)]',
    iconIdle:
      'bg-slate-800/80 text-amber-300 border border-slate-700 shadow-[0_0_10px_rgba(245,158,11,0.18)]',
    iconActive:
      'bg-amber-500/35 text-amber-200 border border-amber-400/80 shadow-[0_0_18px_rgba(245,158,11,0.65)]',
    labelIdle: 'text-slate-200 group-hover:text-amber-300',
    labelActive: 'text-white font-extrabold drop-shadow-[0_0_8px_rgba(255,255,255,0.35)]',
    arrowColor: 'text-amber-400',
  },
} satisfies Record<string, MenuColorConfig>;

const NAV_SECTIONS: Array<{
  title: string;
  items: Array<{
    id: ActiveTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    colors: MenuColorConfig;
  }>;
}> = [
  {
    title: 'Utama & Transaksi',
    items: [
      {
        id: 'dashboard',
        label: 'Ringkasan',
        icon: LayoutDashboard,
        colors: MENU_COLOR_CONFIG.emerald,
      },
      {
        id: 'sales',
        label: 'Penjualan Lapak',
        icon: ShoppingCart,
        colors: MENU_COLOR_CONFIG.electricBlue,
      },
      {
        id: 'purchases',
        label: 'Belanja Pertamina',
        icon: Truck,
        colors: MENU_COLOR_CONFIG.fuchsia,
      },
    ],
  },
  {
    title: 'Master & Gudang',
    items: [
      {
        id: 'lapak',
        label: 'Daftar Lapak',
        icon: Store,
        colors: MENU_COLOR_CONFIG.cyan,
      },
      {
        id: 'stock',
        label: 'Produk & Stok',
        icon: Boxes,
        colors: MENU_COLOR_CONFIG.purple,
      },
    ],
  },
  {
    title: 'Keuangan & Laporan',
    items: [
      {
        id: 'expenses',
        label: 'Biaya Operasional',
        icon: Receipt,
        colors: MENU_COLOR_CONFIG.teal,
      },
      {
        id: 'report',
        label: 'Laporan Laba Rugi',
        icon: BarChart3,
        colors: MENU_COLOR_CONFIG.rose,
      },
    ],
  },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  onOpenSettings,
  mobileOpen,
  onCloseMobile,
}) => {
  const { data } = useGasStore();
  const totalStock = data.products.reduce((acc, p) => acc + p.stock, 0);
  const lowStockCount = data.products.filter((p) => p.stock <= p.minStock).length;

  const content = (
    <div className="relative flex h-full flex-col bg-slate-950 text-slate-100 border-r border-slate-800 select-none overflow-hidden">
      {/* Radial ambient amber top light */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-amber-950/20 via-slate-950 to-slate-950" />
      <div className="pointer-events-none absolute -top-12 left-1/2 -translate-x-1/2 h-40 w-64 rounded-full bg-amber-500/10 blur-3xl" />

      {/* 1px Top Amber Accent Line */}
      <div className="relative z-10 h-[1px] w-full bg-gradient-to-r from-transparent via-amber-500/60 to-transparent shrink-0" />

      {/* Brand Card */}
      <div className="relative z-10 px-3.5 pt-4 pb-3.5 border-b border-slate-800">
        <div className="flex items-center justify-between gap-2 rounded-2xl bg-gradient-to-br from-slate-900/95 via-slate-950 to-slate-900/90 border border-amber-500/30 hover:border-amber-500/60 shadow-[0_0_22px_rgba(245,158,11,0.12)] px-3.5 py-3 transition-colors">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-600 via-amber-500 to-amber-400 text-slate-950 shadow-[0_0_16px_rgba(245,158,11,0.6)]">
              <Flame className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="font-display text-base font-bold tracking-tight text-white whitespace-nowrap">
                GasNiaga
              </div>
              <div className="text-[11px] font-medium text-amber-400/90 truncate">
                {data.businessName}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Tutup menu"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Navigation Sections */}
      <nav className="relative z-10 flex-1 overflow-y-auto dark-scroll px-3.5 py-4 space-y-5">
        {NAV_SECTIONS.map((section) => (
          <div key={section.title} className="space-y-1.5">
            <div className="px-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-500">
              <Zap className="h-3 w-3 text-amber-500/70 shrink-0" />
              <span>{section.title}</span>
            </div>

            <div className="space-y-1.5">
              {section.items.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                const c = item.colors;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectTab(item.id);
                      onCloseMobile();
                    }}
                    className={`group w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-r-xl rounded-l-md text-sm font-medium transition-all duration-150 whitespace-nowrap ${
                      isActive
                        ? `${c.activeBorderLeft} ${c.activeGradient} ${c.activeNeonShadow}`
                        : `${c.idleBtn} ${c.hoverBtn}`
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-all duration-150 ${
                          isActive ? c.iconActive : c.iconIdle
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <span
                        className={`truncate transition-colors ${
                          isActive ? c.labelActive : c.labelIdle
                        }`}
                      >
                        {item.label}
                      </span>
                    </div>

                    <ChevronRight
                      className={`h-4 w-4 shrink-0 transition-all duration-150 ${c.arrowColor} ${
                        isActive
                          ? 'opacity-100 translate-x-0'
                          : 'opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Footer Info & Settings */}
      <div className="relative z-10 p-3.5 bg-slate-950/90 border-t border-slate-800 space-y-2.5">
        <div className="rounded-xl bg-gradient-to-b from-slate-900/90 to-slate-950 border border-slate-800 p-3 space-y-2 text-xs text-slate-400">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-slate-300 font-medium">
              <ShieldCheck
                className={`h-4 w-4 shrink-0 ${
                  lowStockCount > 0 ? 'text-amber-400' : 'text-emerald-400'
                }`}
              />
              <span>Stok Gudang</span>
            </div>
            <span
              className={`font-mono-num font-bold text-xs ${
                lowStockCount > 0 ? 'text-amber-300' : 'text-emerald-300'
              }`}
            >
              {totalStock} tbg
            </span>
          </div>

          <div className="pt-2 border-t border-slate-800 space-y-1 text-[11px]">
            <div className="flex items-center gap-1.5 truncate">
              <MapPin className="h-3.5 w-3.5 text-amber-500 shrink-0" />
              <span className="text-slate-300 truncate">{data.businessName}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 truncate">
                <UserCheck className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                <span className="text-amber-400 truncate">{data.ownerName}</span>
              </div>
              {lowStockCount > 0 && (
                <span className="text-rose-400 font-semibold shrink-0">
                  {lowStockCount} menipis
                </span>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            onOpenSettings();
            onCloseMobile();
          }}
          className={`group w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-r-xl rounded-l-md text-sm font-medium transition-all duration-150 whitespace-nowrap ${MENU_COLOR_CONFIG.amber.idleBtn} ${MENU_COLOR_CONFIG.amber.hoverBtn}`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-all ${MENU_COLOR_CONFIG.amber.iconIdle}`}
            >
              <Settings className="h-4 w-4" />
            </span>
            <span className={`truncate ${MENU_COLOR_CONFIG.amber.labelIdle}`}>
              Pengaturan & Backup
            </span>
          </div>
          <ChevronRight
            className={`h-4 w-4 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all shrink-0 ${MENU_COLOR_CONFIG.amber.arrowColor}`}
          />
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="no-print hidden lg:block w-[276px] shrink-0 h-screen sticky top-0">
        {content}
      </aside>

      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <aside className="relative w-[280px] max-w-[85vw] h-full z-10">{content}</aside>
        </div>
      )}
    </>
  );
};
