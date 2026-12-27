import { jsPDF } from 'jspdf';
import { StoreConfig } from '../types';
import {
  formatARS,
  formatPhoneDisplay,
  getDiscountedPrice,
} from './format';
import { formatScheduleSummary } from './schedule';

function hexToRgbTuple(hex: string): [number, number, number] {
  const cleaned = hex.replace('#', '').trim();
  const full =
    cleaned.length === 3
      ? cleaned
          .split('')
          .map((c) => c + c)
          .join('')
      : cleaned;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return [
    Number.isNaN(r) ? 24 : r,
    Number.isNaN(g) ? 24 : g,
    Number.isNaN(b) ? 27 : b,
  ];
}

export function downloadStorePriceListPdf(store: StoreConfig): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 15;
  const contentW = pageWidth - margin * 2;
  const [br, bg, bb] = hexToRgbTuple(store.primaryColor);

  const todayStr = new Date().toLocaleDateString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  const drawPageFooter = (pageNum: number) => {
    doc.setDrawColor(229, 231, 235);
    doc.setLineWidth(0.3);
    doc.line(margin, pageHeight - 15, pageWidth - margin, pageHeight - 15);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(107, 114, 128);
    doc.text(
      `${store.name} · Lista de precios actualizada al ${todayStr} · DM2 Labs`,
      margin,
      pageHeight - 10
    );
    doc.text(`Pág. ${pageNum}`, pageWidth - margin, pageHeight - 10, {
      align: 'right',
    });
  };

  let pageNumber = 1;

  // Top Brand Accent Stripe
  doc.setFillColor(br, bg, bb);
  doc.rect(0, 0, pageWidth, 4, 'F');

  let y = 14;
  let textStartX = margin;

  // Optional Uploaded Store Logo
  if (store.logoUrl && store.logoUrl.startsWith('data:image/')) {
    try {
      const format = store.logoUrl.includes('image/jpeg') ? 'JPEG' : 'PNG';
      doc.addImage(store.logoUrl, format, margin, y - 2, 16, 16);
      textStartX = margin + 20;
    } catch {
      // Fallback gracefully if image format cannot be embedded
    }
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.setTextColor(17, 24, 39);
  doc.text(store.name, textStartX, y + 4);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(107, 114, 128);
  doc.text(
    `${store.address} · WhatsApp: ${formatPhoneDisplay(store.whatsappPhone)}`,
    textStartX,
    y + 10
  );

  // Right-side Date Badge
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(17, 24, 39);
  doc.text('LISTA DE PRECIOS', pageWidth - margin, y + 4, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(107, 114, 128);
  doc.text(`Actualizada: ${todayStr}`, pageWidth - margin, y + 9.5, {
    align: 'right',
  });

  y += 20;

  // Promo / Schedule Info Strip
  doc.setFillColor(248, 249, 250);
  doc.setDrawColor(229, 231, 235);
  doc.roundedRect(margin, y, contentW, 11, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(17, 24, 39);
  const promoText =
    store.transferDiscountPercent > 0
      ? `${store.transferDiscountPercent}% OFF pagando por Transferencia o Efectivo`
      : 'Precios finales en pesos argentinos ($ ARS)';
  doc.text(promoText, margin + 4, y + 4.8);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(107, 114, 128);
  doc.text(
    `Horarios: ${formatScheduleSummary(store.weeklySchedule)}`,
    margin + 4,
    y + 9
  );

  y += 17;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > pageHeight - 20) {
      drawPageFooter(pageNumber);
      doc.addPage();
      pageNumber += 1;
      doc.setFillColor(br, bg, bb);
      doc.rect(0, 0, pageWidth, 3, 'F');
      y = 14;
    }
  };

  // Group products by category preserving store category order
  const allCategories = Array.from(
    new Set([
      ...store.categories,
      ...store.products.map((p) => p.category),
    ])
  );

  const hasDiscount = store.transferDiscountPercent > 0;
  const colCashX = pageWidth - margin - (hasDiscount ? 36 : 0);
  const colListX = pageWidth - margin;

  for (const cat of allCategories) {
    const items = store.products.filter((p) => p.category === cat);
    if (items.length === 0) continue;

    ensureSpace(18);

    // Category Section Header
    doc.setFillColor(br, bg, bb);
    doc.rect(margin, y, 2.5, 5.5, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(17, 24, 39);
    doc.text(cat, margin + 5, y + 4.2);

    // Column Labels
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(107, 114, 128);
    if (hasDiscount) {
      doc.text(
        `EFECTIVO / TRANSF (-${store.transferDiscountPercent}%)`,
        colCashX,
        y + 4.2,
        { align: 'right' }
      );
      doc.text('LISTA / TARJETA', colListX, y + 4.2, { align: 'right' });
    } else {
      doc.text('PRECIO', colListX, y + 4.2, { align: 'right' });
    }

    y += 7.5;
    doc.setDrawColor(229, 231, 235);
    doc.setLineWidth(0.35);
    doc.line(margin, y, pageWidth - margin, y);
    y += 4.5;

    for (const product of items) {
      const hasVariantOverrides = product.variants.some(
        (v) => typeof v.priceOverride === 'number' && v.priceOverride > 0
      );

      const estimatedHeight = hasVariantOverrides
        ? 8 + product.variants.length * 5.2
        : 9;
      ensureSpace(estimatedHeight);

      const statusNote = !product.inStock ? ' [A reponer]' : '';
      const unitNote = product.unit ? ` (${product.unit})` : '';

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.setTextColor(17, 24, 39);
      const maxTitleW = hasDiscount ? contentW - 76 : contentW - 40;
      const truncatedTitle = doc.splitTextToSize(
        `${product.title}${unitNote}${statusNote}`,
        maxTitleW
      )[0];
      doc.text(truncatedTitle, margin, y);

      if (!hasVariantOverrides) {
        if (product.priceMode === 'consult') {
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(9);
          doc.setTextColor(75, 85, 99);
          doc.text('A consultar', colListX, y, { align: 'right' });
        } else {
          const prefix = product.priceMode === 'from' ? 'Desde ' : '';
          const cashVal = getDiscountedPrice(
            product.listPrice,
            store.transferDiscountPercent
          );

          if (hasDiscount) {
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(9.5);
            doc.setTextColor(21, 128, 61);
            doc.text(`${prefix}${formatARS(cashVal)}`, colCashX, y, {
              align: 'right',
            });

            doc.setFont('helvetica', 'normal');
            doc.setFontSize(9);
            doc.setTextColor(107, 114, 128);
            doc.text(`${prefix}${formatARS(product.listPrice)}`, colListX, y, {
              align: 'right',
            });
          } else {
            doc.setFont('helvetica', 'bold');
            doc.setFontSize(9.5);
            doc.setTextColor(17, 24, 39);
            doc.text(`${prefix}${formatARS(product.listPrice)}`, colListX, y, {
              align: 'right',
            });
          }
        }

        if (product.variants.length > 0) {
          y += 4.2;
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(8);
          doc.setTextColor(107, 114, 128);
          doc.text(
            `Opciones: ${product.variants.map((v) => v.label).join(' · ')}`,
            margin + 2,
            y
          );
        }
        y += 5.2;
      } else {
        // Print each variant on its own neat sub-row
        y += 4.6;
        for (const variant of product.variants) {
          const vList = variant.priceOverride ?? product.listPrice;
          const vCash = getDiscountedPrice(vList, store.transferDiscountPercent);
          const prefix = product.priceMode === 'from' ? 'Desde ' : '';

          doc.setFont('helvetica', 'normal');
          doc.setFontSize(8.5);
          doc.setTextColor(75, 85, 99);
          doc.text(`• ${variant.label}`, margin + 3, y);

          if (hasDiscount) {
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(21, 128, 61);
            doc.text(`${prefix}${formatARS(vCash)}`, colCashX, y, {
              align: 'right',
            });
            doc.setFont('helvetica', 'normal');
            doc.setTextColor(107, 114, 128);
            doc.text(`${prefix}${formatARS(vList)}`, colListX, y, {
              align: 'right',
            });
          } else {
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(17, 24, 39);
            doc.text(`${prefix}${formatARS(vList)}`, colListX, y, {
              align: 'right',
            });
          }
          y += 4.8;
        }
        y += 1.5;
      }

      doc.setDrawColor(243, 244, 246);
      doc.setLineWidth(0.25);
      doc.line(margin, y - 2, pageWidth - margin, y - 2);
    }

    y += 4;
  }

  drawPageFooter(pageNumber);

  const slug = store.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  doc.save(`lista-precios-${slug || store.id}.pdf`);
}
