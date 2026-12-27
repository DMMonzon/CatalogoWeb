import { useEffect, useRef, useState } from 'react';
import { Download, Share2, Sparkles, X } from 'lucide-react';
import { Product, StoreConfig } from '../types';
import { getBrandTokens } from '../utils/color';
import {
  formatARS,
  getCardDisplayPrice,
  getDiscountedPrice,
} from '../utils/format';

interface StoryPosterModalProps {
  isOpen: boolean;
  store: StoreConfig;
  initialProductId?: string | null;
  onClose: () => void;
  onNotify: (message: string) => void;
}

const STORY_TAGS = ['', 'NUEVO INGRESO', 'OFERTA', 'ÚLTIMOS'];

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

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  if (lines.length === maxLines && words.length > 0) {
    const last = lines[maxLines - 1];
    if (ctx.measureText(last).width > maxWidth) {
      lines[maxLines - 1] = `${last.slice(0, Math.max(4, last.length - 3))}...`;
    }
  }
  return lines;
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

export function StoryPosterModal({
  isOpen,
  store,
  initialProductId,
  onClose,
  onNotify,
}: StoryPosterModalProps) {
  const [selectedProductId, setSelectedProductId] = useState<string>(
    initialProductId ?? store.products[0]?.id ?? ''
  );
  const [tag, setTag] = useState<string>('NUEVO INGRESO');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [rendering, setRendering] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setSelectedProductId(initialProductId ?? store.products[0]?.id ?? '');
  }, [isOpen, initialProductId, store.products]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const product: Product | undefined =
    store.products.find((p) => p.id === selectedProductId) ?? store.products[0];

  useEffect(() => {
    if (!isOpen || !product) return;
    let cancelled = false;

    const renderPoster = async () => {
      setRendering(true);
      const canvas = canvasRef.current ?? document.createElement('canvas');
      canvasRef.current = canvas;
      const W = 1080;
      const H = 1920;
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const brand = getBrandTokens(store.primaryColor);
      const isDark = theme === 'dark';

      // Canvas Background (90/10 neutral discipline)
      ctx.fillStyle = isDark ? '#111827' : '#F8F9FA';
      ctx.fillRect(0, 0, W, H);

      // Top Subtle Brand Accent Bar
      ctx.fillStyle = brand.primary;
      ctx.fillRect(0, 0, W, 22);

      // Store Header (Logo + Name)
      const headerY = 108;
      const logoSize = 96;
      const logoX = 88;
      const logoImg = store.logoUrl ? await loadImage(store.logoUrl) : null;

      if (logoImg) {
        drawRoundedRect(ctx, logoX, headerY, logoSize, logoSize, 24);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.strokeStyle = isDark ? '#374151' : '#E5E7EB';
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
          headerY + (logoSize - dh) / 2,
          dw,
          dh
        );
      } else {
        drawRoundedRect(ctx, logoX, headerY, logoSize, logoSize, 24);
        ctx.fillStyle = brand.primary;
        ctx.fill();
        ctx.fillStyle = brand.foreground;
        ctx.font = '800 44px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(
          store.monogram,
          logoX + logoSize / 2,
          headerY + logoSize / 2 + 2
        );
      }

      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = isDark ? '#FFFFFF' : '#111827';
      ctx.font = '800 42px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(store.name, logoX + logoSize + 28, headerY + 46, W - 260);

      ctx.fillStyle = isDark ? '#9CA3AF' : '#6B7280';
      ctx.font = '500 28px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(
        product.category.toUpperCase(),
        logoX + logoSize + 28,
        headerY + 86,
        W - 260
      );

      // Main Card Surface
      const cardX = 76;
      const cardY = 256;
      const cardW = W - 152;
      const cardH = 1360;
      drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 48);
      ctx.fillStyle = isDark ? '#1F2937' : '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = isDark ? '#374151' : '#E5E7EB';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Square Product Image Area inside Card
      const imgPad = 44;
      const imgSize = cardW - imgPad * 2;
      const imgX = cardX + imgPad;
      const imgY = cardY + imgPad;

      ctx.save();
      drawRoundedRect(ctx, imgX, imgY, imgSize, imgSize, 36);
      ctx.clip();

      ctx.fillStyle = isDark ? '#111827' : '#F3F4F6';
      ctx.fillRect(imgX, imgY, imgSize, imgSize);

      const prodImg = product.imageUrl ? await loadImage(product.imageUrl) : null;
      if (prodImg) {
        const coverScale = Math.max(
          imgSize / prodImg.width,
          imgSize / prodImg.height
        );
        const sw = prodImg.width * coverScale;
        const sh = prodImg.height * coverScale;
        ctx.drawImage(
          prodImg,
          imgX + (imgSize - sw) / 2,
          imgY + (imgSize - sh) / 2,
          sw,
          sh
        );
      } else {
        // Minimal editorial fallback inside poster
        ctx.fillStyle = brand.soft;
        ctx.beginPath();
        ctx.arc(imgX + imgSize / 2, imgY + imgSize / 2, 180, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = brand.primary;
        ctx.font = '800 120px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(
          store.monogram,
          imgX + imgSize / 2,
          imgY + imgSize / 2
        );
      }
      ctx.restore();

      // Optional Promo Tag Badge on Top-Left of Product Image
      if (tag.trim()) {
        ctx.font = '800 30px "Plus Jakarta Sans", sans-serif';
        const tagLabel = tag.trim().toUpperCase();
        const textWidth = ctx.measureText(tagLabel).width;
        const badgeW = textWidth + 56;
        const badgeH = 66;
        const badgeX = imgX + 28;
        const badgeY = imgY + 28;

        drawRoundedRect(ctx, badgeX, badgeY, badgeW, badgeH, 18);
        ctx.fillStyle = brand.primary;
        ctx.fill();

        ctx.fillStyle = brand.foreground;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(tagLabel, badgeX + 28, badgeY + badgeH / 2 + 1);
      }

      // Product Title
      const textStartX = imgX;
      let cursorY = imgY + imgSize + 72;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = isDark ? '#F9FAFB' : '#111827';
      ctx.font = '700 48px "Plus Jakarta Sans", sans-serif';

      const titleLines = wrapText(ctx, product.title, imgSize, 2);
      titleLines.forEach((line) => {
        ctx.fillText(line, textStartX, cursorY);
        cursorY += 62;
      });

      // Divider
      cursorY += 16;
      ctx.fillStyle = isDark ? '#374151' : '#E5E7EB';
      ctx.fillRect(textStartX, cursorY, imgSize, 2);
      cursorY += 68;

      // Pricing Block
      const { listPrice, hasPriceRange } = getCardDisplayPrice(product);
      const cashPrice = getDiscountedPrice(
        listPrice,
        store.transferDiscountPercent
      );
      const showFrom = product.priceMode === 'from' || hasPriceRange;

      if (product.priceMode === 'consult') {
        ctx.fillStyle = isDark ? '#FFFFFF' : '#111827';
        ctx.font = '800 68px "Plus Jakarta Sans", sans-serif';
        ctx.fillText('A consultar', textStartX, cursorY);
        cursorY += 54;
        ctx.fillStyle = isDark ? '#9CA3AF' : '#6B7280';
        ctx.font = '500 30px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(
          'Escribinos por WhatsApp y te cotizamos en minutos',
          textStartX,
          cursorY
        );
      } else {
        const primaryAmount =
          store.transferDiscountPercent > 0 ? cashPrice : listPrice;
        const priceText = `${showFrom ? 'Desde ' : ''}${formatARS(primaryAmount)}`;

        ctx.fillStyle = isDark ? '#FFFFFF' : '#111827';
        ctx.font = '800 84px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(priceText, textStartX, cursorY);

        cursorY += 54;
        if (store.transferDiscountPercent > 0) {
          ctx.fillStyle = isDark ? '#4ADE80' : '#15803D';
          ctx.font = '700 30px "Plus Jakarta Sans", sans-serif';
          ctx.fillText(
            `${store.transferDiscountPercent}% OFF en Efectivo / Transferencia`,
            textStartX,
            cursorY
          );

          cursorY += 44;
          ctx.fillStyle = isDark ? '#9CA3AF' : '#6B7280';
          ctx.font = '500 28px "Plus Jakarta Sans", sans-serif';
          const listStr = `Precio de lista: ${formatARS(listPrice)}${
            product.unit ? ` (${product.unit})` : ''
          }`;
          ctx.fillText(listStr, textStartX, cursorY);
        } else if (product.unit) {
          ctx.fillStyle = isDark ? '#9CA3AF' : '#6B7280';
          ctx.font = '500 30px "Plus Jakarta Sans", sans-serif';
          ctx.fillText(`Precio final ${product.unit}`, textStartX, cursorY);
        }
      }

      // Bottom CTA Banner
      const ctaY = 1668;
      const ctaH = 128;
      drawRoundedRect(ctx, cardX, ctaY, cardW, ctaH, 32);
      ctx.fillStyle = brand.primary;
      ctx.fill();

      ctx.fillStyle = brand.foreground;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '700 36px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(
        'Pedilo directo por WhatsApp desde nuestro catálogo',
        W / 2,
        ctaY + ctaH / 2
      );

      // Subtle Footer
      ctx.fillStyle = isDark ? '#9CA3AF' : '#6B7280';
      ctx.font = '500 26px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(store.address, W / 2, 1852);

      if (!cancelled) {
        setPreviewUrl(canvas.toDataURL('image/png'));
        setRendering(false);
      }
    };

    void renderPoster();
    return () => {
      cancelled = true;
    };
  }, [isOpen, product, store, tag, theme]);

  if (!isOpen || !product) return null;

  const triggerDownload = () => {
    if (!previewUrl) return;
    const slug = product.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const link = document.createElement('a');
    link.href = previewUrl;
    link.download = `placa-9x16-${slug || 'producto'}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    onNotify('Placa 9:16 descargada (1080×1920 px)');
  };

  const handleShare = async () => {
    if (!canvasRef.current) return;
    try {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvasRef.current?.toBlob((b) => resolve(b), 'image/png')
      );
      if (blob && navigator.share && navigator.canShare) {
        const file = new File([blob], 'placa-historia.png', {
          type: 'image/png',
        });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({
            files: [file],
            title: product.title,
            text: `${product.title} en ${store.name}`,
          });
          onNotify('Placa lista para compartir');
          return;
        }
      }
      triggerDownload();
    } catch {
      triggerDownload();
    }
  };

  return (
    <div
      className="fixed inset-0 z-[65] flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-[2px] animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Crear placa para Estado o Historia"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-3xl max-h-[93vh] flex flex-col overflow-hidden shadow-2xl animate-sheet-up"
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
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-[#111827] truncate">
                Placa para Estado / Historia
              </h3>
              <p className="text-[11px] text-[#6B7280]">
                Formato vertical 9:16 (1080×1920) · Plan Pro
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar generador de placas"
            className="w-9 h-9 rounded-xl border border-[#E5E7EB] flex items-center justify-center text-[#4B5563] hover:text-[#111827] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
          {/* Product Picker */}
          <div>
            <label className="block text-xs font-semibold text-[#374151] mb-1">
              Producto
            </label>
            <select
              value={product.id}
              onChange={(e) => setSelectedProductId(e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-white border border-[#D1D5DB] text-xs font-medium text-[#111827] focus:outline-none focus:border-[#111827]"
            >
              {store.products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </div>

          {/* Tag + Theme Controls */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#374151]">
                Etiqueta destacada
              </span>
              <div className="inline-flex p-0.5 rounded-lg bg-[#F3F4F6] text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => setTheme('light')}
                  className={`px-2.5 py-1 rounded-md cursor-pointer ${
                    theme === 'light'
                      ? 'bg-white text-[#111827] shadow-xs'
                      : 'text-[#6B7280]'
                  }`}
                >
                  Claro
                </button>
                <button
                  type="button"
                  onClick={() => setTheme('dark')}
                  className={`px-2.5 py-1 rounded-md cursor-pointer ${
                    theme === 'dark'
                      ? 'bg-white text-[#111827] shadow-xs'
                      : 'text-[#6B7280]'
                  }`}
                >
                  Oscuro
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {STORY_TAGS.map((option) => {
                const active = tag === option;
                return (
                  <button
                    key={option || 'none'}
                    type="button"
                    onClick={() => setTag(option)}
                    className={`h-8 px-3 rounded-lg border text-[11px] font-semibold cursor-pointer transition-colors ${
                      active
                        ? 'border-transparent'
                        : 'bg-white border-[#E5E7EB] text-[#4B5563] hover:border-[#D1D5DB]'
                    }`}
                    style={
                      active
                        ? {
                            backgroundColor: 'var(--brand-primary)',
                            color: 'var(--brand-primary-fg)',
                          }
                        : undefined
                    }
                  >
                    {option || 'Sin etiqueta'}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live 9:16 Preview */}
          <div className="flex justify-center">
            <div className="w-[220px] aspect-[9/16] rounded-2xl overflow-hidden border border-[#E5E7EB] bg-[#F3F4F6] shadow-md relative">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt={`Vista previa placa 9:16 de ${product.title}`}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-xs text-[#6B7280]">
                  Generando placa...
                </div>
              )}
              {rendering && (
                <div className="absolute inset-0 bg-white/50 flex items-center justify-center text-[11px] font-semibold text-[#111827]">
                  Actualizando...
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="shrink-0 border-t border-[#E5E7EB] bg-white px-4 py-3.5 flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleShare}
            className="h-12 px-4 rounded-xl border border-[#D1D5DB] bg-white hover:bg-[#F8F9FA] text-xs font-semibold text-[#111827] inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Share2 className="w-4 h-4" />
            Compartir
          </button>

          <button
            type="button"
            onClick={triggerDownload}
            disabled={!previewUrl}
            className="flex-1 h-12 px-4 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            style={{
              backgroundColor: 'var(--brand-primary)',
              color: 'var(--brand-primary-fg)',
            }}
          >
            <Download className="w-4 h-4" />
            Descargar 9:16
          </button>
        </div>
      </div>
    </div>
  );
}
