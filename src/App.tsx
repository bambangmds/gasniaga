import React, { useState } from 'react';
import { X } from 'lucide-react';
import { GasStoreProvider, useGasStore } from './context/GasStoreContext';
import { ActiveTab } from './types/gas';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { DashboardView } from './components/DashboardView';
import { LapakSalesView } from './components/LapakSalesView';
import { PertaminaPurchaseView } from './components/PertaminaPurchaseView';
import { LapakDirectoryView } from './components/LapakDirectoryView';
import { ProductsStockView } from './components/ProductsStockView';
import { ExpensesView } from './components/ExpensesView';
import { ProfitLossReportView } from './components/ProfitLossReportView';
import { DataSettingsModal } from './components/DataSettingsModal';
import { OfflineIndicator } from './components/OfflineIndicator';

const AppWorkspace: React.FC = () => {
  const { isLoading, errorMessage, clearError } = useGasStore();
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  const [saleModalTrigger, setSaleModalTrigger] = useState(0);
  const [purchaseModalTrigger, setPurchaseModalTrigger] = useState(0);
  const [preselectedProductId, setPreselectedProductId] = useState<string | null>(null);

  const handleQuickNewSale = () => {
    setActiveTab('sales');
    setSaleModalTrigger((n) => n + 1);
  };

  const handleQuickNewPurchase = (productId?: string) => {
    setPreselectedProductId(productId || null);
    setActiveTab('purchases');
    setPurchaseModalTrigger((n) => n + 1);
  };

  return (
    <div className="min-h-screen flex bg-gradient-to-b from-[#EEF4FF] via-[#F4F7FC] to-[#F4F7FC] text-slate-900">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenSettings={() => setShowSettings(true)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar
          activeTab={activeTab}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onQuickNewSale={handleQuickNewSale}
          onQuickNewPurchase={() => handleQuickNewPurchase()}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {errorMessage && (
            <div className="mb-5 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 flex items-center justify-between gap-3 text-sm text-rose-800">
              <span>{errorMessage}</span>
              <button
                type="button"
                onClick={clearError}
                className="p-1 rounded-lg hover:bg-rose-100 text-rose-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {isLoading ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="h-32 rounded-2xl bg-white border border-slate-200/80 p-5 animate-pulse"
                  />
                ))}
              </div>
              <div className="h-80 rounded-2xl bg-white border border-slate-200/80 animate-pulse" />
            </div>
          ) : (
            <>
              {activeTab === 'dashboard' && (
                <DashboardView
                  onNavigate={setActiveTab}
                  onQuickNewPurchase={handleQuickNewPurchase}
                  onQuickNewSale={handleQuickNewSale}
                />
              )}
              {activeTab === 'sales' && <LapakSalesView openModalTrigger={saleModalTrigger} />}
              {activeTab === 'purchases' && (
                <PertaminaPurchaseView
                  preselectedProductId={preselectedProductId}
                  openModalTrigger={purchaseModalTrigger}
                />
              )}
              {activeTab === 'lapak' && <LapakDirectoryView />}
              {activeTab === 'stock' && (
                <ProductsStockView onQuickRestock={(pid) => handleQuickNewPurchase(pid)} />
              )}
              {activeTab === 'expenses' && <ExpensesView />}
              {activeTab === 'report' && <ProfitLossReportView />}
            </>
          )}
        </main>
      </div>

      {showSettings && <DataSettingsModal onClose={() => setShowSettings(false)} />}
      <OfflineIndicator />
    </div>
  );
};

export default function App() {
  return (
    <GasStoreProvider>
      <AppWorkspace />
    </GasStoreProvider>
  );
}
