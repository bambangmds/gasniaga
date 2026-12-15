import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  FileText,
  Flame,
  Printer,
  Receipt,
  ScrollText,
  Truck,
  X,
} from 'lucide-react';
import { LapakCustomer, SaleTransaction } from '../types/gas';
import { formatDateID, formatNumber, formatRp, terbilangRupiah } from '../utils/format';

export type SaleDocumentType = 'invoice' | 'delivery' | 'receipt' | 'thermal';

interface SaleDocumentsModalProps {
  sale: SaleTransaction;
  lapak?: LapakCustomer;
  businessName: string;
  ownerName: string;
  initialDoc?: SaleDocumentType;
  onClose: () => void;
  onOpenSettle?: (sale: SaleTransaction) => void;
}

const DOC_TABS: Array<{
  id: SaleDocumentType;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'invoice', label: 'Faktur Penjualan', icon: FileText },
  { id: 'delivery', label: 'Surat Jalan', icon: Truck },
  { id: 'receipt', label: 'Kwitansi', icon: ScrollText },
  { id: 'thermal', label: 'Struk 80mm', icon: Receipt },
];

export const SaleDocumentsModal: React.FC<SaleDocumentsModalProps> = ({
  sale,
  lapak,
  businessName,
  ownerName,
  initialDoc = 'invoice',
  onClose,
  onOpenSettle,
}) => {
  const [activeDoc, setActiveDoc] = useState<SaleDocumentType>(initialDoc);
  const [copiedWa, setCopiedWa] = useState(false);

  // Delivery Note (Surat Jalan) optional dispatch fields
  const [driverName, setDriverName] = useState('');
  const [vehiclePlate, setVehiclePlate] = useState('');
  const [emptyCylinderMatch, setEmptyCylinderMatch] = useState(true);

  const remainingDebt = Math.max(0, sale.totalAmount - sale.paidAmount);
  const totalQty = useMemo(
    () => sale.items.reduce((sum, item) => sum + item.quantity, 0),
    [sale.items]
  );

  const suratJalanNo = useMemo(
    () => sale.invoiceNo.replace(/^INV-/i, 'SJ-'),
    [sale.invoiceNo]
  );
  const kwitansiNo = useMemo(
    () => sale.invoiceNo.replace(/^INV-/i, 'KWT-'),
    [sale.invoiceNo]
  );

  const handleCopyWhatsApp = async () => {
    const lines = [
      `*${businessName}*`,
      `Nota Penjualan Gas LPG: *${sale.invoiceNo}*`,
      `Tanggal: ${formatDateID(sale.date)}`,
      `Lapak: ${sale.lapakName}`,
      '',
      '*Rincian Pengiriman:*',
      ...sale.items.map(
        (it) => `- ${it.productName}: ${formatNumber(it.quantity)} tbg x ${formatRp(it.unitPrice)} = ${formatRp(it.subtotal)}`
      ),
      '',
      ...(sale.discount > 0 ? [`Diskon: -${formatRp(sale.discount)}`] : []),
      `*Total Tagihan: ${formatRp(sale.totalAmount)}*`,
      `Dibayar: ${formatRp(sale.paidAmount)} (${sale.paymentStatus})`,
      ...(remainingDebt > 0 ? [`*Sisa Tagihan: ${formatRp(remainingDebt)}*`] : []),
      '',
      'Terima kasih atas kerjasamanya.',
    ];

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedWa(true);
      setTimeout(() => setCopiedWa(false), 2000);
    } catch {
      // Fallback ignored cleanly if clipboard unavailable
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs print:static print:inset-auto print:block print:bg-white print:p-0">
      <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-4xl shadow-2xl overflow-hidden max-h-[94vh] flex flex-col print:max-w-none print:w-full print:max-h-none print:shadow-none print:border-none print:rounded-none print:overflow-visible">
        {/* Top Modal Header & Document Tabs */}
        <div className="no-print border-b border-slate-200 bg-slate-950 text-white px-5 py-3.5 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500 text-slate-950">
                <FileText className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <h3 className="font-display text-sm sm:text-base font-bold text-white truncate">
                  Dokumen Penjualan — {sale.invoiceNo}
                </h3>
                <p className="text-xs text-slate-400 truncate">
                  {sale.lapakName} · {formatDateID(sale.date)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCopyWhatsApp}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-700 bg-slate-900 text-slate-200 text-xs font-semibold hover:bg-slate-800 hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                {copiedWa ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    <span className="text-emerald-300">Tersalin</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-cyan-400" />
                    <span>Salin WA</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-gradient-to-r from-blue-600 to-cyan-600 text-white text-xs font-semibold hover:from-blue-700 hover:to-cyan-700 shadow-xs transition-all whitespace-nowrap shrink-0"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>Cetak Dokumen</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                aria-label="Tutup dokumen"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Segmented Document Type Selector */}
          <div className="flex flex-wrap items-center gap-1.5 bg-slate-900 p-1 rounded-xl border border-slate-800">
            {DOC_TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeDoc === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveDoc(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-xs'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Optional Delivery Controls when Surat Jalan is active */}
          {activeDoc === 'delivery' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
              <input
                type="text"
                value={driverName}
                onChange={(e) => setDriverName(e.target.value)}
                placeholder="Nama Supir / Kurir (opsional)"
                className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
              />
              <input
                type="text"
                value={vehiclePlate}
                onChange={(e) => setVehiclePlate(e.target.value)}
                placeholder="No. Polisi Kendaraan (opsional)"
                className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-500 font-mono-num focus:outline-none focus:border-cyan-500"
              />
              <label className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-200 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={emptyCylinderMatch}
                  onChange={(e) => setEmptyCylinderMatch(e.target.checked)}
                  className="rounded border-slate-600 text-cyan-500 focus:ring-0"
                />
                <span>Tukar tabung kosong (1:1)</span>
              </label>
            </div>
          )}
        </div>

        {/* Printable Document Viewport */}
        <div className="flex-1 overflow-y-auto bg-slate-100/80 p-4 sm:p-6 print:bg-white print:p-0 print:overflow-visible">
          {/* 1. FAKTUR PENJUALAN */}
          {activeDoc === 'invoice' && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 max-w-3xl mx-auto shadow-xs print-container space-y-6 text-slate-900">
              {/* Header */}
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 border-b border-slate-200 pb-5">
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-amber-400 print:border print:border-slate-900 print:bg-white print:text-slate-900">
                    <Flame className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="font-display text-xl font-bold text-slate-900">
                      {businessName}
                    </h2>
                    <div className="text-xs text-slate-600 mt-0.5">
                      Agen &amp; Distribusi Resmi Gas LPG · Penanggung Jawab: {ownerName}
                    </div>
                  </div>
                </div>

                <div className="sm:text-right">
                  <div className="font-display text-lg font-bold tracking-wide text-slate-900 uppercase">
                    Faktur Penjualan
                  </div>
                  <div className="font-mono-num text-xs text-slate-600 mt-1 space-y-0.5">
                    <div>
                      No. Faktur: <strong className="text-slate-900">{sale.invoiceNo}</strong>
                    </div>
                    <div>Tanggal: {formatDateID(sale.date)}</div>
                    <div>
                      Status:{' '}
                      <strong
                        className={
                          sale.paymentStatus === 'Lunas'
                            ? 'text-emerald-700'
                            : sale.paymentStatus === 'Sebagian'
                            ? 'text-amber-700'
                            : 'text-rose-700'
                        }
                      >
                        {sale.paymentStatus}
                      </strong>
                    </div>
                  </div>
                </div>
              </div>

              {/* Recipient & Transaction Info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="border border-slate-200 rounded-lg p-3.5 space-y-1">
                  <div className="font-semibold text-slate-500">Kepada Yth.</div>
                  <div className="text-sm font-bold text-slate-900">{sale.lapakName}</div>
                  {lapak?.ownerName && (
                    <div className="text-slate-600">Pemilik / PIC: {lapak.ownerName}</div>
                  )}
                  {(lapak?.area || lapak?.address) && (
                    <div className="text-slate-600">
                      {[lapak.area, lapak.address].filter(Boolean).join(' — ')}
                    </div>
                  )}
                  {lapak?.phone && (
                    <div className="font-mono-num text-slate-600">Telp / WA: {lapak.phone}</div>
                  )}
                </div>

                <div className="border border-slate-200 rounded-lg p-3.5 space-y-1">
                  <div className="font-semibold text-slate-500">Keterangan Transaksi</div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Total Tabung</span>
                    <span className="font-mono-num font-semibold text-slate-900">
                      {formatNumber(totalQty)} Tabung
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Metode / Pembayaran</span>
                    <span className="font-semibold text-slate-900">{sale.paymentStatus}</span>
                  </div>
                  {sale.notes && (
                    <div className="text-slate-600 pt-1 border-t border-slate-100">
                      Catatan: {sale.notes}
                    </div>
                  )}
                </div>
              </div>

              {/* Line Items Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse border border-slate-200">
                  <thead>
                    <tr className="bg-slate-50 text-slate-700 border-b border-slate-200">
                      <th className="py-2.5 px-3 text-left w-10 border-r border-slate-200">No</th>
                      <th className="py-2.5 px-3 text-left border-r border-slate-200">
                        Jenis Tabung Gas
                      </th>
                      <th className="py-2.5 px-3 text-right border-r border-slate-200">Qty</th>
                      <th className="py-2.5 px-3 text-right border-r border-slate-200">
                        Harga Satuan
                      </th>
                      <th className="py-2.5 px-3 text-right">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {sale.items.map((item, idx) => (
                      <tr key={idx}>
                        <td className="py-2.5 px-3 font-mono-num text-slate-500 border-r border-slate-200">
                          {idx + 1}
                        </td>
                        <td className="py-2.5 px-3 font-semibold text-slate-900 border-r border-slate-200">
                          {item.productName}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-num text-slate-800 border-r border-slate-200">
                          {formatNumber(item.quantity)} tbg
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-num text-slate-800 border-r border-slate-200">
                          {formatRp(item.unitPrice)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-num font-semibold text-slate-900">
                          {formatRp(item.subtotal)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Terbilang + Totals */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start pt-1">
                <div className="sm:col-span-7 border border-slate-200 rounded-lg p-3.5 text-xs bg-slate-50/70">
                  <div className="font-semibold text-slate-500 mb-1">Terbilang:</div>
                  <div className="italic font-medium text-slate-800">
                    {terbilangRupiah(sale.totalAmount)}
                  </div>
                </div>

                <div className="sm:col-span-5 space-y-1.5 text-xs border border-slate-200 rounded-lg p-3.5">
                  <div className="flex justify-between text-slate-600">
                    <span>Subtotal</span>
                    <span className="font-mono-num">{formatRp(sale.subtotal)}</span>
                  </div>
                  {sale.discount > 0 && (
                    <div className="flex justify-between text-slate-600">
                      <span>Potongan / Diskon</span>
                      <span className="font-mono-num">-{formatRp(sale.discount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-sm font-bold text-slate-900 pt-1.5 border-t border-slate-200">
                    <span>Total Tagihan</span>
                    <span className="font-mono-num">{formatRp(sale.totalAmount)}</span>
                  </div>
                  <div className="flex justify-between text-slate-700 pt-1">
                    <span>Sudah Dibayar</span>
                    <span className="font-mono-num font-semibold text-emerald-700">
                      {formatRp(sale.paidAmount)}
                    </span>
                  </div>
                  {remainingDebt > 0 && (
                    <div className="flex justify-between font-bold text-rose-700 pt-1 border-t border-slate-100">
                      <span>Sisa Tagihan</span>
                      <span className="font-mono-num">{formatRp(remainingDebt)}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Signatures */}
              <div className="grid grid-cols-2 gap-8 pt-6 text-xs text-center">
                <div>
                  <div className="text-slate-600">Penerima / Pemilik Lapak,</div>
                  <div className="h-16" />
                  <div className="font-semibold text-slate-900 border-t border-slate-300 pt-1.5 mx-6">
                    {lapak?.ownerName || sale.lapakName}
                  </div>
                </div>
                <div>
                  <div className="text-slate-600">Hormat Kami,</div>
                  <div className="h-16" />
                  <div className="font-semibold text-slate-900 border-t border-slate-300 pt-1.5 mx-6">
                    {ownerName} ({businessName})
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 2. SURAT JALAN */}
          {activeDoc === 'delivery' && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 max-w-3xl mx-auto shadow-xs print-container space-y-6 text-slate-900">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 border-b border-slate-200 pb-5">
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-amber-400 print:border print:border-slate-900 print:bg-white print:text-slate-900">
                    <Truck className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="font-display text-xl font-bold text-slate-900">
                      {businessName}
                    </h2>
                    <div className="text-xs text-slate-600 mt-0.5">
                      Pengiriman &amp; Serah Terima Tabung Gas LPG
                    </div>
                  </div>
                </div>

                <div className="sm:text-right">
                  <div className="font-display text-lg font-bold tracking-wide text-slate-900 uppercase">
                    Surat Jalan
                  </div>
                  <div className="font-mono-num text-xs text-slate-600 mt-1 space-y-0.5">
                    <div>
                      No. Surat Jalan: <strong className="text-slate-900">{suratJalanNo}</strong>
                    </div>
                    <div>Ref. Faktur: {sale.invoiceNo}</div>
                    <div>Tanggal Kirim: {formatDateID(sale.date)}</div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="border border-slate-200 rounded-lg p-3.5 space-y-1">
                  <div className="font-semibold text-slate-500">Tujuan Pengiriman</div>
                  <div className="text-sm font-bold text-slate-900">{sale.lapakName}</div>
                  {lapak?.ownerName && (
                    <div className="text-slate-600">PIC / Penerima: {lapak.ownerName}</div>
                  )}
                  <div className="text-slate-600">
                    {[lapak?.area, lapak?.address].filter(Boolean).join(' — ') ||
                      'Alamat sesuai data lapak'}
                  </div>
                  {lapak?.phone && (
                    <div className="font-mono-num text-slate-600">Telp / WA: {lapak.phone}</div>
                  )}
                </div>

                <div className="border border-slate-200 rounded-lg p-3.5 space-y-1.5">
                  <div className="font-semibold text-slate-500">Armada &amp; Petugas Antar</div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Supir / Kurir</span>
                    <span className="font-semibold text-slate-900">
                      {driverName.trim() || '________________________'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">No. Polisi Kendaraan</span>
                    <span className="font-mono-num font-semibold text-slate-900">
                      {vehiclePlate.trim() || '________________________'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">Total Muatan Gas</span>
                    <span className="font-mono-num font-bold text-slate-900">
                      {formatNumber(totalQty)} Tabung Isi
                    </span>
                  </div>
                </div>
              </div>

              {/* Delivery Items Table (No prices on Surat Jalan) */}
              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse border border-slate-200">
                  <thead>
                    <tr className="bg-slate-50 text-slate-700 border-b border-slate-200">
                      <th className="py-2.5 px-3 text-left w-10 border-r border-slate-200">No</th>
                      <th className="py-2.5 px-3 text-left border-r border-slate-200">
                        Jenis Produk Gas
                      </th>
                      <th className="py-2.5 px-3 text-right border-r border-slate-200">
                        Dikirim (Tabung Isi)
                      </th>
                      <th className="py-2.5 px-3 text-right border-r border-slate-200">
                        Tabung Kosong Kembali
                      </th>
                      <th className="py-2.5 px-3 text-left">Kondisi Segel / Catatan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {sale.items.map((item, idx) => (
                      <tr key={idx}>
                        <td className="py-2.5 px-3 font-mono-num text-slate-500 border-r border-slate-200">
                          {idx + 1}
                        </td>
                        <td className="py-2.5 px-3 font-semibold text-slate-900 border-r border-slate-200">
                          {item.productName}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-num font-semibold text-slate-900 border-r border-slate-200">
                          {formatNumber(item.quantity)} tabung
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono-num text-slate-700 border-r border-slate-200">
                          {emptyCylinderMatch ? `${formatNumber(item.quantity)} tabung` : '______ tabung'}
                        </td>
                        <td className="py-2.5 px-3 text-slate-600">Segel Utuh / Baik</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="bg-slate-50 font-bold text-slate-900 border-t border-slate-200">
                      <td colSpan={2} className="py-2.5 px-3 text-right border-r border-slate-200">
                        Total Tabung
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num border-r border-slate-200">
                        {formatNumber(totalQty)} tabung
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-num border-r border-slate-200">
                        {emptyCylinderMatch ? `${formatNumber(totalQty)} tabung` : '______ tabung'}
                      </td>
                      <td className="py-2.5 px-3" />
                    </tr>
                  </tfoot>
                </table>
              </div>

              <div className="border border-slate-200 rounded-lg p-3.5 text-xs text-slate-600 bg-slate-50/70">
                Pernyataan Penerimaan: Tabung gas tersebut di atas telah diterima oleh pihak lapak
                dalam kondisi baik, segel resmi terpasang utuh, dan jumlah tabung telah diperiksa
                bersama petugas pengantar.
                {sale.notes ? ` Catatan tambahan: ${sale.notes}.` : ''}
              </div>

              <div className="grid grid-cols-3 gap-4 pt-6 text-xs text-center">
                <div>
                  <div className="text-slate-600">Bagian Gudang,</div>
                  <div className="h-16" />
                  <div className="font-semibold text-slate-900 border-t border-slate-300 pt-1.5 mx-3">
                    {ownerName}
                  </div>
                </div>
                <div>
                  <div className="text-slate-600">Supir / Pengantar,</div>
                  <div className="h-16" />
                  <div className="font-semibold text-slate-900 border-t border-slate-300 pt-1.5 mx-3">
                    {driverName.trim() || '( ..................... )'}
                  </div>
                </div>
                <div>
                  <div className="text-slate-600">Penerima (Lapak),</div>
                  <div className="h-16" />
                  <div className="font-semibold text-slate-900 border-t border-slate-300 pt-1.5 mx-3">
                    {lapak?.ownerName || sale.lapakName}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 3. KWITANSI PEMBAYARAN */}
          {activeDoc === 'receipt' && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 max-w-3xl mx-auto shadow-xs print-container space-y-6 text-slate-900">
              {sale.paidAmount <= 0 ? (
                <div className="py-10 text-center space-y-3">
                  <ScrollText className="h-10 w-10 text-amber-500 mx-auto" />
                  <h3 className="font-display text-lg font-bold text-slate-900">
                    Belum Ada Pembayaran Masuk
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto">
                    Faktur <strong>{sale.invoiceNo}</strong> berstatus <strong>Piutang</strong>{' '}
                    dengan nominal terbayar Rp 0. Gunakan tab <strong>Faktur Penjualan</strong> untuk
                    menagih lapak, atau catat pembayaran terlebih dahulu untuk menerbitkan kwitansi.
                  </p>
                  {onOpenSettle && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenSettle(sale);
                      }}
                      className="no-print inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-xs font-semibold hover:from-emerald-700 hover:to-teal-700"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Catat Pembayaran Sekarang</span>
                    </button>
                  )}
                </div>
              ) : (
                <>
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 border-b-2 border-slate-900 pb-4">
                    <div>
                      <h2 className="font-display text-xl font-bold text-slate-900">
                        {businessName}
                      </h2>
                      <div className="text-xs text-slate-600 mt-0.5">
                        Bukti Penerimaan Pembayaran Resmi
                      </div>
                    </div>
                    <div className="sm:text-right">
                      <div className="font-display text-lg font-bold tracking-wide text-slate-900 uppercase">
                        Kwitansi Pembayaran
                      </div>
                      <div className="font-mono-num text-xs text-slate-600 mt-1">
                        No. <strong className="text-slate-900">{kwitansiNo}</strong> ·{' '}
                        {formatDateID(sale.date)}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4 text-xs sm:text-sm">
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4 items-baseline border-b border-slate-100 pb-3">
                      <span className="sm:col-span-4 font-semibold text-slate-600">
                        Sudah Terima Dari
                      </span>
                      <span className="sm:col-span-8 font-bold text-slate-900">
                        {sale.lapakName}
                        {lapak?.ownerName ? ` (${lapak.ownerName})` : ''}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4 items-baseline border-b border-slate-100 pb-3">
                      <span className="sm:col-span-4 font-semibold text-slate-600">
                        Banyaknya Uang
                      </span>
                      <span className="sm:col-span-8 italic font-semibold text-slate-900 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                        # {terbilangRupiah(sale.paidAmount)} #
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4 items-baseline border-b border-slate-100 pb-3">
                      <span className="sm:col-span-4 font-semibold text-slate-600">
                        Untuk Pembayaran
                      </span>
                      <div className="sm:col-span-8 text-slate-800 space-y-1">
                        <div className="font-medium">
                          {sale.paymentStatus === 'Lunas'
                            ? `Pelunasan Faktur Penjualan Gas LPG No. ${sale.invoiceNo}`
                            : `Pembayaran Sebagian (DP) Faktur Gas LPG No. ${sale.invoiceNo}`}
                        </div>
                        <div className="text-xs text-slate-600">
                          {sale.items
                            .map((it) => `${it.productName} (${formatNumber(it.quantity)} tbg)`)
                            .join(', ')}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pt-2">
                    <div className="border-2 border-slate-900 rounded-lg px-5 py-3 bg-slate-50 inline-block">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        Jumlah Diterima
                      </div>
                      <div className="font-mono-num text-xl font-bold text-slate-900 mt-0.5">
                        {formatRp(sale.paidAmount)},-
                      </div>
                      <div className="text-[11px] font-medium text-slate-600 mt-0.5">
                        {remainingDebt > 0
                          ? `Status: Pembayaran Sebagian · Sisa ${formatRp(remainingDebt)}`
                          : 'Status: LUNAS'}
                      </div>
                    </div>

                    <div className="text-center text-xs sm:min-w-[200px]">
                      <div className="text-slate-600">
                        Diterima Tanggal {formatDateID(sale.date)}
                      </div>
                      <div className="h-14" />
                      <div className="font-semibold text-slate-900 border-t border-slate-300 pt-1.5">
                        {ownerName} ({businessName})
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* 4. STRUK THERMAL 80MM */}
          {activeDoc === 'thermal' && (
            <div className="bg-white border border-slate-200 rounded-xl p-5 max-w-[330px] mx-auto shadow-xs print-container font-mono text-xs text-slate-900 space-y-3">
              <div className="text-center border-b border-dashed border-slate-400 pb-3 space-y-0.5">
                <div className="font-bold text-sm uppercase tracking-wide">{businessName}</div>
                <div className="text-[11px] text-slate-600">Agen Gas LPG Resmi</div>
                <div className="text-[11px] text-slate-600">Penanggung Jawab: {ownerName}</div>
              </div>

              <div className="space-y-0.5 text-[11px] border-b border-dashed border-slate-400 pb-2.5">
                <div className="flex justify-between">
                  <span>No:</span>
                  <span className="font-bold">{sale.invoiceNo}</span>
                </div>
                <div className="flex justify-between">
                  <span>Tgl:</span>
                  <span>{formatDateID(sale.date)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Lapak:</span>
                  <span className="font-bold text-right truncate max-w-[180px]">
                    {sale.lapakName}
                  </span>
                </div>
              </div>

              <div className="space-y-2 border-b border-dashed border-slate-400 pb-2.5 text-[11px]">
                {sale.items.map((it, idx) => (
                  <div key={idx}>
                    <div className="font-semibold">{it.productName}</div>
                    <div className="flex justify-between text-slate-700">
                      <span>
                        {formatNumber(it.quantity)} x {formatRp(it.unitPrice)}
                      </span>
                      <span className="font-semibold text-slate-900">{formatRp(it.subtotal)}</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-1 text-[11px] border-b border-dashed border-slate-400 pb-2.5">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span>{formatRp(sale.subtotal)}</span>
                </div>
                {sale.discount > 0 && (
                  <div className="flex justify-between">
                    <span>Diskon</span>
                    <span>-{formatRp(sale.discount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-xs font-bold pt-1">
                  <span>TOTAL</span>
                  <span>{formatRp(sale.totalAmount)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Bayar ({sale.paymentStatus})</span>
                  <span>{formatRp(sale.paidAmount)}</span>
                </div>
                {remainingDebt > 0 && (
                  <div className="flex justify-between font-bold">
                    <span>SISA PIUTANG</span>
                    <span>{formatRp(remainingDebt)}</span>
                  </div>
                )}
              </div>

              <div className="text-center text-[11px] text-slate-600 pt-1 space-y-0.5">
                <div>Total Tabung: {formatNumber(totalQty)} tbg</div>
                <div>Terima kasih atas kerjasamanya</div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
