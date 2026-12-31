import { useEffect, useMemo, useRef, useState } from 'react';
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

function drawTrackedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  tracking: number,
  maxWidth?: number
) {
  const chars = Array.from(text);
  let cursorX = x;
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const w = ctx.measureText(ch).width;
    if (maxWidth !== undefined && cursorX - x + w > maxWidth) {
      break;
    }
    ctx.fillText(ch, cursorX, y);
    cursorX += w + tracking;
  }
}

function measureTrackedWidth(
  ctx: CanvasRenderingContext2D,
  text: string,
  tracking: number
): number {
  const chars = Array.from(text);
  if (chars.length === 0) return 0;
  let total = 0;
  for (let i = 0; i < chars.length; i++) {
    total += ctx.measureText(chars[i]).width;
    if (i < chars.length - 1) total += tracking;
  }
  return total;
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

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      if (lines.length === maxLines - 1) {
        // Fill remaining words into the final line and ellipsize cleanly if needed
        let remaining = words.slice(i).join(' ');
        while (
          remaining.length > 3 &&
          ctx.measureText(`${remaining}…`).width > maxWidth
        ) {
          remaining = remaining.slice(0, -1).trimEnd();
        }
        lines.push(
          ctx.measureText(words.slice(i).join(' ')).width <= maxWidth
            ? words.slice(i).join(' ')
            : `${remaining}…`
        );
        return lines;
      }
      current = word;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

function drawWhatsAppIcon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  color: string
) {
  const r = size / 2;
  ctx.save();
  ctx.translate(cx, cy);

  // Outer WhatsApp bubble outline with bottom-left tail
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = size * 0.1;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  ctx.beginPath();
  // Arc from bottom-left tail (~140deg) around clockwise to ~115deg
  ctx.arc(0, 0, r * 0.88, 0.72 * Math.PI, 0.56 * Math.PI, false);
  ctx.lineTo(-r * 0.92, r * 0.9);
  ctx.closePath();
  ctx.stroke();

  // Simplified crisp handset inside bubble
  ctx.beginPath();
  ctx.lineWidth = size * 0.11;
  ctx.arc(r * 0.08, -r * 0.06, r * 0.42, 0.58 * Math.PI, 1.18 * Math.PI, false);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(-r * 0.25, -r * 0.24, r * 0.1, 0, Math.PI * 2);
  ctx.arc(r * 0.22, r * 0.24, r * 0.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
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

/**
 * Draws a true Canvas 2D Glassmorphism panel by clipping the rounded region,
 * drawing the full-bleed background canvas with a 24px Gaussian blur filter,
 * overlaying a frosted translucent tint + specular sheen, and stroking a crisp glass edge.
 */
function drawGlassPanel(
  ctx: CanvasRenderingContext2D,
  bgCanvas: HTMLCanvasElement,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  isDarkGlass: boolean
) {
  const W = bgCanvas.width;
  const H = bgCanvas.height;

  // 1. Soft elevation drop shadow behind the glass card
  ctx.save();
  ctx.shadowColor = isDarkGlass
    ? 'rgba(0, 0, 0, 0.42)'
    : 'rgba(15, 23, 42, 0.22)';
  ctx.shadowBlur = 44;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 18;
  drawRoundedRect(ctx, x, y, w, h, radius);
  ctx.fillStyle = isDarkGlass
    ? 'rgba(15, 23, 42, 0.25)'
    : 'rgba(255, 255, 255, 0.25)';
  ctx.fill();
  ctx.restore();

  // 2. Clipped frosted blur of the exact underlying full-bleed image
  ctx.save();
  drawRoundedRect(ctx, x, y, w, h, radius);
  ctx.clip();

  // Overscan by 36px so Gaussian blur edges never darken or turn transparent
  const overscan = 36;
  ctx.filter = 'blur(24px)';
  ctx.drawImage(
    bgCanvas,
    -overscan,
    -overscan,
    W + overscan * 2,
    H + overscan * 2
  );
  ctx.filter = 'none';

  // 3. Translucent frosted glass tint
  ctx.fillStyle = isDarkGlass
    ? 'rgba(15, 23, 42, 0.56)'
    : 'rgba(255, 255, 255, 0.78)';
  ctx.fillRect(x, y, w, h);

  // 4. Subtle glass top-light specular gradient
  const sheen = ctx.createLinearGradient(x, y, x, y + h);
  if (isDarkGlass) {
    sheen.addColorStop(0, 'rgba(255, 255, 255, 0.14)');
    sheen.addColorStop(0.28, 'rgba(255, 255, 255, 0.03)');
    sheen.addColorStop(1, 'rgba(0, 0, 0, 0.10)');
  } else {
    sheen.addColorStop(0, 'rgba(255, 255, 255, 0.42)');
    sheen.addColorStop(0.35, 'rgba(255, 255, 255, 0.08)');
    sheen.addColorStop(1, 'rgba(255, 255, 255, 0.0)');
  }
  ctx.fillStyle = sheen;
  ctx.fillRect(x, y, w, h);

  ctx.restore();

  // 5. Crisp 1.5px frosted border
  ctx.save();
  drawRoundedRect(ctx, x, y, w, h, radius);
  ctx.strokeStyle = isDarkGlass
    ? 'rgba(255, 255, 255, 0.35)'
    : 'rgba(255, 255, 255, 0.72)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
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
  const [selectedImageIndex, setSelectedImageIndex] = useState<number>(0);
  const [tag, setTag] = useState<string>('NUEVO INGRESO');
  const [glassStyle, setGlassStyle] = useState<'dark' | 'light'>('dark');
  const [rendering, setRendering] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setSelectedProductId(initialProductId ?? store.products[0]?.id ?? '');
    setSelectedImageIndex(0);
  }, [isOpen, initialProductId, store.products]);

  useEffect(() => {
    setSelectedImageIndex(0);
  }, [selectedProductId]);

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

  const productPhotos = useMemo(() => {
    if (!product) return [];
    const list = [
      ...(product.images ?? []),
      ...(product.imageUrl ? [product.imageUrl] : []),
    ].filter((u) => Boolean(u && u.trim().length > 0));
    return Array.from(new Set(list));
  }, [product]);

  const activePhotoSrc =
    productPhotos[selectedImageIndex] ?? productPhotos[0] ?? store.heroCoverUrl;

  useEffect(() => {
    if (!isOpen || !product) return;
    let cancelled = false;

    const renderPoster = async () => {
      setRendering(true);
      if (document.fonts && document.fonts.ready) {
        try {
          await document.fonts.ready;
        } catch {
          // continue even if fonts API rejects
        }
      }

      const canvas = canvasRef.current ?? document.createElement('canvas');
      canvasRef.current = canvas;
      const W = 1080;
      const H = 1920;
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const isDarkGlass = glassStyle === 'dark';
      // Ensure CTA button & tag always have WCAG AA contrast against the selected glass surface
      const brandForSurface = getBrandTokens(
        store.primaryColor,
        isDarkGlass ? 'dark' : 'minimal'
      );
      const brandRaw = getBrandTokens(store.primaryColor, 'minimal');

      // -----------------------------------------------------------------------
      // 1. FULL-BLEED BACKGROUND BUFFER (1080x1920 object-fit: cover + scrims)
      // -----------------------------------------------------------------------
      const bgCanvas = document.createElement('canvas');
      bgCanvas.width = W;
      bgCanvas.height = H;
      const bgCtx = bgCanvas.getContext('2d');
      if (!bgCtx) return;

      const heroImg = activePhotoSrc ? await loadImage(activePhotoSrc) : null;

      if (heroImg) {
        const coverScale = Math.max(W / heroImg.width, H / heroImg.height);
        const drawW = heroImg.width * coverScale;
        const drawH = heroImg.height * coverScale;
        const drawX = (W - drawW) / 2;
        const drawY = (H - drawH) / 2;
        bgCtx.drawImage(heroImg, drawX, drawY, drawW, drawH);
      } else {
        // Rich full-bleed studio backdrop fallback when product has no photo
        const fallbackGrad = bgCtx.createLinearGradient(0, 0, W, H);
        fallbackGrad.addColorStop(0, '#0F172A');
        fallbackGrad.addColorStop(0.5, brandRaw.rawPrimary);
        fallbackGrad.addColorStop(1, '#090D16');
        bgCtx.fillStyle = fallbackGrad;
        bgCtx.fillRect(0, 0, W, H);

        // Subtle architectural studio halo
        const radial = bgCtx.createRadialGradient(
          W * 0.5,
          H * 0.42,
          40,
          W * 0.5,
          H * 0.42,
          620
        );
        radial.addColorStop(0, 'rgba(255, 255, 255, 0.22)');
        radial.addColorStop(1, 'rgba(255, 255, 255, 0)');
        bgCtx.fillStyle = radial;
        bgCtx.fillRect(0, 0, W, H);

        bgCtx.fillStyle = 'rgba(255, 255, 255, 0.14)';
        bgCtx.font = '800 320px "Plus Jakarta Sans", sans-serif';
        bgCtx.textAlign = 'center';
        bgCtx.textBaseline = 'middle';
        bgCtx.fillText(store.monogram, W / 2, H * 0.43);
      }

      // Protective Top Scrim (top 25%: rgba(0,0,0,0.35) -> transparent)
      const topScrim = bgCtx.createLinearGradient(0, 0, 0, H * 0.26);
      topScrim.addColorStop(0, 'rgba(0, 0, 0, 0.38)');
      topScrim.addColorStop(0.65, 'rgba(0, 0, 0, 0.14)');
      topScrim.addColorStop(1, 'rgba(0, 0, 0, 0)');
      bgCtx.fillStyle = topScrim;
      bgCtx.fillRect(0, 0, W, H * 0.26);

      // Protective Bottom Scrim (bottom 45%: transparent -> rgba(0,0,0,0.65))
      const bottomScrimStart = H * 0.55;
      const bottomScrim = bgCtx.createLinearGradient(0, bottomScrimStart, 0, H);
      bottomScrim.addColorStop(0, 'rgba(0, 0, 0, 0)');
      bottomScrim.addColorStop(0.45, 'rgba(0, 0, 0, 0.28)');
      bottomScrim.addColorStop(1, 'rgba(0, 0, 0, 0.68)');
      bgCtx.fillStyle = bottomScrim;
      bgCtx.fillRect(0, bottomScrimStart, W, H - bottomScrimStart);

      // Paint full-bleed background onto main canvas
      ctx.drawImage(bgCanvas, 0, 0, W, H);

      // -----------------------------------------------------------------------
      // 2. FLOATING GLASS HEADER (Safe Zone: y >= 144px)
      // -----------------------------------------------------------------------
      const marginX = 64;
      const panelW = W - marginX * 2; // 952px
      const headerY = 148;
      const headerH = 144;
      const headerRadius = 36;

      drawGlassPanel(
        ctx,
        bgCanvas,
        marginX,
        headerY,
        panelW,
        headerH,
        headerRadius,
        isDarkGlass
      );

      // Logo inside crisp rounded container at left
      const logoSize = 96;
      const logoX = marginX + 26;
      const logoY = headerY + (headerH - logoSize) / 2;
      const logoImg = store.logoUrl ? await loadImage(store.logoUrl) : null;

      ctx.save();
      drawRoundedRect(ctx, logoX, logoY, logoSize, logoSize, 26);
      if (logoImg) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.strokeStyle = isDarkGlass
          ? 'rgba(255, 255, 255, 0.35)'
          : 'rgba(15, 23, 42, 0.12)';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.clip();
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
        ctx.fillStyle = brandRaw.rawPrimary;
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = brandRaw.foreground;
        ctx.font = '800 44px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(
          store.monogram,
          logoX + logoSize / 2,
          logoY + logoSize / 2 + 2
        );
      }
      ctx.restore();

      // Store Name (Protagonist, bold 800, large & high contrast)
      const textX = logoX + logoSize + 28;
      const headerTextMaxW = marginX + panelW - textX - 28;

      ctx.save();
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';

      // Auto-fit store name size between 46px and 38px for long names
      let storeFontSize = 46;
      ctx.font = `800 ${storeFontSize}px "Plus Jakarta Sans", sans-serif`;
      while (
        storeFontSize > 36 &&
        ctx.measureText(store.name).width > headerTextMaxW
      ) {
        storeFontSize -= 2;
        ctx.font = `800 ${storeFontSize}px "Plus Jakarta Sans", sans-serif`;
      }

      ctx.fillStyle = isDarkGlass ? '#FFFFFF' : '#0F172A';
      ctx.fillText(store.name, textX, headerY + 72, headerTextMaxW);

      // Category / Industry eyebrow below store name with wide letter-spacing
      const subHeaderLabel = (
        product.category ||
        store.industry ||
        'CATÁLOGO ONLINE'
      ).toUpperCase();
      ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = isDarkGlass
        ? 'rgba(255, 255, 255, 0.78)'
        : 'rgba(15, 23, 42, 0.68)';
      drawTrackedText(
        ctx,
        subHeaderLabel,
        textX,
        headerY + 108,
        3.6,
        headerTextMaxW
      );
      ctx.restore();

      // -----------------------------------------------------------------------
      // 3. FLOATING PROMO TAG BADGE (Top-right below header, brand primary)
      // -----------------------------------------------------------------------
      if (tag.trim()) {
        const tagLabel = tag.trim().toUpperCase();
        ctx.save();
        ctx.font = '800 27px "Plus Jakarta Sans", sans-serif';
        const tracking = 2.6;
        const trackedW = measureTrackedWidth(ctx, tagLabel, tracking);
        const badgeH = 66;
        const badgeW = trackedW + 64;
        const badgeX = marginX + panelW - badgeW;
        const badgeY = headerY + headerH + 28;

        ctx.shadowColor = 'rgba(0, 0, 0, 0.32)';
        ctx.shadowBlur = 24;
        ctx.shadowOffsetY = 10;

        drawRoundedRect(ctx, badgeX, badgeY, badgeW, badgeH, 33);
        ctx.fillStyle = brandRaw.rawPrimary;
        ctx.fill();

        ctx.shadowColor = 'transparent';
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = brandRaw.foreground;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        drawTrackedText(
          ctx,
          tagLabel,
          badgeX + 32,
          badgeY + badgeH / 2 + 1,
          tracking
        );
        ctx.restore();
      }

      // -----------------------------------------------------------------------
      // 4. FLOATING BOTTOM GLASSMORPHISM COMMERCIAL PANEL (Above 120px safe zone)
      // -----------------------------------------------------------------------
      const panelPadX = 52;
      const panelPadTop = 48;
      const panelPadBottom = 48;
      const innerW = panelW - panelPadX * 2; // 848px

      // Measure title lines first so the glass panel hugs content cleanly
      ctx.font = '700 46px "Plus Jakarta Sans", sans-serif';
      const titleLines = wrapText(ctx, product.title, innerW, 2);
      const titleLineHeight = 58;
      const titleBlockH = titleLines.length * titleLineHeight;

      const { listPrice, hasPriceRange } = getCardDisplayPrice(product);
      const cashPrice = getDiscountedPrice(
        listPrice,
        store.transferDiscountPercent
      );
      const showFrom = product.priceMode === 'from' || hasPriceRange;
      const hasDiscount =
        product.priceMode !== 'consult' && store.transferDiscountPercent > 0;

      const priceBlockH =
        product.priceMode === 'consult' ? 132 : hasDiscount ? 168 : 140;
      const ctaH = 114;

      const bottomPanelH =
        panelPadTop +
        titleBlockH +
        28 + // gap to divider
        2 + // divider
        36 + // gap to price
        priceBlockH +
        36 + // gap to CTA
        ctaH +
        panelPadBottom;

      // Anchor bottom panel so footer sits cleanly around y=1768 (leaving >120px bottom safe zone)
      const bottomPanelY = 1712 - bottomPanelH;
      const bottomPanelRadius = 44;

      drawGlassPanel(
        ctx,
        bgCanvas,
        marginX,
        bottomPanelY,
        panelW,
        bottomPanelH,
        bottomPanelRadius,
        isDarkGlass
      );

      const contentX = marginX + panelPadX;
      let cursorY = bottomPanelY + panelPadTop;

      // 4A. Product Title (Bold, max 2 lines)
      ctx.save();
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.font = '700 46px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = isDarkGlass ? '#FFFFFF' : '#0F172A';
      for (const line of titleLines) {
        cursorY += 44;
        ctx.fillText(line, contentX, cursorY);
        cursorY += titleLineHeight - 44;
      }

      // Subtle frosted hairline divider
      cursorY += 28;
      ctx.fillStyle = isDarkGlass
        ? 'rgba(255, 255, 255, 0.18)'
        : 'rgba(15, 23, 42, 0.12)';
      ctx.fillRect(contentX, cursorY, innerW, 2);
      cursorY += 38;

      // 4B. Price Block (Maximum Hierarchy)
      if (product.priceMode === 'consult') {
        ctx.fillStyle = isDarkGlass ? '#FFFFFF' : '#0F172A';
        ctx.font = '800 72px "Plus Jakarta Sans", sans-serif';
        ctx.fillText('A consultar', contentX, cursorY + 68);

        ctx.fillStyle = isDarkGlass
          ? 'rgba(255, 255, 255, 0.78)'
          : 'rgba(15, 23, 42, 0.68)';
        ctx.font = '600 30px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(
          'Te cotizamos al instante por WhatsApp',
          contentX,
          cursorY + 118
        );
      } else {
        const primaryAmount = hasDiscount ? cashPrice : listPrice;
        const mainPriceStr = `${showFrom ? 'Desde ' : ''}${formatARS(primaryAmount)}`;

        // Giant tabular-feel primary price
        let priceFontSize = 94;
        ctx.font = `800 ${priceFontSize}px "Plus Jakarta Sans", sans-serif`;
        while (
          priceFontSize > 66 &&
          ctx.measureText(mainPriceStr).width > innerW
        ) {
          priceFontSize -= 4;
          ctx.font = `800 ${priceFontSize}px "Plus Jakarta Sans", sans-serif`;
        }
        ctx.fillStyle = isDarkGlass ? '#FFFFFF' : '#0F172A';
        ctx.fillText(mainPriceStr, contentX, cursorY + 82);

        const metaRowY = cursorY + 114;

        if (hasDiscount) {
          // Crisp green discount pill: "15% OFF Efvo/Transf."
          const pillText = `${store.transferDiscountPercent}% OFF Efvo/Transf.`;
          ctx.font = '700 26px "Plus Jakarta Sans", sans-serif';
          const pillTextW = ctx.measureText(pillText).width;
          const pillH = 48;
          const pillW = pillTextW + 38;

          drawRoundedRect(ctx, contentX, metaRowY, pillW, pillH, 24);
          ctx.fillStyle = isDarkGlass
            ? 'rgba(34, 197, 94, 0.24)'
            : '#DCFCE7';
          ctx.fill();
          ctx.strokeStyle = isDarkGlass
            ? 'rgba(74, 222, 128, 0.55)'
            : '#86EFAC';
          ctx.lineWidth = 1.5;
          ctx.stroke();

          ctx.fillStyle = isDarkGlass ? '#86EFAC' : '#15803D';
          ctx.textBaseline = 'middle';
          ctx.fillText(pillText, contentX + 19, metaRowY + pillH / 2 + 1);

          // Secondary list price (strikethrough) + unit right next to pill
          const secondaryX = contentX + pillW + 22;
          const secondaryMidY = metaRowY + pillH / 2 + 1;
          const listStr = formatARS(listPrice);
          ctx.font = '600 28px "Plus Jakarta Sans", sans-serif';
          ctx.fillStyle = isDarkGlass
            ? 'rgba(255, 255, 255, 0.68)'
            : 'rgba(15, 23, 42, 0.58)';

          const listW = ctx.measureText(listStr).width;
          ctx.fillText(listStr, secondaryX, secondaryMidY);

          // Crisp strikethrough over list price
          ctx.strokeStyle = isDarkGlass
            ? 'rgba(255, 255, 255, 0.58)'
            : 'rgba(15, 23, 42, 0.48)';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(secondaryX - 2, secondaryMidY);
          ctx.lineTo(secondaryX + listW + 2, secondaryMidY);
          ctx.stroke();

          if (product.unit) {
            ctx.font = '500 27px "Plus Jakarta Sans", sans-serif';
            ctx.fillStyle = isDarkGlass
              ? 'rgba(255, 255, 255, 0.72)'
              : 'rgba(15, 23, 42, 0.62)';
            ctx.fillText(
              `· ${product.unit}`,
              secondaryX + listW + 14,
              secondaryMidY
            );
          }
        } else if (product.unit) {
          ctx.font = '600 30px "Plus Jakarta Sans", sans-serif';
          ctx.fillStyle = isDarkGlass
            ? 'rgba(255, 255, 255, 0.78)'
            : 'rgba(15, 23, 42, 0.66)';
          ctx.textBaseline = 'alphabetic';
          ctx.fillText(`Precio final · ${product.unit}`, contentX, metaRowY + 26);
        }
      }
      ctx.restore();

      // 4C. Primary CTA Button ("Pedilo por WhatsApp" + WhatsApp icon)
      const ctaY = bottomPanelY + bottomPanelH - panelPadBottom - ctaH;
      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.25)';
      ctx.shadowBlur = 22;
      ctx.shadowOffsetY = 8;

      drawRoundedRect(ctx, contentX, ctaY, innerW, ctaH, 28);
      ctx.fillStyle = brandForSurface.primary;
      ctx.fill();
      ctx.restore();

      // Optical centered group: [WhatsApp Icon] + gap + "Pedilo por WhatsApp"
      const ctaLabel = 'Pedilo por WhatsApp';
      ctx.save();
      ctx.font = '800 38px "Plus Jakarta Sans", sans-serif';
      const labelW = ctx.measureText(ctaLabel).width;
      const iconSize = 42;
      const iconGap = 20;
      const groupW = iconSize + iconGap + labelW;
      const groupStartX = contentX + (innerW - groupW) / 2;
      const ctaMidY = ctaY + ctaH / 2;

      drawWhatsAppIcon(
        ctx,
        groupStartX + iconSize / 2,
        ctaMidY,
        iconSize,
        brandForSurface.foreground
      );

      ctx.fillStyle = brandForSurface.foreground;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(ctaLabel, groupStartX + iconSize + iconGap, ctaMidY + 2);
      ctx.restore();

      // -----------------------------------------------------------------------
      // 5. SUBTLE FOOTER BELOW GLASS PANEL (Above 120px bottom safe zone)
      // -----------------------------------------------------------------------
      const footerLine =
        store.address?.trim() || `${window.location.host}`;
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '600 26px "Plus Jakarta Sans", sans-serif';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.72)';
      ctx.shadowBlur = 14;
      ctx.shadowOffsetY = 2;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.fillText(footerLine, W / 2, 1768, panelW);
      ctx.restore();

      if (!cancelled) {
        setPreviewUrl(canvas.toDataURL('image/png'));
        setRendering(false);
      }
    };

    void renderPoster();
    return () => {
      cancelled = true;
    };
  }, [isOpen, product, store, tag, glassStyle, activePhotoSrc]);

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
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-[#111827] truncate">
                Placa Editorial 9:16
              </h3>
              <p className="text-[11px] text-[#6B7280]">
                Full-Bleed + Glassmorphism (1080×1920) · Plan Pro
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

          {/* Optional Multi-Photo Selector when product has 2+ photos */}
          {productPhotos.length > 1 && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#374151]">
                Foto de fondo
              </span>
              <div className="flex items-center gap-1.5">
                {productPhotos.map((src, idx) => (
                  <button
                    key={`${src}-${idx}`}
                    type="button"
                    onClick={() => setSelectedImageIndex(idx)}
                    className={`w-10 h-10 rounded-lg overflow-hidden border-2 transition-all cursor-pointer ${
                      selectedImageIndex === idx
                        ? 'border-[#111827] scale-105'
                        : 'border-[#E5E7EB] opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={src}
                      alt={`Opción ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Tag + Glass Style Controls */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#374151]">
                Etiqueta flotante
              </span>
              <div className="inline-flex p-0.5 rounded-lg bg-[#F3F4F6] text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => setGlassStyle('dark')}
                  className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                    glassStyle === 'dark'
                      ? 'bg-white text-[#111827] shadow-xs'
                      : 'text-[#6B7280]'
                  }`}
                >
                  Vidrio oscuro
                </button>
                <button
                  type="button"
                  onClick={() => setGlassStyle('light')}
                  className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                    glassStyle === 'light'
                      ? 'bg-white text-[#111827] shadow-xs'
                      : 'text-[#6B7280]'
                  }`}
                >
                  Vidrio claro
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

          {/* Live 9:16 Full-Bleed Preview */}
          <div className="flex justify-center">
            <div className="w-[236px] aspect-[9/16] rounded-3xl overflow-hidden border border-[#E5E7EB] bg-[#0F1115] shadow-xl relative">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt={`Vista previa placa 9:16 de ${product.title}`}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-xs text-white/70">
                  Generando placa...
                </div>
              )}
              {rendering && (
                <div className="absolute inset-0 bg-black/40 backdrop-blur-[1px] flex items-center justify-center text-[11px] font-semibold text-white">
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
