import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Download, Printer, QrCode, Share2, X } from 'lucide-react';
import { StoreConfig } from '../types';
import { getBrandTokens } from '../utils/color';
import { formatScheduleSummary } from '../utils/schedule';

interface QrPosterModalProps {
  isOpen: boolean;
  store: StoreConfig;
  onClose: () => void;
  onNotify: (message: string) => void;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export function QrPosterModal({
  isOpen,
  store,
  onClose,
  onNotify,
}: QrPosterModalProps) {
  const [headline, setHeadline] = useState('¿Cerrado?');
  const [subline, setSubline] = useState(
    'Escaneá y mirá precios, talles y stock ahora'
  );
  const [posterUrl, setPosterUrl] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const catalogUrl = `${window.location.origin}/?store=${encodeURIComponent(
    store.id
  )}`;

  useEffect(() => {
    if (!isOpen) return;
    setCopiedLink(false);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;

    const renderQrPoster = async () => {
      const qrDataUrl = await QRCode.toDataURL(catalogUrl, {
        width: 640,
        margin: 2,
        color: {
          dark: '#111827',
          light: '#FFFFFF',
        },
        errorCorrectionLevel: 'H',
      });

      const canvas = canvasRef.current ?? document.createElement('canvas');
      canvasRef.current = canvas;
      const W = 1240;
      const H = 1754; // Print-ready A4 proportion
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const brand = getBrandTokens(store.primaryColor);

      // Clean Printable White Canvas
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, W, H);

      // Outer Frame Hairline
      drawRoundedRect(ctx, 48, 48, W - 96, H - 96, 40);
      ctx.strokeStyle = '#E5E7EB';
      ctx.lineWidth = 4;
      ctx.stroke();

      // Top Brand Accent Strip inside Frame
      ctx.save();
      drawRoundedRect(ctx, 48, 48, W - 96, H - 96, 40);
      ctx.clip();
      ctx.fillStyle = brand.primary;
      ctx.fillRect(48, 48, W - 96, 28);
      ctx.restore();

      // Store Logo + Name Centered
      const logoSize = 112;
      const logoY = 128;
      const logoX = (W - logoSize) / 2;
      const logoImg = store.logoUrl ? await loadImage(store.logoUrl) : null;

      if (logoImg) {
        drawRoundedRect(ctx, logoX, logoY, logoSize, logoSize, 26);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.strokeStyle = '#E5E7EB';
        ctx.lineWidth = 3;
        ctx.stroke();

        const pad = 10;
        const scale = Math.min(
          (logoSize - pad * 2) / logoImg.width,
          (logoSize - pad * 2) / logoImg.height
        );
        const dw = logoImg.width * scale;
        const dh = logoImg.height * scale;
        ctx.drawImage(
          logoImg,
          logoX + (logoSize - dw) / 2,
          logoY + (logoSize - dh) / 2,
          dw,
          dh
        );
      } else {
        drawRoundedRect(ctx, logoX, logoY, logoSize, logoSize, 26);
        ctx.fillStyle = brand.primary;
        ctx.fill();
        ctx.fillStyle = brand.foreground;
        ctx.font = '800 52px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(store.monogram, W / 2, logoY + logoSize / 2 + 2);
      }

      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#111827';
      ctx.font = '800 46px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(store.name, W / 2, 298, W - 180);

      // Badge "VIDRIERA 24/7"
      const badgeLabel = 'VIDRIERA ONLINE 24/7';
      ctx.font = '700 24px "Plus Jakarta Sans", sans-serif';
      const badgeW = ctx.measureText(badgeLabel).width + 52;
      drawRoundedRect(ctx, (W - badgeW) / 2, 324, badgeW, 50, 25);
      ctx.fillStyle = brand.soft;
      ctx.fill();
      ctx.fillStyle = brand.primary;
      ctx.textBaseline = 'middle';
      ctx.fillText(badgeLabel, W / 2, 349);

      // Headline & Subline
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#111827';
      ctx.font = '800 84px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(headline.trim() || '¿Cerrado?', W / 2, 480, W - 180);

      ctx.fillStyle = '#4B5563';
      ctx.font = '600 40px "Plus Jakarta Sans", sans-serif';
      const subText =
        subline.trim() || 'Escaneá y mirá precios, talles y stock ahora';
      const words = subText.split(/\s+/);
      const subLines: string[] = [];
      let line = '';
      for (const word of words) {
        const test = line ? `${line} ${word}` : word;
        if (ctx.measureText(test).width <= W - 220) {
          line = test;
        } else {
          if (line) subLines.push(line);
          line = word;
        }
      }
      if (line) subLines.push(line);
      subLines.slice(0, 2).forEach((l, i) => {
        ctx.fillText(l, W / 2, 550 + i * 54);
      });

      // QR Code Card
      const qrBoxSize = 680;
      const qrBoxX = (W - qrBoxSize) / 2;
      const qrBoxY = 668;
      drawRoundedRect(ctx, qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 44);
      ctx.fillStyle = '#F8F9FA';
      ctx.fill();
      ctx.strokeStyle = brand.primary;
      ctx.lineWidth = 6;
      ctx.stroke();

      const qrImg = await loadImage(qrDataUrl);
      if (qrImg) {
        const qrPad = 48;
        ctx.drawImage(
          qrImg,
          qrBoxX + qrPad,
          qrBoxY + qrPad,
          qrBoxSize - qrPad * 2,
          qrBoxSize - qrPad * 2
        );
      }

      // Promo / Transfer Discount Strip
      if (store.transferDiscountPercent > 0) {
        drawRoundedRect(ctx, 180, 1404, W - 360, 88, 24);
        ctx.fillStyle = brand.primary;
        ctx.fill();
        ctx.fillStyle = brand.foreground;
        ctx.font = '700 32px "Plus Jakarta Sans", sans-serif';
        ctx.textBaseline = 'middle';
        ctx.fillText(
          `${store.transferDiscountPercent}% OFF pagando por transferencia o efectivo`,
          W / 2,
          1448
        );
      }

      // Schedule + Address Footer
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#374151';
      ctx.font = '600 28px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(formatScheduleSummary(store.weeklySchedule), W / 2, 1560, W - 180);

      ctx.fillStyle = '#6B7280';
      ctx.font = '500 26px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(store.address, W / 2, 1606, W - 180);

      ctx.fillStyle = '#9CA3AF';
      ctx.font = '500 22px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('Catálogo interactivo con pedido a WhatsApp · DM2 Labs', W / 2, 1666);

      if (!cancelled) {
        setPosterUrl(canvas.toDataURL('image/png'));
      }
    };

    void renderQrPoster();
    return () => {
      cancelled = true;
    };
  }, [isOpen, store, catalogUrl, headline, subline]);

  if (!isOpen) return null;

  const handleDownload = () => {
    if (!posterUrl) return;
    const link = document.createElement('a');
    link.href = posterUrl;
    link.download = `cartel-qr-vidriera-${store.id}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    onNotify('Cartel QR descargado listo para imprimir');
  };

  const handlePrint = () => {
    if (!posterUrl) return;
    // Create an offscreen print iframe so we never use window.open
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc) {
      handleDownload();
      return;
    }

    doc.open();
    doc.write(`<!doctype html><html><head><title>Cartel QR - ${store.name}</title><style>@page{margin:0;}body{margin:0;display:flex;align-items:center;justify-content:center;min-height:100vh;}img{max-width:100%;max-height:100vh;object-fit:contain;}</style></head><body><img src="${posterUrl}" /></body></html>`);
    doc.close();

    window.setTimeout(() => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
      window.setTimeout(() => {
        document.body.removeChild(iframe);
      }, 1000);
    }, 250);
  };

  const handleShare = async () => {
    if (!canvasRef.current) return;
    try {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvasRef.current?.toBlob((b) => resolve(b), 'image/png')
      );
      if (blob && navigator.share && navigator.canShare) {
        const file = new File([blob], `vidriera-qr-${store.id}.png`, {
          type: 'image/png',
        });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: `Catálogo ${store.name}`,
            text: `Escaneá el QR o entrá acá: ${catalogUrl}`,
          });
          return;
        }
      }
      handleDownload();
    } catch {
      handleDownload();
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(catalogUrl);
      setCopiedLink(true);
      onNotify('Enlace del catálogo copiado');
      window.setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      onNotify('No se pudo copiar automáticamente');
    }
  };

  return (
    <div
      className="fixed inset-0 z-[65] flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-[2px] animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Kit Vidriera 24/7 con código QR"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white text-[#111827] rounded-t-3xl sm:rounded-3xl max-h-[93vh] flex flex-col overflow-hidden shadow-2xl animate-sheet-up"
      >
        <div className="pt-2.5 pb-1 flex justify-center shrink-0 sm:hidden">
          <div className="w-10 h-1 rounded-full bg-[#D1D5DB]" />
        </div>

        <div className="px-4 py-3 border-b border-[#E5E7EB] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div
              className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
              style={{
                backgroundColor: 'var(--brand-primary-soft)',
                color: 'var(--brand-primary)',
              }}
            >
              <QrCode className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-[#111827] truncate">
                Kit Vidriera 24/7 (QR)
              </h3>
              <p className="text-[11px] text-[#6B7280]">
                Imprimilo y pegalo en la vidriera o mostrador · Plan Pro
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar kit QR"
            className="w-9 h-9 rounded-xl border border-[#E5E7EB] flex items-center justify-center text-[#4B5563] hover:text-[#111827] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
          {/* Quick Text Customizer */}
          <div className="grid grid-cols-1 gap-2.5">
            <div>
              <label className="block text-[11px] font-semibold text-[#374151] mb-1">
                Título del cartel
              </label>
              <input
                type="text"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                className="w-full h-9 px-3 rounded-xl bg-white border border-[#D1D5DB] text-xs font-medium text-[#111827] focus:outline-none focus:border-[#111827]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#374151] mb-1">
                Bajada
              </label>
              <input
                type="text"
                value={subline}
                onChange={(e) => setSubline(e.target.value)}
                className="w-full h-9 px-3 rounded-xl bg-white border border-[#D1D5DB] text-xs text-[#111827] focus:outline-none focus:border-[#111827]"
              />
            </div>
          </div>

          {/* Printable A4 Poster Preview */}
          <div className="flex justify-center">
            <div className="w-[240px] aspect-[1240/1754] rounded-2xl overflow-hidden border border-[#E5E7EB] bg-white shadow-md">
              {posterUrl ? (
                <img
                  src={posterUrl}
                  alt={`Cartel QR Vidriera 24/7 de ${store.name}`}
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-xs text-[#6B7280]">
                  Generando código QR...
                </div>
              )}
            </div>
          </div>

          {/* Copy Direct Link */}
          <button
            type="button"
            onClick={handleCopyLink}
            className="w-full h-10 px-3 rounded-xl bg-[#F8F9FA] hover:bg-[#F3F4F6] border border-[#E5E7EB] text-xs font-semibold text-[#374151] flex items-center justify-center gap-1.5 cursor-pointer"
          >
            {copiedLink ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                Link del catálogo copiado
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-[#6B7280]" />
                Copiar link directo del catálogo
              </>
            )}
          </button>
        </div>

        {/* Footer Actions */}
        <div className="shrink-0 border-t border-[#E5E7EB] bg-white px-4 py-3.5 flex items-center gap-2">
          <button
            type="button"
            onClick={handlePrint}
            disabled={!posterUrl}
            className="h-12 px-3.5 rounded-xl border border-[#D1D5DB] bg-white hover:bg-[#F8F9FA] text-xs font-semibold text-[#111827] inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Printer className="w-4 h-4" />
            Imprimir
          </button>

          <button
            type="button"
            onClick={handleShare}
            disabled={!posterUrl}
            aria-label="Compartir cartel QR"
            className="h-12 w-12 rounded-xl border border-[#D1D5DB] bg-white hover:bg-[#F8F9FA] text-[#111827] inline-flex items-center justify-center cursor-pointer shrink-0 disabled:opacity-50"
          >
            <Share2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={handleDownload}
            disabled={!posterUrl}
            className="flex-1 h-12 px-4 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            style={{
              backgroundColor: 'var(--brand-primary)',
              color: 'var(--brand-primary-fg)',
            }}
          >
            <Download className="w-4 h-4" />
            Descargar QR
          </button>
        </div>
      </div>
    </div>
  );
}
