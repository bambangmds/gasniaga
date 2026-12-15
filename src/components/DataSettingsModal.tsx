import React, { useRef, useState } from 'react';
import { Download, RotateCcw, Trash2, Upload, X } from 'lucide-react';
import { useGasStore } from '../context/GasStoreContext';
import { PWAInstallButton } from './PWAInstallButton';

interface DataSettingsModalProps {
  onClose: () => void;
}

export const DataSettingsModal: React.FC<DataSettingsModalProps> = ({ onClose }) => {
  const {
    data,
    updateBusinessProfile,
    resetToDemo,
    resetToEmpty,
    importBackupJSON,
  } = useGasStore();

  const [businessName, setBusinessName] = useState(data.businessName);
  const [ownerName, setOwnerName] = useState(data.ownerName);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await updateBusinessProfile(businessName, ownerName);
    setFeedback(res.ok ? 'Profil usaha berhasil diperbarui.' : res.error || 'Gagal memperbarui profil.');
  };

  const handleExportJSON = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `backup-gasniaga-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setFeedback('File backup JSON berhasil diunduh.');
  };

  const handleImportJSON = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = await importBackupJSON(text);
    if (res.ok) {
      setFeedback('Data backup berhasil dipulihkan.');
    } else {
      setFeedback(res.error || 'Gagal membaca file backup.');
    }
    e.target.value = '';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs">
      <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-lg shadow-xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0 bg-gradient-to-r from-[#0B1736] to-[#132959] text-white">
          <h3 className="font-display text-base font-bold">
            Pengaturan Usaha & Backup Data
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-6 overflow-y-auto">
          {feedback && (
            <div className="rounded-xl bg-blue-50 border border-blue-200 px-4 py-2.5 text-xs font-medium text-blue-800">
              {feedback}
            </div>
          )}

          <form onSubmit={handleSaveProfile} className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-blue-700">
              Identitas Agen / Pangkalan
            </h4>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nama Usaha / Agen Gas
              </label>
              <input
                type="text"
                required
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nama Pemilik
              </label>
              <input
                type="text"
                required
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-blue-500"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 text-white text-xs font-semibold hover:from-blue-700 hover:to-cyan-700"
              >
                Simpan Profil
              </button>
            </div>
          </form>

          <div className="pt-4 border-t border-slate-100 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-700">
              Ekspor & Impor Data (JSON)
            </h4>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={handleExportJSON}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-emerald-200 bg-emerald-50/70 text-xs font-semibold text-emerald-700 hover:bg-emerald-100/70"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Unduh Backup JSON</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-blue-200 bg-blue-50/70 text-xs font-semibold text-blue-700 hover:bg-blue-100/70"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Pulihkan dari JSON</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json"
                onChange={handleImportJSON}
                className="hidden"
              />
              <PWAInstallButton variant="settings" />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-amber-700">
              Reset Data Transaksi
            </h4>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={async () => {
                  const res = await resetToDemo();
                  setFeedback(res.ok ? 'Data contoh berhasil dimuat ulang.' : res.error || 'Gagal memuat data contoh.');
                }}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Muat Data Contoh</span>
              </button>

              {!confirmClear ? (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-rose-200 bg-rose-50/60 text-xs font-semibold text-rose-700 hover:bg-rose-100/70"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Mulai Data Kosong</span>
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await resetToEmpty();
                      setConfirmClear(false);
                      setFeedback(
                        res.ok
                          ? 'Semua transaksi dikosongkan. Siap digunakan dari awal.'
                          : res.error || 'Gagal mengosongkan data.'
                      );
                    }}
                    className="px-3.5 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700"
                  >
                    Ya, Kosongkan Semua
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600"
                  >
                    Batal
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
