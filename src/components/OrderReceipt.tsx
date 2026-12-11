import { useRef, useState } from 'react';
import { X, Download, Share2, Scissors, Loader2 } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { toPng } from 'html-to-image';
import { useI18n } from '../i18n/context';
import { useAuth } from '../auth/context';
import { formatDate } from '../utils/formatDate';

const isNativeApp = navigator.userAgent.includes('DarziBook');
const canShare = isNativeApp || !!navigator.share;

async function nativeSaveAndShare(base64: string, fileName: string, title?: string) {
  const { Filesystem, Directory } = await import('@capacitor/filesystem');
  const { Share } = await import('@capacitor/share');
  const saved = await Filesystem.writeFile({
    path: fileName,
    data: base64,
    directory: Directory.Cache,
  });
  await Share.share({ title: title || fileName, url: saved.uri, dialogTitle: title || fileName });
}

interface ReceiptProps {
  order: {
    id: number;
    orderNumber?: string | null;
    garmentType: string;
    garmentName: string;
    dueDate: string;
    totalAmount: number;
    paidAmount: number;
    createdAt: Date | string;
    status: string;
  };
  customer: { name: string; phone: string };
  tailor?: { name: string; shopName?: string | null } | null;
  familyMember?: { name: string } | null;
  upiId?: string | null;
  onClose: () => void;
}

export default function OrderReceipt({ order, customer, tailor, familyMember, upiId, onClose }: ReceiptProps) {
  const { t } = useI18n();
  const { user } = useAuth();
  const shopName = tailor?.shopName || user?.shopName || null;
  const tailorName = tailor?.name || user?.name || null;
  const receiptRef = useRef<HTMLDivElement>(null);

  const balance = order.totalAmount - order.paidAmount;
  const [downloading, setDownloading] = useState(false);
  const [sharing, setSharing] = useState(false);
  const orderLabel = order.orderNumber || `#${order.id}`;
  const fileName = `DarziBook-Receipt-${order.orderNumber || order.id}.png`;

  async function captureReceipt(): Promise<string | null> {
    if (!receiptRef.current) return null;
    try {
      return await toPng(receiptRef.current, {
        pixelRatio: 2,
        backgroundColor: '#ffffff',
        cacheBust: true,
      });
    } catch (err) {
      return null;
    }
  }

  async function handleDownload() {
    setDownloading(true);
    try {
      const dataUrl = await captureReceipt();
      if (!dataUrl) { setDownloading(false); return; }

      if (isNativeApp) {
        await nativeSaveAndShare(dataUrl.split(',')[1], fileName);
      } else {
        const link = document.createElement('a');
        link.download = fileName;
        link.href = dataUrl;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
    } catch {
      // download failed
    }
    setDownloading(false);
  }

  async function handleShare() {
    setSharing(true);
    try {
      const dataUrl = await captureReceipt();
      if (!dataUrl) { setSharing(false); return; }

      if (isNativeApp) {
        await nativeSaveAndShare(dataUrl.split(',')[1], fileName, `${t.order.receipt} ${orderLabel}`);
      } else {
        const res = await fetch(dataUrl);
        const blob = await res.blob();
        const file = new File([blob], fileName, { type: 'image/png' });

        if (navigator.share && navigator.canShare?.({ files: [file] })) {
          await navigator.share({ files: [file], title: `${t.order.receipt} ${orderLabel}` });
        } else {
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.download = fileName;
          link.href = url;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          URL.revokeObjectURL(url);
        }
      }
    } catch {
      // share failed
    }
    setSharing(false);
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl w-full max-w-sm max-h-[90dvh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        {/* Modal header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
          <h2 className="text-base font-bold text-slate-900">{t.order.receipt}</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 active:bg-slate-200 transition-colors" title={t.common.close}>
            <X size={20} className="text-slate-500" />
          </button>
        </div>

        {/* Receipt content (captured as image) */}
        <div ref={receiptRef} className="bg-white p-5">
          {/* Shop header */}
          <div className="text-center mb-4 pb-3 border-b-2 border-dashed border-slate-200">
            <div className="flex items-center justify-center gap-2 mb-1">
              <div className="w-7 h-7 bg-emerald-600 rounded-lg flex items-center justify-center">
                <Scissors size={14} className="text-white" />
              </div>
              <span className="text-lg font-bold text-slate-900">
                {shopName || tailorName || 'DarziBook'}
              </span>
            </div>
            {shopName && tailorName && (
              <p className="text-xs text-slate-500">{tailorName}</p>
            )}
          </div>

          {/* Bill info */}
          <div className="flex justify-between text-xs text-slate-500 mb-3">
            <span>{t.order.billNo}: {orderLabel}</span>
            <span>{t.order.orderDate}: {formatDate(order.createdAt)}</span>
          </div>

          {/* Customer info */}
          <div className="bg-slate-50 rounded-xl p-3 mb-3">
            <div className="text-sm font-semibold text-slate-800">
              {customer.name}
              {familyMember && (
                <span className="text-xs font-normal text-slate-500 ml-1">
                  ({t.common.forLabel} {familyMember.name})
                </span>
              )}
            </div>
            <div className="text-xs text-slate-400 mt-0.5">{customer.phone}</div>
          </div>

          {/* Order details */}
          <div className="mb-3">
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span className="text-sm text-slate-600">{order.garmentName}</span>
              <span dir="ltr" className="text-sm font-semibold text-slate-800">₹{order.totalAmount.toLocaleString('en-IN')}</span>
            </div>
          </div>

          {/* Payment summary */}
          <div className="space-y-1.5 mb-3">
            <div className="flex justify-between text-sm">
              <span className="text-slate-500">{t.payment.total}</span>
              <span dir="ltr" className="font-semibold text-slate-800">₹{order.totalAmount.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-slate-500">{t.payment.paid}</span>
              <span dir="ltr" className="font-semibold text-emerald-600">₹{order.paidAmount.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between text-sm pt-1.5 border-t border-slate-200">
              <span className="font-semibold text-slate-700">{t.order.balance}</span>
              <span dir="ltr" className={`font-bold ${balance > 0 ? 'text-rose-500' : 'text-emerald-600'}`}>
                ₹{balance.toLocaleString('en-IN')}
              </span>
            </div>
          </div>

          {/* Due date & status */}
          <div className="flex justify-between text-xs text-slate-500 mb-4">
            <span>{t.order.expectedReady}: {formatDate(order.dueDate)}</span>
            <span className="capitalize">{t.status[order.status as keyof typeof t.status]}</span>
          </div>

          {/* UPI QR Code — only when balance due and UPI configured */}
          {upiId && balance > 0 && (() => {
            const payeeName = shopName || tailorName || 'DarziBook';
            const upiUri = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(payeeName)}&am=${balance.toFixed(2)}&cu=INR`;
            return (
              <div className="text-center mb-3 pt-3 border-t border-slate-100">
                <p className="text-xs font-semibold text-slate-700 mb-2">{t.upi.scanToPay}</p>
                <div className="inline-block bg-white p-2 rounded-xl border border-slate-200 relative">
                  <QRCodeSVG
                    value={upiUri}
                    size={140}
                    level="H"
                    imageSettings={{ src: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg"/>', width: 56, height: 18, excavate: true }}
                  />
                  <span className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <span className="text-[9px] font-extrabold text-emerald-700 leading-none text-center max-w-[54px] truncate tracking-tight">{payeeName}</span>
                  </span>
                </div>
                <p className="text-[10px] text-slate-400 mt-1.5 font-mono">{upiId}</p>
                <p dir="ltr" className="text-xs font-semibold text-slate-600 mt-0.5">₹{balance.toLocaleString('en-IN')}</p>
              </div>
            );
          })()}

          {/* Footer */}
          <div className="text-center pt-3 border-t-2 border-dashed border-slate-200">
            <p className="text-[10px] text-slate-400">{t.order.generatedBy}</p>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex gap-3 px-4 pb-4 mb-[env(safe-area-inset-bottom)]">
          <button
            onClick={handleDownload}
            disabled={downloading || sharing}
            className="flex-1 flex items-center justify-center gap-2 py-3 bg-slate-100 text-slate-700 rounded-xl font-semibold text-sm active:bg-slate-200 transition-colors disabled:opacity-50"
          >
            {downloading ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
            {t.order.download}
          </button>
          {canShare && (
            <button
              onClick={handleShare}
              disabled={downloading || sharing}
              className="flex-1 flex items-center justify-center gap-2 py-3 bg-primary-600 text-white rounded-xl font-semibold text-sm active:bg-primary-700 transition-colors disabled:opacity-50"
            >
              {sharing ? <Loader2 size={16} className="animate-spin" /> : <Share2 size={16} />}
              {t.order.share}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
