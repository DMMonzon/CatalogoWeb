import { useEffect, useState } from 'react';
import {
  Check,
  MessageCircle,
  Minus,
  Plus,
  Share2,
  X,
} from 'lucide-react';
import { Product, ProductVariant, StoreConfig } from '../types';
import {
  formatARS,
  getDiscountedPrice,
  getVariantListPrice,
} from '../utils/format';
import { ProductVisual } from './ProductVisual';

interface ProductDetailSheetProps {
  product: Product | null;
  store: StoreConfig;
  onClose: () => void;
  onAddToCart: (
    product: Product,
    variant: ProductVariant | undefined,
    quantity: number
  ) => void;
  onConsultWhatsApp: (
    product: Product,
    variant: ProductVariant | undefined,
    type: 'consult' | 'restock'
  ) => void;
  onNotify: (message: string) => void;
}

export function ProductDetailSheet({
  product,
  store,
  onClose,
  onAddToCart,
  onConsultWhatsApp,
  onNotify,
}: ProductDetailSheetProps) {
  const [selectedVariantId, setSelectedVariantId] = useState<string | undefined>(
    undefined
  );
  const [quantity, setQuantity] = useState(1);
  const [sharedRecently, setSharedRecently] = useState(false);

  useEffect(() => {
    if (!product) return;
    setSelectedVariantId(product.variants[0]?.id);
    setQuantity(1);
    setSharedRecently(false);
  }, [product]);

  useEffect(() => {
    if (!product) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [product, onClose]);

  if (!product) return null;

  const selectedVariant = product.variants.find(
    (v) => v.id === selectedVariantId
  );
  const effectiveListPrice = getVariantListPrice(product, selectedVariant);
  const effectiveCashPrice = getDiscountedPrice(
    effectiveListPrice,
    store.transferDiscountPercent
  );
  const displayUnitPrice =
    store.transferDiscountPercent > 0 ? effectiveCashPrice : effectiveListPrice;
  const hasDistinctVariantPrices = product.variants.some(
    (v) => typeof v.priceOverride === 'number' && v.priceOverride > 0
  );

  const handleShare = async () => {
    const shareText = `${product.title} en ${store.name} — ${
      product.priceMode === 'consult'
        ? 'A consultar'
        : formatARS(displayUnitPrice)
    }`;
    const shareUrl = `${window.location.origin}${window.location.pathname}#${product.id}`;

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(`${shareText} · ${shareUrl}`);
      }
      setSharedRecently(true);
      onNotify('Enlace del producto copiado para compartir');
      window.setTimeout(() => setSharedRecently(false), 1800);
    } catch {
      onNotify('Producto listo para compartir');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 backdrop-blur-[2px] animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={product.title}
    >
      <div
        className="w-full max-w-md bg-white rounded-t-3xl max-h-[91vh] flex flex-col overflow-hidden shadow-2xl animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag Handle */}
        <div className="pt-2.5 pb-1.5 flex justify-center shrink-0">
          <div className="w-10 h-1 rounded-full bg-[#D1D5DB]" />
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto">
          {/* Large Product Image + Floating Actions */}
          <div className="relative mx-4 rounded-2xl overflow-hidden aspect-square max-h-[290px] w-[calc(100%-2rem)] bg-[#F3F4F6]">
            <ProductVisual
              imageUrl={product.imageUrl}
              visualPreset={product.visualPreset}
              alt={product.title}
              brandColor={store.primaryColor}
              className="w-full h-full"
            />

            <div className="absolute top-3 right-3 flex items-center gap-2">
              <button
                type="button"
                onClick={handleShare}
                aria-label="Compartir producto"
                className="w-10 h-10 rounded-full bg-white/95 border border-[#E5E7EB] text-[#111827] flex items-center justify-center shadow-sm hover:bg-white cursor-pointer"
              >
                {sharedRecently ? (
                  <Check className="w-4 h-4 text-[#16A34A]" />
                ) : (
                  <Share2 className="w-4 h-4" />
                )}
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar ficha"
                className="w-10 h-10 rounded-full bg-white/95 border border-[#E5E7EB] text-[#111827] flex items-center justify-center shadow-sm hover:bg-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <div className="px-5 pt-4 pb-6 space-y-4">
            {/* Category & Status */}
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#6B7280]">
                {product.category}
                {product.unit ? ` · ${product.unit}` : ''}
              </span>
              <div className="flex items-center gap-1.5">
                {!product.inStock && (
                  <span className="rounded-md bg-[#F0FDF4] border border-[#BBF7D0] text-[#15803D] px-2 py-0.5 text-[11px] font-semibold">
                    Próximo ingreso
                  </span>
                )}
                {product.inStock && product.badge && (
                  <span
                    className="rounded-md px-2 py-0.5 text-[11px] font-semibold"
                    style={{
                      backgroundColor: 'var(--brand-primary-soft)',
                      color: 'var(--brand-primary)',
                    }}
                  >
                    {product.badge}
                  </span>
                )}
              </div>
            </div>

            {/* Title & Description */}
            <div>
              <h2 className="text-lg font-bold text-[#111827] leading-snug">
                {product.title}
              </h2>
              <p className="mt-1.5 text-[13.5px] text-[#6B7280] leading-relaxed">
                {product.description}
              </p>
            </div>

            {/* Live Pricing Card */}
            <div className="rounded-2xl bg-[#F8F9FA] border border-[#E5E7EB] p-3.5">
              {product.priceMode === 'consult' ? (
                <div>
                  <div className="text-lg font-bold text-[#111827]">
                    Precio a consultar
                  </div>
                  <p className="text-xs text-[#6B7280] mt-0.5">
                    Te pasamos presupuesto exacto por WhatsApp en minutos.
                  </p>
                </div>
              ) : (
                <div className="flex items-baseline justify-between gap-3">
                  <div>
                    <div className="flex items-baseline gap-1.5">
                      {product.priceMode === 'from' && (
                        <span className="text-xs font-semibold text-[#6B7280]">
                          Desde
                        </span>
                      )}
                      <span className="text-2xl font-extrabold text-[#111827] tabular-nums tracking-tight">
                        {formatARS(displayUnitPrice)}
                      </span>
                    </div>
                    {store.transferDiscountPercent > 0 ? (
                      <p className="text-xs font-medium text-[#15803D] mt-0.5">
                        Efectivo o transferencia ({store.transferDiscountPercent}% OFF)
                      </p>
                    ) : (
                      <p className="text-xs text-[#6B7280] mt-0.5">
                        Precio final {product.unit ?? ''}
                      </p>
                    )}
                  </div>

                  {store.transferDiscountPercent > 0 && (
                    <div className="text-right shrink-0">
                      <span className="block text-[11px] text-[#6B7280]">
                        Lista / Tarjeta
                      </span>
                      <span className="text-sm font-semibold text-[#6B7280] line-through tabular-nums">
                        {formatARS(effectiveListPrice)}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Generic Variant Selector */}
            {product.variants.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-[#111827]">
                    Elegí una opción
                  </span>
                  {selectedVariant && (
                    <span className="text-xs text-[#6B7280]">
                      {selectedVariant.label}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {product.variants.map((variant) => {
                    const isSelected = variant.id === selectedVariant?.id;
                    const variantPrice = getVariantListPrice(product, variant);
                    const variantCashPrice = getDiscountedPrice(
                      variantPrice,
                      store.transferDiscountPercent
                    );

                    return (
                      <button
                        key={variant.id}
                        type="button"
                        onClick={() => setSelectedVariantId(variant.id)}
                        className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer flex items-center gap-2 ${
                          isSelected
                            ? 'border-transparent'
                            : 'bg-white border-[#E5E7EB] text-[#374151] hover:border-[#D1D5DB]'
                        }`}
                        style={
                          isSelected
                            ? {
                                backgroundColor: 'var(--brand-primary)',
                                color: 'var(--brand-primary-fg)',
                              }
                            : undefined
                        }
                      >
                        <span>{variant.label}</span>
                        {hasDistinctVariantPrices &&
                          product.priceMode !== 'consult' && (
                            <span
                              className={`tabular-nums text-[11px] ${
                                isSelected ? 'opacity-85' : 'text-[#6B7280]'
                              }`}
                            >
                              {formatARS(
                                store.transferDiscountPercent > 0
                                  ? variantCashPrice
                                  : variantPrice
                              )}
                            </span>
                          )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Sticky Thumb-Zone Footer */}
        <div className="shrink-0 border-t border-[#E5E7EB] bg-white px-4 py-3.5">
          {!product.inStock ? (
            <div className="space-y-2">
              <p className="text-[11.5px] text-center text-[#6B7280]">
                ¿Te interesa este artículo? Te escribimos apenas vuelva a ingresar.
              </p>
              <button
                type="button"
                onClick={() => onConsultWhatsApp(product, selectedVariant, 'restock')}
                className="w-full h-12 px-4 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>Avisame por WhatsApp cuando ingrese</span>
              </button>
            </div>
          ) : product.priceMode === 'consult' ? (
            <button
              type="button"
              onClick={() => onConsultWhatsApp(product, selectedVariant, 'consult')}
              className="w-full h-12 px-4 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              Consultar por WhatsApp
            </button>
          ) : (
            <div className="flex items-center gap-3">
              {/* Quantity Stepper */}
              <div className="h-12 rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] flex items-center px-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Restar cantidad"
                  className="w-10 h-10 rounded-lg flex items-center justify-center text-[#374151] hover:bg-white cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-8 text-center text-sm font-bold text-[#111827] tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => q + 1)}
                  aria-label="Sumar cantidad"
                  className="w-10 h-10 rounded-lg flex items-center justify-center text-[#374151] hover:bg-white cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              {/* Primary Add CTA */}
              <button
                type="button"
                onClick={() => {
                  onAddToCart(product, selectedVariant, quantity);
                  onClose();
                }}
                className="flex-1 h-12 px-4 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-transform active:scale-[0.985]"
                style={{
                  backgroundColor: 'var(--brand-primary)',
                  color: 'var(--brand-primary-fg)',
                }}
              >
                <span>Agregar al pedido</span>
                <span className="opacity-70">·</span>
                <span className="tabular-nums font-bold">
                  {formatARS(displayUnitPrice * quantity)}
                </span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
