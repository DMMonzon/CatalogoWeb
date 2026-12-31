import { CartItem, CheckoutForm, Product, ProductVariant, StoreConfig, WhatsAppPreviewData } from '../types';
import { formatARS, formatVariantDisplay, getDiscountedPrice } from './format';

function sanitizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  return digits.length >= 8 ? digits : '5491155550000';
}

export function buildWhatsAppOrderPreview(
  store: StoreConfig,
  items: CartItem[],
  form: CheckoutForm
): WhatsAppPreviewData {
  const isCash = form.paymentMethod === 'cash_transfer';
  const discountPct = store.transferDiscountPercent;

  const listSubtotal = items.reduce((acc, item) => acc + item.unitListPrice * item.quantity, 0);
  const finalTotal = isCash
    ? items.reduce(
        (acc, item) => acc + getDiscountedPrice(item.unitListPrice, discountPct) * item.quantity,
        0
      )
    : listSubtotal;
  const savings = Math.max(0, listSubtotal - finalTotal);

  const lines: string[] = [
    `Hola *${store.name}*! 👋`,
    `Te paso mi pedido desde el catálogo web:`,
    ``,
    `🛍️ *Detalle del pedido*`,
  ];

  items.forEach((item) => {
    const unitEffective = isCash
      ? getDiscountedPrice(item.unitListPrice, discountPct)
      : item.unitListPrice;
    const lineTotal = unitEffective * item.quantity;
    const variantDisplay = formatVariantDisplay(
      item.variantGroupName,
      item.variantLabel
    );
    const variantStr = variantDisplay ? ` (${variantDisplay})` : '';
    const prefix = item.priceMode === 'from' ? 'desde ' : '';
    lines.push(`• ${item.quantity}x ${item.title}${variantStr} — ${prefix}${formatARS(lineTotal)}`);
  });

  lines.push(``);
  lines.push(
    `💳 *Forma de pago:* ${
      isCash
        ? `Efectivo / Transferencia (${discountPct}% OFF)`
        : 'Tarjeta / Precio de lista'
    }`
  );

  if (isCash && savings > 0) {
    lines.push(`🏷️ *Ahorro aplicado:* -${formatARS(savings)}`);
  }

  lines.push(`💰 *Total estimado:* ${formatARS(finalTotal)}`);
  lines.push(``);

  if (form.deliveryMethod === 'delivery') {
    lines.push(`🚚 *Entrega:* Envío a domicilio`);
    if (form.address.trim()) {
      lines.push(`📍 *Dirección:* ${form.address.trim()}`);
    }
  } else {
    lines.push(`🏪 *Entrega:* Retiro en local (${store.address})`);
  }

  if (form.customerName.trim()) {
    lines.push(`👤 *Nombre:* ${form.customerName.trim()}`);
  }

  if (form.notes.trim()) {
    lines.push(`📝 *Observaciones:* ${form.notes.trim()}`);
  }

  lines.push(``);
  lines.push(`¿Me confirmás disponibilidad para coordinar? ¡Gracias!`);

  const message = lines.join('\n');
  const phone = sanitizePhone(store.whatsappPhone);
  const url = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;

  return {
    title: 'Vista previa del pedido',
    subtitle: `Así va a llegar tu mensaje a ${store.name}`,
    message,
    phone,
    url,
  };
}

export function buildProductInquiryPreview(
  store: StoreConfig,
  product: Product,
  variant?: ProductVariant,
  type: 'consult' | 'restock' = 'consult'
): WhatsAppPreviewData {
  const variantDisplay = variant
    ? formatVariantDisplay(product.variantGroupName, variant.label)
    : '';
  const variantText = variantDisplay ? ` (${variantDisplay})` : '';
  const lines =
    type === 'restock'
      ? [
          `Hola *${store.name}*! 👋`,
          `Quería pedirte que me avises por WhatsApp cuando vuelva a ingresar:`,
          `• *${product.title}*${variantText}`,
          ``,
          `¡Muchas gracias!`,
        ]
      : [
          `Hola *${store.name}*! 👋`,
          `Quería consultar precio y disponibilidad por:`,
          `• *${product.title}*${variantText}`,
          ``,
          `¡Gracias!`,
        ];

  const message = lines.join('\n');
  const phone = sanitizePhone(store.whatsappPhone);
  const url = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;

  return {
    title: type === 'restock' ? 'Aviso de reposición' : 'Consulta por WhatsApp',
    subtitle: `Mensaje listo para enviar a ${store.name}`,
    message,
    phone,
    url,
  };
}
