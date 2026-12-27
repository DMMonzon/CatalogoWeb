import { useMemo, useState } from 'react';
import {
  ChevronRight,
  LifeBuoy,
  MessageCircle,
  Percent,
  Plus,
  Search,
  Settings,
  ShoppingBag,
  X,
} from 'lucide-react';
import { CartItem, Product, StoreConfig } from '../types';
import { formatARS, getCardDisplayPrice, getDiscountedPrice } from '../utils/format';
import { formatScheduleSummary, getStoreOpenStatus } from '../utils/schedule';
import { ProductVisual } from './ProductVisual';
import { StoreLogoMark } from './StoreLogoMark';

interface StorefrontViewProps {
  store: StoreConfig;
  now: Date;
  cartItems: CartItem[];
  cartBumpKey: number;
  onOpenAdmin: () => void;
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
  onQuickRestockAlert: (product: Product) => void;
  onOpenCart: () => void;
  onOpenSupport: () => void;
}

export function StorefrontView({
  store,
  now,
  cartItems,
  cartBumpKey,
  onOpenAdmin,
  onSelectProduct,
  onQuickAdd,
  onQuickRestockAlert,
  onOpenCart,
  onOpenSupport,
}: StorefrontViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('Todos');

  const openStatus = useMemo(
    () => getStoreOpenStatus(store.weeklySchedule, now),
    [store.weeklySchedule, now]
  );

  const scheduleSummary = useMemo(
    () => formatScheduleSummary(store.weeklySchedule),
    [store.weeklySchedule]
  );

  const categories = useMemo(() => {
    const productCats = store.products.map((p) => p.category);
    const merged = Array.from(new Set([...store.categories, ...productCats]));
    return ['Todos', ...merged];
  }, [store.categories, store.products]);

  const effectiveCategory = categories.includes(activeCategory) ? activeCategory : 'Todos';

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return store.products.filter((product) => {
      const matchesCat =
        effectiveCategory === 'Todos' || product.category === effectiveCategory;
      if (!matchesCat) return false;
      if (!query) return true;
      return (
        product.title.toLowerCase().includes(query) ||
        product.description.toLowerCase().includes(query) ||
        product.category.toLowerCase().includes(query)
      );
    });
  }, [store.products, effectiveCategory, searchQuery]);

  const totalItems = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems]
  );

  const estimatedCashTotal = useMemo(
    () =>
      cartItems.reduce(
        (sum, item) =>
          sum +
          getDiscountedPrice(item.unitListPrice, store.transferDiscountPercent) *
            item.quantity,
        0
      ),
    [cartItems, store.transferDiscountPercent]
  );

  return (
    <div className="flex flex-col min-h-[calc(100vh-34px)] pb-28">
      {/* Compact Sticky Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#E5E7EB]">
        <div className="px-4 pt-3 pb-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <StoreLogoMark
              name={store.name}
              monogram={store.monogram}
              logoUrl={store.logoUrl}
              size="sm"
            />
            <div className="min-w-0">
              <h1 className="text-[15px] font-bold tracking-tight text-[#111827] truncate leading-tight">
                {store.name}
              </h1>
              <div className="mt-0.5 flex items-center gap-1.5 min-w-0">
                <span
                  className={`inline-flex items-center gap-1.5 text-[11px] font-semibold shrink-0 ${
                    openStatus.isOpen ? 'text-[#15803D]' : 'text-[#6B7280]'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                      openStatus.isOpen ? 'bg-[#16A34A]' : 'bg-[#9CA3AF]'
                    }`}
                  />
                  {openStatus.label}
                </span>
                <span className="text-[11px] text-[#6B7280] truncate">
                  · {openStatus.detail}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenAdmin}
            title="Panel de administración (/admin)"
            aria-label="Ingresar al panel de administración"
            className="min-h-[40px] min-w-[40px] rounded-xl border border-[#E5E7EB] bg-white hover:bg-[#F8F9FA] flex items-center justify-center text-[#4B5563] hover:text-[#111827] transition-colors shrink-0 cursor-pointer"
          >
            <Settings className="w-[18px] h-[18px]" />
          </button>
        </div>

        {/* Instant Search */}
        <div className="px-4 pb-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Buscar en ${store.name}...`}
              aria-label="Buscar productos"
              className="w-full h-10 pl-10 pr-9 rounded-xl bg-[#F3F4F6] text-[13.5px] text-[#111827] placeholder:text-[#6B7280] border border-transparent focus:bg-white focus:border-[#D1D5DB] focus:outline-none transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Limpiar búsqueda"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center text-[#6B7280] hover:text-[#111827] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 px-4 pt-3.5 space-y-4">
        {/* Category Pills */}
        <nav aria-label="Categorías de productos" className="-mx-4 px-4 overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-2 pb-0.5">
            {categories.map((cat) => {
              const isActive = effectiveCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`h-9 px-3.5 rounded-full text-[13px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer border ${
                    isActive
                      ? 'border-transparent'
                      : 'bg-white text-[#4B5563] border-[#E5E7EB] hover:border-[#D1D5DB] hover:text-[#111827]'
                  }`}
                  style={
                    isActive
                      ? {
                          backgroundColor: 'var(--brand-primary)',
                          color: 'var(--brand-primary-fg)',
                        }
                      : undefined
                  }
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </nav>

        {/* Minimalist Promo Banner */}
        {store.transferDiscountPercent > 0 && (
          <div className="bg-white border border-[#E5E7EB] rounded-2xl px-3.5 py-3 flex items-center gap-3">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
              style={{
                backgroundColor: 'var(--brand-primary-soft)',
                color: 'var(--brand-primary)',
              }}
            >
              <Percent className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold text-[#111827] leading-snug">
                {store.transferDiscountPercent}% OFF pagando por transferencia o efectivo
              </p>
              <p className="text-[11.5px] text-[#6B7280] mt-0.5 truncate">
                {scheduleSummary} · Retiro o envío coordinado
              </p>
            </div>
          </div>
        )}

        {/* Section Count */}
        <div className="flex items-center justify-between text-xs text-[#6B7280] pt-0.5">
          <span>
            {effectiveCategory === 'Todos' ? 'Catálogo completo' : effectiveCategory}
          </span>
          <span className="tabular-nums">
            {filteredProducts.length}{' '}
            {filteredProducts.length === 1 ? 'producto' : 'productos'}
          </span>
        </div>

        {/* 2-Column Product Grid */}
        {filteredProducts.length > 0 ? (
          <div className="grid grid-cols-2 gap-3">
            {filteredProducts.map((product) => {
              const { listPrice, hasPriceRange } = getCardDisplayPrice(product);
              const cashPrice = getDiscountedPrice(
                listPrice,
                store.transferDiscountPercent
              );
              const showFromPrefix = product.priceMode === 'from' || hasPriceRange;
              const isDirectAdd =
                product.inStock &&
                product.priceMode !== 'consult' &&
                product.variants.length === 0;

              return (
                <article
                  key={product.id}
                  onClick={() => onSelectProduct(product)}
                  className="group bg-white border border-[#E5E7EB] rounded-2xl p-2.5 flex flex-col justify-between cursor-pointer transition-transform duration-150 active:scale-[0.985] hover:border-[#D1D5DB]"
                >
                  <div>
                    <div className="relative aspect-square rounded-xl overflow-hidden bg-[#F3F4F6]">
                      <ProductVisual
                        imageUrl={product.imageUrl}
                        visualPreset={product.visualPreset}
                        alt={product.title}
                        brandColor={store.primaryColor}
                        className="w-full h-full"
                      />

                      {product.inStock && product.badge ? (
                        <span className="absolute top-2 left-2 rounded-md bg-white/95 border border-[#E5E7EB] text-[#111827] px-2 py-0.5 text-[10.5px] font-semibold">
                          {product.badge}
                        </span>
                      ) : !product.inStock ? (
                        <span className="absolute top-2 left-2 rounded-md bg-[#F0FDF4]/95 border border-[#BBF7D0] text-[#15803D] px-2 py-0.5 text-[10.5px] font-semibold">
                          Próximo ingreso
                        </span>
                      ) : null}
                    </div>

                    <h2 className="mt-2.5 text-[13px] font-semibold text-[#111827] leading-snug line-clamp-2 min-h-[2.25rem]">
                      {product.title}
                    </h2>
                  </div>

                  {!product.inStock ? (
                    <div className="mt-2.5 pt-2 border-t border-[#F3F4F6] space-y-2">
                      {product.priceMode !== 'consult' && (
                        <div className="flex items-baseline justify-between gap-1 text-[12px] text-[#6B7280] tabular-nums">
                          <span className="font-semibold text-[#374151]">
                            {showFromPrefix ? 'Desde ' : ''}
                            {formatARS(
                              store.transferDiscountPercent > 0
                                ? cashPrice
                                : listPrice
                            )}
                          </span>
                          {product.unit && (
                            <span className="text-[10.5px] truncate">
                              {product.unit}
                            </span>
                          )}
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (product.variants.length > 0) {
                            onSelectProduct(product);
                          } else {
                            onQuickRestockAlert(product);
                          }
                        }}
                        className="w-full min-h-[38px] px-2 py-1.5 rounded-xl bg-[#F0FDF4] hover:bg-[#DCFCE7] border border-[#BBF7D0] text-[#15803D] text-[11px] font-bold leading-tight flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                        <span className="text-left">
                          Avisame por WhatsApp cuando ingrese
                        </span>
                      </button>
                    </div>
                  ) : (
                    <div className="mt-2.5 pt-2 border-t border-[#F3F4F6] flex items-end justify-between gap-1.5">
                      <div className="min-w-0">
                        {product.priceMode === 'consult' ? (
                          <div>
                            <div className="text-[14px] font-bold text-[#111827] leading-tight">
                              A consultar
                            </div>
                            <div className="text-[10.5px] text-[#6B7280] mt-0.5 truncate">
                              Cotización directa
                            </div>
                          </div>
                        ) : (
                          <div>
                            {showFromPrefix && (
                              <span className="block text-[10px] font-medium text-[#6B7280] leading-none mb-0.5">
                                Desde
                              </span>
                            )}
                            <div className="text-[15px] font-bold text-[#111827] tabular-nums leading-tight">
                              {formatARS(
                                store.transferDiscountPercent > 0
                                  ? cashPrice
                                  : listPrice
                              )}
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-x-1 text-[10.5px] text-[#6B7280] leading-tight">
                              {store.transferDiscountPercent > 0 && (
                                <span className="line-through tabular-nums">
                                  {formatARS(listPrice)}
                                </span>
                              )}
                              {product.unit && (
                                <span className="truncate">{product.unit}</span>
                              )}
                            </div>
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (isDirectAdd) {
                            onQuickAdd(product);
                          } else {
                            onSelectProduct(product);
                          }
                        }}
                        aria-label={
                          isDirectAdd
                            ? `Agregar ${product.title} al pedido`
                            : `Ver opciones de ${product.title}`
                        }
                        className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-transform active:scale-95 cursor-pointer"
                        style={{
                          backgroundColor: 'var(--brand-primary)',
                          color: 'var(--brand-primary-fg)',
                        }}
                      >
                        <Plus className="w-4 h-4 stroke-[2.5]" />
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        ) : (
          <div className="bg-white border border-[#E5E7EB] rounded-2xl p-8 text-center">
            <div className="w-11 h-11 rounded-2xl bg-[#F3F4F6] text-[#6B7280] flex items-center justify-center mx-auto mb-3">
              <Search className="w-5 h-5" />
            </div>
            <p className="text-sm font-semibold text-[#111827]">
              No encontramos productos
            </p>
            <p className="text-xs text-[#6B7280] mt-1">
              Probá con otra palabra clave o cambiá de categoría.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setActiveCategory('Todos');
              }}
              className="mt-4 h-10 px-4 rounded-xl text-xs font-semibold cursor-pointer"
              style={{
                backgroundColor: 'var(--brand-primary)',
                color: 'var(--brand-primary-fg)',
              }}
            >
              Ver todo el catálogo
            </button>
          </div>
        )}

        {/* Quiet Store + DM2 Labs Footer */}
        <footer className="pt-5 pb-3 text-center text-[11.5px] text-[#6B7280] space-y-2.5">
          <div>
            <p className="font-semibold text-[#374151]">{store.name}</p>
            <p className="mt-0.5">{store.address}</p>
          </div>

          <div className="pt-2.5 border-t border-[#E5E7EB] flex items-center justify-center gap-2 flex-wrap text-[11px]">
            <span>
              Sitio creado por{' '}
              <strong className="font-semibold text-[#374151]">DM2 Labs</strong>
            </span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={onOpenSupport}
              className="inline-flex items-center gap-1 font-semibold text-[#111827] underline underline-offset-2 hover:opacity-75 cursor-pointer"
            >
              <LifeBuoy className="w-3 h-3" />
              Reportar un problema
            </button>
          </div>
        </footer>
      </main>

      {/* Floating Bottom Cart Bar (Only visible when cart has items) */}
      {totalItems > 0 && (
        <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md z-30 px-4 pb-4 pt-3 bg-gradient-to-t from-[#F8F9FA] via-[#F8F9FA]/95 to-transparent pointer-events-none">
          <button
            type="button"
            onClick={onOpenCart}
            className="pointer-events-auto w-full h-14 px-4 rounded-2xl shadow-lg flex items-center justify-between gap-3 cursor-pointer transition-transform active:scale-[0.985]"
            style={{
              backgroundColor: 'var(--brand-primary)',
              color: 'var(--brand-primary-fg)',
            }}
          >
            <div className="flex items-center gap-2.5">
              <span
                key={cartBumpKey}
                className="animate-pop-badge min-w-[28px] h-7 px-2 rounded-lg bg-white/20 flex items-center justify-center text-xs font-bold tabular-nums"
              >
                {totalItems}
              </span>
              <span className="flex items-center gap-1.5 text-sm font-semibold">
                <ShoppingBag className="w-4 h-4 opacity-90" />
                Ver pedido
              </span>
            </div>

            <div className="flex items-center gap-1">
              <div className="text-right leading-tight">
                <span className="block text-[10px] opacity-80">
                  {store.transferDiscountPercent > 0 ? 'Estimado transf.' : 'Total'}
                </span>
                <span className="text-sm font-bold tabular-nums">
                  {formatARS(estimatedCashTotal)}
                </span>
              </div>
              <ChevronRight className="w-4 h-4 opacity-85 shrink-0" />
            </div>
          </button>
        </div>
      )}
    </div>
  );
}
