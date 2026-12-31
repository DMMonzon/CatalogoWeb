import { Product, ProductVariant } from '../types';

/**
 * Formats integer ARS amounts as "$ 15.000" (Argentine standard).
 */
export function formatARS(amount: number): string {
  const rounded = Math.max(0, Math.round(amount));
  const formatted = rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `$ ${formatted}`;
}

export function getDiscountedPrice(listPrice: number, discountPercent: number): number {
  const safeDiscount = Math.min(90, Math.max(0, discountPercent));
  return Math.round(listPrice * (1 - safeDiscount / 100));
}

export function getVariantListPrice(product: Product, variant?: ProductVariant): number {
  if (variant && typeof variant.priceOverride === 'number' && variant.priceOverride > 0) {
    return variant.priceOverride;
  }
  return product.listPrice;
}

/**
 * Returns the representative base list price for product cards on the storefront grid
 * and whether the product has variable prices across variants.
 */
export function getCardDisplayPrice(product: Product): {
  listPrice: number;
  hasPriceRange: boolean;
} {
  if (product.variants.length > 0) {
    const resolvedPrices = product.variants
      .map((v) => getVariantListPrice(product, v))
      .filter((p) => typeof p === 'number' && p > 0);

    if (resolvedPrices.length > 0) {
      const min = Math.min(...resolvedPrices);
      const max = Math.max(...resolvedPrices);
      return { listPrice: min, hasPriceRange: max > min };
    }
  }

  return { listPrice: product.listPrice, hasPriceRange: false };
}

/**
 * Formats variant detail cleanly as "Presentación: 4 Litros", avoiding duplicate prefix
 * if the option label already starts with the group name (e.g. "Talle M").
 */
export function formatVariantDisplay(
  groupName?: string,
  label?: string
): string {
  const cleanLabel = label?.trim() ?? '';
  if (!cleanLabel) return '';
  const cleanGroup = groupName?.trim() ?? '';
  if (!cleanGroup) return cleanLabel;
  if (cleanLabel.toLowerCase().startsWith(cleanGroup.toLowerCase())) {
    return cleanLabel;
  }
  return `${cleanGroup}: ${cleanLabel}`;
}

export function formatPhoneDisplay(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('549') && digits.length >= 12) {
    return `+54 9 ${digits.slice(3, 5)} ${digits.slice(5, 9)}-${digits.slice(9, 13)}`;
  }
  return phone;
}
