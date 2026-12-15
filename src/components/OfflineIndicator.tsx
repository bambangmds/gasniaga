import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/usePWAInstall';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="no-print fixed bottom-4 right-4 z-50 flex items-center gap-2 rounded-xl bg-slate-950 border border-amber-500/40 px-3.5 py-2 text-xs font-medium text-amber-200 shadow-lg">
      <WifiOff className="h-3.5 w-3.5 text-amber-400 shrink-0" />
      <span>Mode Offline — Menampilkan data tersimpan.</span>
    </div>
  );
};
