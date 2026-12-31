import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronRight,
  MessageCircle,
  Pause,
  ShoppingBag,
  X,
} from 'lucide-react';
import { Product, ProductVariant, StoreConfig, StoryHighlight } from '../types';
import {
  getCardDisplayPrice,
  getDiscountedPrice,
  getVariantListPrice,
} from '../utils/format';
import { AnimatedPrice } from './AnimatedPrice';
import { ProductVisual } from './ProductVisual';
import { StoreLogoMark } from './StoreLogoMark';

interface StoriesViewerModalProps {
  stories: StoryHighlight[];
  initialIndex: number;
  isOpen: boolean;
  store: StoreConfig;
  onClose: () => void;
  onMarkViewed: (storyId: string) => void;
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
  onOpenProductDetail: (product: Product) => void;
}

const STORY_DURATION_MS = 5000;
const TICK_MS = 40;

export function StoriesViewerModal({
  stories,
  initialIndex,
  isOpen,
  store,
  onClose,
  onMarkViewed,
  onAddToCart,
  onConsultWhatsApp,
  onOpenProductDetail,
}: StoriesViewerModalProps) {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [progress, setProgress] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [selectedVariantId, setSelectedVariantId] = useState<string | undefined>(
    undefined
  );

  const holdStartRef = useRef<number>(0);
  const pausedByHoldRef = useRef(false);

  const activeStory = stories[currentIndex];
  const activeProduct = useMemo(
    () =>
      activeStory
        ? store.products.find((p) => p.id === activeStory.productId) ?? null
        : null,
    [activeStory, store.products]
  );

  useEffect(() => {
    if (!isOpen) return;
    setCurrentIndex(initialIndex);
    setProgress(0);
    setIsPaused(false);
  }, [isOpen, initialIndex]);

  useEffect(() => {
    if (!isOpen || !activeStory) return;
    setProgress(0);
    onMarkViewed(activeStory.id);
  }, [isOpen, activeStory, onMarkViewed]);

  useEffect(() => {
    if (!activeProduct) {
      setSelectedVariantId(undefined);
      return;
    }
    setSelectedVariantId(activeProduct.variants[0]?.id);
  }, [activeProduct]);

  // 5-second auto-advance timer with hold-to-pause
  useEffect(() => {
    if (!isOpen || isPaused || stories.length === 0) return;

    const timer = window.setInterval(() => {
      setProgress((prev) => {
        const next = prev + (TICK_MS / STORY_DURATION_MS) * 100;
        if (next >= 100) {
          return 100;
        }
        return next;
      });
    }, TICK_MS);

    return () => window.clearInterval(timer);
  }, [isOpen, isPaused, currentIndex, stories.length]);

  useEffect(() => {
    if (!isOpen || progress < 100) return;
    if (currentIndex < stories.length - 1) {
      setCurrentIndex((i) => i + 1);
      setProgress(0);
    } else {
      onClose();
    }
  }, [progress, currentIndex, stories.length, isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') {
        if (currentIndex < stories.length - 1) {
          setCurrentIndex((i) => i + 1);
          setProgress(0);
        } else {
          onClose();
        }
      }
      if (e.key === 'ArrowLeft') {
        if (currentIndex > 0) {
          setCurrentIndex((i) => i - 1);
          setProgress(0);
        } else {
          setProgress(0);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, currentIndex, stories.length, onClose]);

  if (!isOpen || !activeStory || !activeProduct) return null;

  const selectedVariant = activeProduct.variants.find(
    (v) => v.id === selectedVariantId
  );
  const effectiveListPrice = selectedVariant
    ? getVariantListPrice(activeProduct, selectedVariant)
    : getCardDisplayPrice(activeProduct).listPrice;
  const effectiveCashPrice = getDiscountedPrice(
    effectiveListPrice,
    store.transferDiscountPercent
  );
  const displayPrice =
    store.transferDiscountPercent > 0 ? effectiveCashPrice : effectiveListPrice;

  const goNext = () => {
    if (currentIndex < stories.length - 1) {
      setCurrentIndex((i) => i + 1);
      setProgress(0);
    } else {
      onClose();
    }
  };

  const goPrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex((i) => i - 1);
      setProgress(0);
    } else {
      setProgress(0);
    }
  };

  const handleZonePointerDown = () => {
    holdStartRef.current = Date.now();
    pausedByHoldRef.current = true;
    setIsPaused(true);
  };

  const handleZonePointerUp = (direction: 'prev' | 'next') => {
    const heldMs = Date.now() - holdStartRef.current;
    pausedByHoldRef.current = false;
    setIsPaused(false);
    // Quick tap navigates; holding > 230ms just resumes playback
    if (heldMs < 230) {
      if (direction === 'prev') goPrev();
      else goNext();
    }
  };

  const handleZonePointerCancel = () => {
    if (pausedByHoldRef.current) {
      pausedByHoldRef.current = false;
      setIsPaused(false);
    }
  };

  const primaryPhoto = activeProduct.images?.[0] ?? activeProduct.imageUrl;

  return (
    <div
      className="fixed inset-0 z-[65] flex items-center justify-center bg-black/85 backdrop-blur-sm animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label={`Destacado: ${activeStory.label}`}
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md h-[100dvh] sm:h-[92vh] sm:max-h-[820px] sm:rounded-3xl bg-[#0B0D12] text-white overflow-hidden flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Ambient blurred backdrop image */}
        {primaryPhoto && (
          <img
            src={primaryPhoto}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover opacity-25 blur-2xl scale-110 pointer-events-none"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-black/75 via-black/35 to-black/90 pointer-events-none" />

        {/* Top Progress Bars + Store Header */}
        <div className="relative z-20 px-3.5 pt-3 pb-2 space-y-3 shrink-0">
          <div className="flex items-center gap-1.5">
            {stories.map((st, idx) => {
              const fillPct =
                idx < currentIndex ? 100 : idx === currentIndex ? progress : 0;
              return (
                <div
                  key={st.id}
                  className="flex-1 h-[3px] rounded-full bg-white/25 overflow-hidden"
                >
                  <div
                    className="h-full bg-white rounded-full transition-[width] duration-75 linear"
                    style={{ width: `${fillPct}%` }}
                  />
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <StoreLogoMark
                name={store.name}
                monogram={store.monogram}
                logoUrl={store.logoUrl}
                primaryColor={store.primaryColor}
                useBrandVars={false}
                size="xs"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-white truncate">
                    {activeStory.label}
                  </span>
                  <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-white/15 text-white/90 shrink-0">
                    {activeStory.tag}
                  </span>
                </div>
                <p className="text-[11px] text-white/70 truncate">
                  {store.name}
                  {isPaused ? ' · En pausa' : ''}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {isPaused && (
                <span className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center text-white">
                  <Pause className="w-3.5 h-3.5" />
                </span>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar historias"
                className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Center Interactive Stage (Left/Right tap + Hold to Pause) */}
        <div className="relative z-10 flex-1 flex flex-col justify-center px-5 py-2 select-none">
          {/* Left / Right invisible touch zones */}
          <div className="absolute inset-0 z-10 flex">
            <button
              type="button"
              aria-label="Historia anterior"
              onPointerDown={handleZonePointerDown}
              onPointerUp={() => handleZonePointerUp('prev')}
              onPointerLeave={handleZonePointerCancel}
              onPointerCancel={handleZonePointerCancel}
              className="w-[36%] h-full cursor-pointer focus:outline-none"
            />
            <button
              type="button"
              aria-label="Siguiente historia"
              onPointerDown={handleZonePointerDown}
              onPointerUp={() => handleZonePointerUp('next')}
              onPointerLeave={handleZonePointerCancel}
              onPointerCancel={handleZonePointerCancel}
              className="w-[64%] h-full cursor-pointer focus:outline-none"
            />
          </div>

          {/* Large Featured Product Showcase */}
          <div className="relative w-full aspect-[4/4.2] max-h-[360px] mx-auto rounded-3xl overflow-hidden border border-white/15 shadow-2xl bg-[#181B22]">
            <ProductVisual
              imageUrl={primaryPhoto}
              visualPreset={activeProduct.visualPreset}
              alt={activeProduct.title}
              brandColor={store.primaryColor}
              className="w-full h-full"
            />
            {activeStory.accentNote && (
              <div className="absolute bottom-3 left-3 right-3 rounded-xl bg-black/60 backdrop-blur-md border border-white/15 px-3 py-2 text-[11px] font-medium text-white/90 text-center">
                {activeStory.accentNote}
              </div>
            )}
          </div>
        </div>

        {/* Bottom Thumb-Zone Product Info & Direct CTA */}
        <div className="relative z-20 px-5 pt-3 pb-6 bg-gradient-to-t from-black via-black/90 to-transparent space-y-3 shrink-0">
          <div className="flex items-end justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-white/65">
                {activeProduct.category}
                {activeProduct.unit ? ` · ${activeProduct.unit}` : ''}
              </p>
              <h2 className="text-[17px] font-bold text-white leading-snug line-clamp-2 mt-0.5">
                {activeProduct.title}
              </h2>
            </div>

            {activeProduct.priceMode !== 'consult' ? (
              <div className="text-right shrink-0">
                {store.transferDiscountPercent > 0 && (
                  <span className="block text-[11px] text-white/55 line-through tabular-nums">
                    <AnimatedPrice value={effectiveListPrice} />
                  </span>
                )}
                <div className="text-xl font-extrabold text-white leading-tight">
                  <AnimatedPrice
                    value={displayPrice}
                    prefix={activeProduct.priceMode === 'from' ? 'Desde ' : ''}
                  />
                </div>
                {store.transferDiscountPercent > 0 && (
                  <span className="inline-block text-[10px] font-semibold text-[#4ADE80]">
                    Transf. / Efectivo
                  </span>
                )}
              </div>
            ) : (
              <div className="text-right shrink-0">
                <span className="text-base font-bold text-white">
                  A consultar
                </span>
              </div>
            )}
          </div>

          {/* Inline variant chips when product has variants */}
          {activeProduct.inStock && activeProduct.variants.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
              {activeProduct.variants.map((variant) => {
                const isSelected = variant.id === selectedVariant?.id;
                return (
                  <button
                    key={variant.id}
                    type="button"
                    onClick={() => setSelectedVariantId(variant.id)}
                    className={`h-8 px-3 rounded-lg text-[11.5px] font-semibold whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-white text-[#111827] border-white'
                        : 'bg-white/10 text-white/85 border-white/15 hover:bg-white/20'
                    }`}
                  >
                    {variant.label}
                  </button>
                );
              })}
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex items-center gap-2">
            {!activeProduct.inStock ? (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onConsultWhatsApp(activeProduct, selectedVariant, 'restock');
                }}
                className="flex-1 h-12 px-4 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>Avisame por WhatsApp</span>
              </button>
            ) : activeProduct.priceMode === 'consult' ? (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onConsultWhatsApp(activeProduct, selectedVariant, 'consult');
                }}
                className="flex-1 h-12 px-4 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>Consultar por WhatsApp</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onAddToCart(activeProduct, selectedVariant, 1);
                  onClose();
                }}
                className="flex-1 h-12 px-4 rounded-xl text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition-transform active:scale-[0.985]"
                style={{
                  backgroundColor: 'var(--brand-primary)',
                  color: 'var(--brand-primary-fg)',
                }}
              >
                <ShoppingBag className="w-4 h-4 shrink-0" />
                <span>Sumar al pedido</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenProductDetail(activeProduct);
              }}
              aria-label="Ver ficha del producto"
              className="h-12 px-3.5 rounded-xl bg-white/12 hover:bg-white/20 border border-white/15 text-xs font-semibold text-white flex items-center gap-1 shrink-0 cursor-pointer transition-colors"
            >
              <span>Ver</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <p className="text-[10.5px] text-center text-white/45">
            Tocá a los costados para cambiar · Mantené presionado para pausar
          </p>
        </div>
      </div>
    </div>
  );
}
