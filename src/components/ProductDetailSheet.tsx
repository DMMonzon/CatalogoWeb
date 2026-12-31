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
import { AnimatedPrice } from './AnimatedPrice';
import { QuickSwipeGallery } from './QuickSwipeGallery';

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

  const isDark = store.atmosphere === 'dark';
  const restockAlertEnabled = store.restockAlertEnabled !== false;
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
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-[2px] animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={product.title}
    >
      <div
        className="w-full max-w-md rounded-t-3xl max-h-[91vh] flex flex-col overflow-hidden shadow-2xl animate-sheet-up border-t"
        style={{
          backgroundColor: 'var(--app-surface)',
          borderColor: 'var(--app-border)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag Handle */}
        <div className="pt-2.5 pb-1.5 flex justify-center shrink-0">
          <div
            className="w-10 h-1 rounded-full"
            style={{ backgroundColor: 'var(--app-border-strong)' }}
          />
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto">
          {/* Large Product Quick-Swipe Image + Floating Actions */}
          <div
            className="relative mx-4 rounded-2xl overflow-hidden aspect-square max-h-[296px] w-[calc(100%-2rem)]"
            style={{ backgroundColor: 'var(--app-surface-subtle)' }}
          >
            <QuickSwipeGallery
              imageUrl={product.imageUrl}
              images={product.images}
              visualPreset={product.visualPreset}
              alt={product.title}
              brandColor={store.primaryColor}
              className="w-full h-full"
            />

            <div className="absolute top-3 right-3 z-10 flex items-center gap-2">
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
              <span
                className="text-xs font-medium"
                style={{ color: 'var(--app-ink-muted)' }}
              >
                {product.category}
                {product.unit ? ` · ${product.unit}` : ''}
              </span>
              <div className="flex items-center gap-1.5">
                {!product.inStock && (
                  <span
                    className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                      restockAlertEnabled
                        ? isDark
                          ? 'bg-[#14532D]/40 border-[#22C55E]/35 text-[#4ADE80]'
                          : 'bg-[#F0FDF4] border-[#BBF7D0] text-[#15803D]'
                        : isDark
                          ? 'bg-white/5 border-white/15 text-white/70'
                          : 'bg-[#F3F4F6] border-[#E5E7EB] text-[#4B5563]'
                    }`}
                  >
                    {restockAlertEnabled ? 'Próximo ingreso' : 'Sin stock'}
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
              <h2
                className="text-lg font-bold leading-snug"
                style={{ color: 'var(--app-ink)' }}
              >
                {product.title}
              </h2>
              <p
                className="mt-1.5 text-[13.5px] leading-relaxed"
                style={{ color: 'var(--app-ink-muted)' }}
              >
                {product.description}
              </p>
            </div>

            {/* Live Pricing Card with Odometer AnimatedPrice */}
            <div
              className="rounded-2xl border p-3.5"
              style={{
                backgroundColor: 'var(--app-canvas)',
                borderColor: 'var(--app-border)',
              }}
            >
              {product.priceMode === 'consult' ? (
                <div>
                  <div
                    className="text-lg font-bold"
                    style={{ color: 'var(--app-ink)' }}
                  >
                    Precio a consultar
                  </div>
                  <p
                    className="text-xs mt-0.5"
                    style={{ color: 'var(--app-ink-muted)' }}
                  >
                    Te pasamos presupuesto exacto por WhatsApp en minutos.
                  </p>
                </div>
              ) : (
                <div className="flex items-baseline justify-between gap-3">
                  <div>
                    <div className="flex items-baseline gap-1.5">
                      {product.priceMode === 'from' && (
                        <span
                          className="text-xs font-semibold"
                          style={{ color: 'var(--app-ink-muted)' }}
                        >
                          Desde
                        </span>
                      )}
                      <AnimatedPrice
                        value={displayUnitPrice}
                        className="text-2xl font-extrabold tracking-tight"
                      />
                    </div>
                    {store.transferDiscountPercent > 0 ? (
                      <p
                        className={`text-xs font-medium mt-0.5 ${
                          isDark ? 'text-[#4ADE80]' : 'text-[#15803D]'
                        }`}
                      >
                        Efectivo o transferencia (
                        {store.transferDiscountPercent}% OFF)
                      </p>
                    ) : (
                      <p
                        className="text-xs mt-0.5"
                        style={{ color: 'var(--app-ink-muted)' }}
                      >
                        Precio final {product.unit ?? ''}
                      </p>
                    )}
                  </div>

                  {store.transferDiscountPercent > 0 && (
                    <div className="text-right shrink-0">
                      <span
                        className="block text-[11px]"
                        style={{ color: 'var(--app-ink-muted)' }}
                      >
                        Lista / Tarjeta
                      </span>
                      <AnimatedPrice
                        value={effectiveListPrice}
                        className="text-sm font-semibold line-through opacity-75"
                      />
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Generic Variant Selector */}
            {product.variants.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span
                    className="text-xs font-semibold"
                    style={{ color: 'var(--app-ink)' }}
                  >
                    {product.variantGroupName
                      ? `Elegí ${product.variantGroupName}:`
                      : 'Elegí una opción:'}
                  </span>
                  {selectedVariant && (
                    <span
                      className="text-xs font-medium"
                      style={{ color: 'var(--app-ink-muted)' }}
                    >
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
                        className="min-h-[44px] px-3.5 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer flex items-center gap-2"
                        style={
                          isSelected
                            ? {
                                backgroundColor: 'var(--brand-primary)',
                                color: 'var(--brand-primary-fg)',
                                borderColor: 'transparent',
                              }
                            : {
                                backgroundColor: 'var(--app-surface)',
                                borderColor: 'var(--app-border)',
                                color: 'var(--app-ink-secondary)',
                              }
                        }
                      >
                        <span>{variant.label}</span>
                        {hasDistinctVariantPrices &&
                          product.priceMode !== 'consult' && (
                            <span
                              className="tabular-nums text-[11px]"
                              style={{
                                opacity: isSelected ? 0.85 : 0.7,
                              }}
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
        <div
          className="shrink-0 border-t px-4 py-3.5"
          style={{
            backgroundColor: 'var(--app-surface)',
            borderColor: 'var(--app-border)',
          }}
        >
          {!product.inStock ? (
            restockAlertEnabled ? (
              <div className="space-y-2">
                <p
                  className="text-[11.5px] text-center"
                  style={{ color: 'var(--app-ink-muted)' }}
                >
                  ¿Te interesa este artículo? Te escribimos apenas vuelva a
                  ingresar.
                </p>
                <button
                  type="button"
                  onClick={() =>
                    onConsultWhatsApp(product, selectedVariant, 'restock')
                  }
                  className="w-full h-12 px-4 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" />
                  <span>Avisame por WhatsApp cuando ingrese</span>
                </button>
              </div>
            ) : (
              <div
                className="w-full h-12 px-4 rounded-xl border text-xs font-semibold flex items-center justify-center"
                style={{
                  backgroundColor: 'var(--app-surface-subtle)',
                  borderColor: 'var(--app-border)',
                  color: 'var(--app-ink-muted)',
                }}
              >
                Producto temporalmente sin stock
              </div>
            )
          ) : product.priceMode === 'consult' ? (
            <button
              type="button"
              onClick={() =>
                onConsultWhatsApp(product, selectedVariant, 'consult')
              }
              className="w-full h-12 px-4 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              Consultar por WhatsApp
            </button>
          ) : (
            <div className="flex items-center gap-3">
              {/* Quantity Stepper */}
              <div
                className="h-12 rounded-xl border flex items-center px-1 shrink-0"
                style={{
                  backgroundColor: 'var(--app-canvas)',
                  borderColor: 'var(--app-border)',
                }}
              >
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Restar cantidad"
                  className="w-10 h-10 rounded-lg flex items-center justify-center cursor-pointer"
                  style={{ color: 'var(--app-ink)' }}
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span
                  className="w-8 text-center text-sm font-bold tabular-nums"
                  style={{ color: 'var(--app-ink)' }}
                >
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => q + 1)}
                  aria-label="Sumar cantidad"
                  className="w-10 h-10 rounded-lg flex items-center justify-center cursor-pointer"
                  style={{ color: 'var(--app-ink)' }}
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
                <AnimatedPrice
                  value={displayUnitPrice * quantity}
                  className="font-bold"
                />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
