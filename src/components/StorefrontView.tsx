import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ChevronRight,
  LayoutGrid,
  LifeBuoy,
  List,
  MapPin,
  MessageCircle,
  Minus,
  Percent,
  Plus,
  Search,
  Settings,
  ShoppingBag,
  X,
} from 'lucide-react';
import {
  CartItem,
  CatalogViewMode,
  Product,
  ProductVariant,
  StoreConfig,
  StoryHighlight,
} from '../types';
import {
  formatARS,
  getCardDisplayPrice,
  getDiscountedPrice,
} from '../utils/format';
import { formatScheduleSummary, getStoreOpenStatus } from '../utils/schedule';
import { AnimatedPrice } from './AnimatedPrice';
import { ProductVisual } from './ProductVisual';
import { QuickSwipeGallery } from './QuickSwipeGallery';
import { StoriesBar } from './StoriesBar';
import { StoriesViewerModal } from './StoriesViewerModal';
import { StoreLocationsSheet } from './StoreLocationsSheet';
import { StoreLogoMark } from './StoreLogoMark';

interface StorefrontViewProps {
  store: StoreConfig;
  now: Date;
  cartItems: CartItem[];
  cartBumpKey: number;
  onOpenAdmin: () => void;
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
  onAddToCart: (
    product: Product,
    variant: ProductVariant | undefined,
    quantity: number
  ) => void;
  onUpdateCartQty: (key: string, delta: number) => void;
  onConsultWhatsApp: (
    product: Product,
    variant: ProductVariant | undefined,
    type: 'consult' | 'restock'
  ) => void;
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
  onAddToCart,
  onUpdateCartQty,
  onConsultWhatsApp,
  onQuickRestockAlert,
  onOpenCart,
  onOpenSupport,
}: StorefrontViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('Todos');
  const [viewMode, setViewMode] = useState<CatalogViewMode>(
    store.defaultViewMode ?? 'editorial'
  );
  const [heroCollapsed, setHeroCollapsed] = useState(false);
  const [locationsOpen, setLocationsOpen] = useState(false);

  // Stories viewer state
  const [activeStories, setActiveStories] = useState<StoryHighlight[]>([]);
  const [storyStartIndex, setStoryStartIndex] = useState(0);
  const [storyViewerOpen, setStoryViewerOpen] = useState(false);
  const [viewedStoryIds, setViewedStoryIds] = useState<string[]>([]);

  useEffect(() => {
    setViewMode(store.defaultViewMode ?? 'editorial');
  }, [store.defaultViewMode, store.id]);

  // Collapse immersive Hero smoothly into compact sticky top bar on scroll
  useEffect(() => {
    const onScroll = () => {
      setHeroCollapsed(window.scrollY > 155);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleMarkStoryViewed = useCallback((storyId: string) => {
    setViewedStoryIds((prev) =>
      prev.includes(storyId) ? prev : [...prev, storyId]
    );
  }, []);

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

  const effectiveCategory = categories.includes(activeCategory)
    ? activeCategory
    : 'Todos';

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

  const cartQtyByBaseProduct = useMemo(() => {
    const map: Record<string, number> = {};
    for (const item of cartItems) {
      map[item.productId] = (map[item.productId] ?? 0) + item.quantity;
    }
    return map;
  }, [cartItems]);

  const isDark = store.atmosphere === 'dark';
  const restockAlertEnabled = store.restockAlertEnabled !== false;
  const branches = useMemo(() => {
    if (store.branches && store.branches.length > 0) return store.branches;
    return [
      {
        id: `${store.id}-main`,
        name: 'Casa Central',
        address: store.address,
      },
    ];
  }, [store.branches, store.address, store.id]);
  const locationPillLabel =
    branches.length > 1
      ? `Ver sucursales y mapa (${branches.length})`
      : branches[0]?.address || store.address;

  return (
    <div className="flex flex-col min-h-[calc(100vh-34px)] pb-28">
      {/* Compact Sticky Collapsed Top Bar (appears smoothly as Hero scrolls out) */}
      <div
        className={`fixed top-0 left-1/2 -translate-x-1/2 w-full max-w-md z-40 transition-all duration-200 ${
          heroCollapsed
            ? 'opacity-100 translate-y-0 pointer-events-auto'
            : 'opacity-0 -translate-y-2 pointer-events-none'
        }`}
        aria-hidden={!heroCollapsed}
      >
        <div
          className="backdrop-blur-md border-b px-3.5 py-2.5 flex items-center gap-2 shadow-sm"
          style={{
            backgroundColor: isDark
              ? 'rgba(15, 17, 21, 0.92)'
              : 'rgba(255, 255, 255, 0.94)',
            borderColor: 'var(--app-border)',
          }}
        >
          <StoreLogoMark
            name={store.name}
            monogram={store.monogram}
            logoUrl={store.logoUrl}
            size="xs"
          />
          <div className="min-w-0 max-w-[110px] shrink-0">
            <div
              className="text-[12.5px] font-bold truncate leading-tight"
              style={{ color: 'var(--app-ink)' }}
            >
              {store.name}
            </div>
            <div className="flex items-center gap-1 mt-0.5">
              <span
                className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                  openStatus.isOpen ? 'bg-[#16A34A]' : 'bg-[#9CA3AF]'
                }`}
              />
              <span
                className="text-[10px] font-medium truncate"
                style={{ color: 'var(--app-ink-muted)' }}
              >
                {openStatus.isOpen ? 'Abierto' : 'Cerrado'}
              </span>
            </div>
          </div>

          {/* Inline Compact Search */}
          <div className="relative flex-1 min-w-0">
            <Search
              className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ color: 'var(--app-ink-muted)' }}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar..."
              tabIndex={heroCollapsed ? 0 : -1}
              aria-label="Buscar en catálogo"
              className="w-full h-9 pl-8 pr-7 rounded-xl text-xs border focus:outline-none transition-colors"
              style={{
                backgroundColor: 'var(--app-surface-subtle)',
                borderColor: 'var(--app-border)',
                color: 'var(--app-ink)',
              }}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                tabIndex={heroCollapsed ? 0 : -1}
                aria-label="Limpiar búsqueda"
                className="absolute right-1 top-1/2 -translate-y-1/2 w-6 h-6 flex items-center justify-center cursor-pointer"
                style={{ color: 'var(--app-ink-muted)' }}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenAdmin}
            tabIndex={heroCollapsed ? 0 : -1}
            title="Panel de administración (/admin)"
            aria-label="Ingresar al panel de administración"
            className="w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 cursor-pointer transition-colors"
            style={{
              backgroundColor: 'var(--app-surface)',
              borderColor: 'var(--app-border)',
              color: 'var(--app-ink-secondary)',
            }}
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 1. Immersive Store Hero (Rappi / Spotify style) */}
      <header className="relative overflow-hidden">
        <div className="relative h-[238px] w-full overflow-hidden">
          {store.heroCoverUrl ? (
            <img
              src={store.heroCoverUrl}
              alt={`Portada de ${store.name}`}
              className="w-full h-full object-cover object-center"
            />
          ) : (
            <div
              className="w-full h-full"
              style={{
                background: `linear-gradient(135deg, ${store.primaryColor} 0%, #111827 100%)`,
              }}
            />
          )}

          {/* Top subtle scrim for crisp top-right admin action */}
          <div
            className="absolute inset-x-0 top-0 h-20 pointer-events-none"
            style={{
              background:
                'linear-gradient(to bottom, rgba(0,0,0,0.45) 0%, rgba(0,0,0,0) 100%)',
            }}
          />

          {/* Smooth bottom fade melting directly into active atmosphere canvas */}
          <div
            className="absolute inset-x-0 bottom-0 h-36 pointer-events-none"
            style={{
              background: `linear-gradient(to bottom, rgba(0,0,0,0) 0%, rgba(0,0,0,0.3) 40%, var(--app-hero-fade) 100%)`,
            }}
          />

          {/* Floating Admin Access Button */}
          <div className="absolute top-3 right-3.5 z-10">
            <button
              type="button"
              onClick={onOpenAdmin}
              title="Panel de administración (/admin)"
              aria-label="Ingresar al panel de administración"
              className="min-h-[40px] min-w-[40px] px-3 rounded-xl bg-black/45 hover:bg-black/60 backdrop-blur-md border border-white/20 text-white flex items-center justify-center gap-1.5 text-xs font-semibold shadow-sm transition-colors cursor-pointer"
            >
              <Settings className="w-4 h-4" />
              <span>Admin</span>
            </button>
          </div>

          {/* Ambient Blur Identity Card — guaranteed WCAG contrast on any cover photo */}
          <div className="absolute inset-x-3.5 bottom-3 z-10">
            <div className="rounded-2xl bg-black/52 backdrop-blur-md border border-white/18 px-3.5 py-3 shadow-lg space-y-2">
              <div className="flex items-center gap-3">
                <StoreLogoMark
                  name={store.name}
                  monogram={store.monogram}
                  logoUrl={store.logoUrl}
                  primaryColor={store.primaryColor}
                  useBrandVars={false}
                  size="md"
                />
                <div className="min-w-0 flex-1">
                  <h1 className="text-[16px] font-extrabold tracking-tight text-white truncate leading-tight">
                    {store.name}
                  </h1>
                  <p className="text-[11.5px] text-white/80 truncate mt-0.5">
                    {store.tagline}
                  </p>
                  <div className="mt-1 flex items-center gap-1.5 min-w-0">
                    <span
                      className={`inline-flex items-center gap-1.5 text-[11px] font-bold shrink-0 ${
                        openStatus.isOpen ? 'text-[#4ADE80]' : 'text-white/75'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                          openStatus.isOpen ? 'bg-[#4ADE80]' : 'bg-white/50'
                        }`}
                      />
                      {openStatus.label}
                    </span>
                    <span className="text-[11px] text-white/75 truncate">
                      · {openStatus.detail}
                    </span>
                  </div>
                </div>
              </div>

              {/* Clickable Store Location / Branches Pill -> Opens Google Maps Sheet */}
              <button
                type="button"
                onClick={() => setLocationsOpen(true)}
                className="w-full h-8 px-2.5 rounded-xl bg-white/12 hover:bg-white/20 border border-white/15 text-white flex items-center justify-between gap-2 transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-1.5 min-w-0 text-[11px] font-semibold">
                  <MapPin className="w-3.5 h-3.5 shrink-0 text-white/90" />
                  <span className="truncate">{locationPillLabel}</span>
                </span>
                <ChevronRight className="w-3.5 h-3.5 shrink-0 text-white/75" />
              </button>
            </div>
          </div>
        </div>

        {/* Instant Search + Discrete Hybrid View Mode Toggle (Editorial / Lista Rápida) */}
        <div className="px-4 pt-2 pb-1">
          <div className="flex items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <Search
                className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                style={{ color: 'var(--app-ink-muted)' }}
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`Buscar en ${store.name}...`}
                aria-label="Buscar productos"
                className="w-full h-11 pl-10 pr-9 rounded-2xl text-[13.5px] border focus:outline-none transition-colors"
                style={{
                  backgroundColor: 'var(--app-surface)',
                  borderColor: 'var(--app-border)',
                  color: 'var(--app-ink)',
                }}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Limpiar búsqueda"
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer"
                  style={{ color: 'var(--app-ink-muted)' }}
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Minimalist View Density Segmented Control next to Search */}
            <div
              role="group"
              aria-label="Modo de visualización del catálogo"
              className="shrink-0 h-11 px-1 rounded-2xl border flex items-center gap-0.5"
              style={{
                backgroundColor: 'var(--app-surface)',
                borderColor: 'var(--app-border)',
              }}
            >
              <button
                type="button"
                onClick={() => setViewMode('editorial')}
                title="Vista Editorial (Grilla 2 columnas)"
                aria-label="Vista Editorial"
                aria-pressed={viewMode === 'editorial'}
                className="w-9 h-9 rounded-xl flex items-center justify-center transition-colors cursor-pointer"
                style={
                  viewMode === 'editorial'
                    ? {
                        backgroundColor: 'var(--brand-primary)',
                        color: 'var(--brand-primary-fg)',
                      }
                    : { color: 'var(--app-ink-muted)' }
                }
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                title="Lista Rápida (Compacta con - / +)"
                aria-label="Vista Lista Rápida"
                aria-pressed={viewMode === 'list'}
                className="w-9 h-9 rounded-xl flex items-center justify-center transition-colors cursor-pointer"
                style={
                  viewMode === 'list'
                    ? {
                        backgroundColor: 'var(--brand-primary)',
                        color: 'var(--brand-primary-fg)',
                      }
                    : { color: 'var(--app-ink-muted)' }
                }
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 px-4 pt-3 space-y-4">
        {/* 2. Social Commerce Stories Bar ("Destacados") */}
        <StoriesBar
          store={store}
          viewedIds={viewedStoryIds}
          onOpenStory={(storiesList, startIdx) => {
            setActiveStories(storiesList);
            setStoryStartIndex(startIdx);
            setStoryViewerOpen(true);
          }}
        />

        {/* 3. Full-Width Category Pills */}
        <nav
          aria-label="Categorías de productos"
          className="-mx-4 px-4 overflow-x-auto no-scrollbar"
        >
          <div className="flex items-center gap-2 pb-0.5 pr-4">
            {categories.map((cat) => {
              const isActive = effectiveCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className="h-9 px-3.5 rounded-full text-[13px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer border"
                  style={
                    isActive
                      ? {
                          backgroundColor: 'var(--brand-primary)',
                          color: 'var(--brand-primary-fg)',
                          borderColor: 'transparent',
                        }
                      : {
                          backgroundColor: 'var(--app-surface)',
                          color: 'var(--app-ink-secondary)',
                          borderColor: 'var(--app-border)',
                        }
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
          <div
            className="border rounded-2xl px-3.5 py-3 flex items-center gap-3"
            style={{
              backgroundColor: 'var(--app-surface)',
              borderColor: 'var(--app-border)',
            }}
          >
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
              <p
                className="text-[13px] font-semibold leading-snug"
                style={{ color: 'var(--app-ink)' }}
              >
                {store.transferDiscountPercent}% OFF pagando por transferencia o
                efectivo
              </p>
              <p
                className="text-[11.5px] mt-0.5 truncate"
                style={{ color: 'var(--app-ink-muted)' }}
              >
                {scheduleSummary} · Retiro o envío coordinado
              </p>
            </div>
          </div>
        )}

        {/* Section Count & Active Mode Hint */}
        <div
          className="flex items-center justify-between text-xs pt-0.5"
          style={{ color: 'var(--app-ink-muted)' }}
        >
          <span>
            {effectiveCategory === 'Todos'
              ? 'Catálogo completo'
              : effectiveCategory}
          </span>
          <span className="tabular-nums">
            {filteredProducts.length}{' '}
            {filteredProducts.length === 1 ? 'producto' : 'productos'}
          </span>
        </div>

        {/* Product List: Editorial Grid (4:5 + Quick-Swipe) OR Lista Rápida (Compact Rows) */}
        {filteredProducts.length > 0 ? (
          viewMode === 'editorial' ? (
            <div className="grid grid-cols-2 gap-3.5">
              {filteredProducts.map((product) => {
                const { listPrice, hasPriceRange } = getCardDisplayPrice(product);
                const cashPrice = getDiscountedPrice(
                  listPrice,
                  store.transferDiscountPercent
                );
                const showFromPrefix =
                  product.priceMode === 'from' || hasPriceRange;
                const isDirectAdd =
                  product.inStock &&
                  product.priceMode !== 'consult' &&
                  product.variants.length === 0;
                const qtyInCart = cartQtyByBaseProduct[product.id] ?? 0;

                return (
                  <article
                    key={product.id}
                    onClick={() => onSelectProduct(product)}
                    className="group border rounded-2xl p-2.5 flex flex-col justify-between cursor-pointer transition-transform duration-150 active:scale-[0.985]"
                    style={{
                      backgroundColor: 'var(--app-surface)',
                      borderColor: 'var(--app-border)',
                    }}
                  >
                    <div>
                      {/* Vertical 4:5 Editorial Ratio with Quick-Swipe Gallery */}
                      <div
                        className="relative aspect-[4/5] rounded-xl overflow-hidden"
                        style={{
                          backgroundColor: 'var(--app-surface-subtle)',
                        }}
                      >
                        <QuickSwipeGallery
                          imageUrl={product.imageUrl}
                          images={product.images}
                          visualPreset={product.visualPreset}
                          alt={product.title}
                          brandColor={store.primaryColor}
                          className="w-full h-full"
                        />

                        {product.inStock && product.badge ? (
                          <span className="pointer-events-none absolute top-2 left-2 rounded-md bg-white/95 border border-[#E5E7EB] text-[#111827] px-2 py-0.5 text-[10.5px] font-semibold shadow-2xs">
                            {product.badge}
                          </span>
                        ) : !product.inStock ? (
                          <span
                            className={`pointer-events-none absolute top-2 left-2 rounded-md border px-2 py-0.5 text-[10.5px] font-semibold ${
                              restockAlertEnabled
                                ? 'bg-[#F0FDF4]/95 border-[#BBF7D0] text-[#15803D]'
                                : 'bg-white/95 border-[#E5E7EB] text-[#4B5563]'
                            }`}
                          >
                            {restockAlertEnabled
                              ? 'Próximo ingreso'
                              : 'Sin stock'}
                          </span>
                        ) : null}

                        {qtyInCart > 0 && (
                          <span
                            className="pointer-events-none absolute top-2 right-2 min-w-[22px] h-[22px] px-1.5 rounded-full text-[10.5px] font-bold tabular-nums flex items-center justify-center shadow-sm"
                            style={{
                              backgroundColor: 'var(--brand-primary)',
                              color: 'var(--brand-primary-fg)',
                            }}
                          >
                            {qtyInCart}
                          </span>
                        )}
                      </div>

                      <h2
                        className="mt-2.5 text-[13px] font-semibold leading-snug line-clamp-2 min-h-[2.25rem]"
                        style={{ color: 'var(--app-ink)' }}
                      >
                        {product.title}
                      </h2>
                    </div>

                    {!product.inStock ? (
                      <div
                        className="mt-2.5 pt-2 border-t space-y-2"
                        style={{ borderColor: 'var(--app-border)' }}
                      >
                        {product.priceMode !== 'consult' && (
                          <div
                            className="flex items-baseline justify-between gap-1 text-[12px] tabular-nums"
                            style={{ color: 'var(--app-ink-muted)' }}
                          >
                            <span
                              className="font-semibold"
                              style={{ color: 'var(--app-ink-secondary)' }}
                            >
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
                        {restockAlertEnabled ? (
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
                            className={`w-full min-h-[38px] px-2 py-1.5 rounded-xl border text-[11px] font-bold leading-tight flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                              isDark
                                ? 'bg-[#14532D]/35 hover:bg-[#14532D]/55 border-[#22C55E]/35 text-[#4ADE80]'
                                : 'bg-[#F0FDF4] hover:bg-[#DCFCE7] border-[#BBF7D0] text-[#15803D]'
                            }`}
                          >
                            <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                            <span className="text-left">
                              Avisame por WhatsApp cuando ingrese
                            </span>
                          </button>
                        ) : (
                          <div
                            className="w-full h-9 px-2 rounded-xl border text-[11px] font-semibold flex items-center justify-center"
                            style={{
                              backgroundColor: 'var(--app-surface-subtle)',
                              borderColor: 'var(--app-border)',
                              color: 'var(--app-ink-muted)',
                            }}
                          >
                            Sin stock temporal
                          </div>
                        )}
                      </div>
                    ) : (
                      <div
                        className="mt-2.5 pt-2 border-t flex items-end justify-between gap-1.5"
                        style={{ borderColor: 'var(--app-border)' }}
                      >
                        <div className="min-w-0">
                          {product.priceMode === 'consult' ? (
                            <div>
                              <div
                                className="text-[14px] font-bold leading-tight"
                                style={{ color: 'var(--app-ink)' }}
                              >
                                A consultar
                              </div>
                              <div
                                className="text-[10.5px] mt-0.5 truncate"
                                style={{ color: 'var(--app-ink-muted)' }}
                              >
                                Cotización directa
                              </div>
                            </div>
                          ) : (
                            <div>
                              {showFromPrefix && (
                                <span
                                  className="block text-[10px] font-medium leading-none mb-0.5"
                                  style={{ color: 'var(--app-ink-muted)' }}
                                >
                                  Desde
                                </span>
                              )}
                              <div
                                className="text-[15px] font-bold tabular-nums leading-tight"
                                style={{ color: 'var(--app-ink)' }}
                              >
                                {formatARS(
                                  store.transferDiscountPercent > 0
                                    ? cashPrice
                                    : listPrice
                                )}
                              </div>
                              <div
                                className="mt-0.5 flex flex-wrap items-center gap-x-1 text-[10.5px] leading-tight"
                                style={{ color: 'var(--app-ink-muted)' }}
                              >
                                {store.transferDiscountPercent > 0 && (
                                  <span className="line-through tabular-nums">
                                    {formatARS(listPrice)}
                                  </span>
                                )}
                                {product.unit && (
                                  <span className="truncate">
                                    {product.unit}
                                  </span>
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
            /* Lista Rápida (Compact Order-List Mode with direct - / + controls) */
            <div className="space-y-2.5">
              {filteredProducts.map((product) => {
                const { listPrice, hasPriceRange } = getCardDisplayPrice(product);
                const cashPrice = getDiscountedPrice(
                  listPrice,
                  store.transferDiscountPercent
                );
                const showFromPrefix =
                  product.priceMode === 'from' || hasPriceRange;
                const isDirectAdd =
                  product.inStock &&
                  product.priceMode !== 'consult' &&
                  product.variants.length === 0;
                const baseKey = `${product.id}::base`;
                const directCartItem = cartItems.find(
                  (item) => item.key === baseKey
                );
                const totalProductQty = cartQtyByBaseProduct[product.id] ?? 0;

                return (
                  <article
                    key={product.id}
                    onClick={() => onSelectProduct(product)}
                    className="border rounded-2xl p-2.5 flex items-center gap-3 cursor-pointer transition-colors"
                    style={{
                      backgroundColor: 'var(--app-surface)',
                      borderColor: 'var(--app-border)',
                    }}
                  >
                    {/* Square Thumbnail Left */}
                    <div
                      className="relative w-[72px] h-[72px] rounded-xl overflow-hidden shrink-0"
                      style={{
                        backgroundColor: 'var(--app-surface-subtle)',
                      }}
                    >
                      <ProductVisual
                        imageUrl={product.images?.[0] ?? product.imageUrl}
                        visualPreset={product.visualPreset}
                        alt={product.title}
                        brandColor={store.primaryColor}
                        muted={!product.inStock}
                        className="w-full h-full"
                      />
                      {!product.inStock && (
                        <span
                          className={`absolute inset-x-1 bottom-1 rounded bg-black/70 text-[9px] font-bold text-center py-0.5 leading-none ${
                            restockAlertEnabled
                              ? 'text-[#4ADE80]'
                              : 'text-white/85'
                          }`}
                        >
                          {restockAlertEnabled ? 'Reponer' : 'Sin stock'}
                        </span>
                      )}
                    </div>

                    {/* Title + Double Pricing Center */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h2
                          className="text-[13px] font-semibold leading-snug line-clamp-2"
                          style={{ color: 'var(--app-ink)' }}
                        >
                          {product.title}
                        </h2>
                      </div>

                      {product.variants.length > 0 && (
                        <p
                          className="text-[10.5px] truncate mt-0.5"
                          style={{ color: 'var(--app-ink-muted)' }}
                        >
                          {product.variantGroupName
                            ? `${product.variantGroupName}: `
                            : ''}
                          {product.variants.map((v) => v.label).join(' · ')}
                        </p>
                      )}

                      <div className="mt-1 flex items-baseline gap-1.5 flex-wrap">
                        {product.priceMode === 'consult' ? (
                          <span
                            className="text-[13px] font-bold"
                            style={{ color: 'var(--app-ink)' }}
                          >
                            A consultar
                          </span>
                        ) : (
                          <>
                            <span
                              className="text-[14.5px] font-extrabold tabular-nums leading-tight"
                              style={{ color: 'var(--app-ink)' }}
                            >
                              {showFromPrefix ? 'Desde ' : ''}
                              {formatARS(
                                store.transferDiscountPercent > 0
                                  ? cashPrice
                                  : listPrice
                              )}
                            </span>
                            {store.transferDiscountPercent > 0 && (
                              <span
                                className="text-[10.5px] line-through tabular-nums"
                                style={{ color: 'var(--app-ink-muted)' }}
                              >
                                {formatARS(listPrice)}
                              </span>
                            )}
                            {product.unit && (
                              <span
                                className="text-[10px]"
                                style={{ color: 'var(--app-ink-muted)' }}
                              >
                                {product.unit}
                              </span>
                            )}
                          </>
                        )}
                      </div>
                    </div>

                    {/* Direct Tactile - / + Controls Right */}
                    <div
                      className="shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {!product.inStock ? (
                        restockAlertEnabled ? (
                          <button
                            type="button"
                            onClick={() => {
                              if (product.variants.length > 0) {
                                onSelectProduct(product);
                              } else {
                                onQuickRestockAlert(product);
                              }
                            }}
                            className={`h-9 px-2.5 rounded-xl border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                              isDark
                                ? 'bg-[#14532D]/35 hover:bg-[#14532D]/55 border-[#22C55E]/35 text-[#4ADE80]'
                                : 'bg-[#F0FDF4] hover:bg-[#DCFCE7] border-[#BBF7D0] text-[#15803D]'
                            }`}
                          >
                            <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>Avisame</span>
                          </button>
                        ) : (
                          <span
                            className="h-9 px-2.5 rounded-xl border text-[11px] font-semibold inline-flex items-center"
                            style={{
                              backgroundColor: 'var(--app-surface-subtle)',
                              borderColor: 'var(--app-border)',
                              color: 'var(--app-ink-muted)',
                            }}
                          >
                            Sin stock
                          </span>
                        )
                      ) : product.priceMode === 'consult' ? (
                        <button
                          type="button"
                          onClick={() => onSelectProduct(product)}
                          className="h-9 px-2.5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>Cotizar</span>
                        </button>
                      ) : isDirectAdd && directCartItem ? (
                        <div
                          className="h-9 rounded-xl border flex items-center px-0.5"
                          style={{
                            backgroundColor: 'var(--app-surface-subtle)',
                            borderColor: 'var(--app-border-strong)',
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => onUpdateCartQty(baseKey, -1)}
                            aria-label={`Restar ${product.title}`}
                            className="w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer active:scale-90 transition-transform"
                            style={{ color: 'var(--app-ink)' }}
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span
                            className="w-6 text-center text-xs font-bold tabular-nums"
                            style={{ color: 'var(--app-ink)' }}
                          >
                            {directCartItem.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateCartQty(baseKey, 1)}
                            aria-label={`Sumar ${product.title}`}
                            className="w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer active:scale-90 transition-transform"
                            style={{
                              backgroundColor: 'var(--brand-primary)',
                              color: 'var(--brand-primary-fg)',
                            }}
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : isDirectAdd ? (
                        <button
                          type="button"
                          onClick={() => onQuickAdd(product)}
                          aria-label={`Agregar ${product.title}`}
                          className="w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer transition-transform active:scale-90"
                          style={{
                            backgroundColor: 'var(--brand-primary)',
                            color: 'var(--brand-primary-fg)',
                          }}
                        >
                          <Plus className="w-4 h-4 stroke-[2.5]" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onSelectProduct(product)}
                          aria-label={`Elegir opciones de ${product.title}`}
                          className="h-9 px-2.5 rounded-xl text-[11.5px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-transform active:scale-95"
                          style={{
                            backgroundColor: 'var(--brand-primary)',
                            color: 'var(--brand-primary-fg)',
                          }}
                        >
                          {totalProductQty > 0 ? (
                            <>
                              <span className="tabular-nums font-bold">
                                {totalProductQty}
                              </span>
                              <span>· +</span>
                            </>
                          ) : (
                            <>
                              <span>Elegir</span>
                              <Plus className="w-3.5 h-3.5" />
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )
        ) : store.products.length === 0 ? (
          <div
            className="border rounded-2xl p-8 text-center space-y-3"
            style={{
              backgroundColor: 'var(--app-surface)',
              borderColor: 'var(--app-border)',
            }}
          >
            <div
              className="w-11 h-11 rounded-2xl flex items-center justify-center mx-auto"
              style={{
                backgroundColor: 'var(--brand-primary-soft)',
                color: 'var(--brand-primary)',
              }}
            >
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <p
                className="text-sm font-bold"
                style={{ color: 'var(--app-ink)' }}
              >
                Catálogo en preparación
              </p>
              <p
                className="text-xs leading-relaxed"
                style={{ color: 'var(--app-ink-muted)' }}
              >
                Muy pronto vas a ver los productos de {store.name} acá. Si sos
                el dueño, cargá el primer artículo desde tu panel.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-2 pt-1">
              <a
                href={`https://wa.me/${store.whatsappPhone.replace(/[^\d]/g, '')}?text=${encodeURIComponent(
                  `¡Hola ${store.name}! Vi su catálogo online y quería hacer una consulta.`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="h-10 px-4 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Consultar por WhatsApp</span>
              </a>
              <button
                type="button"
                onClick={onOpenAdmin}
                className="h-10 px-4 rounded-xl border text-xs font-semibold cursor-pointer"
                style={{
                  backgroundColor: 'var(--app-surface-subtle)',
                  borderColor: 'var(--app-border)',
                  color: 'var(--app-ink)',
                }}
              >
                Ir a /admin
              </button>
            </div>
          </div>
        ) : (
          <div
            className="border rounded-2xl p-8 text-center"
            style={{
              backgroundColor: 'var(--app-surface)',
              borderColor: 'var(--app-border)',
            }}
          >
            <div
              className="w-11 h-11 rounded-2xl flex items-center justify-center mx-auto mb-3"
              style={{
                backgroundColor: 'var(--app-surface-subtle)',
                color: 'var(--app-ink-muted)',
              }}
            >
              <Search className="w-5 h-5" />
            </div>
            <p
              className="text-sm font-semibold"
              style={{ color: 'var(--app-ink)' }}
            >
              No encontramos productos
            </p>
            <p
              className="text-xs mt-1"
              style={{ color: 'var(--app-ink-muted)' }}
            >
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
        <footer
          className="pt-5 pb-3 text-center text-[11.5px] space-y-2.5"
          style={{ color: 'var(--app-ink-muted)' }}
        >
          <div>
            <p
              className="font-semibold"
              style={{ color: 'var(--app-ink-secondary)' }}
            >
              {store.name}
            </p>
            <button
              type="button"
              onClick={() => setLocationsOpen(true)}
              className="mt-1 inline-flex items-center justify-center gap-1 underline underline-offset-2 hover:opacity-80 cursor-pointer"
              style={{ color: 'var(--app-ink-muted)' }}
            >
              <MapPin className="w-3 h-3 shrink-0" />
              <span>{locationPillLabel}</span>
            </button>
          </div>

          <div
            className="pt-2.5 border-t flex items-center justify-center gap-2 flex-wrap text-[11px]"
            style={{ borderColor: 'var(--app-border)' }}
          >
            <span>
              Sitio creado por{' '}
              <strong
                className="font-semibold"
                style={{ color: 'var(--app-ink-secondary)' }}
              >
                DM2 Labs
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={onOpenSupport}
              className="inline-flex items-center gap-1 font-semibold underline underline-offset-2 hover:opacity-75 cursor-pointer"
              style={{ color: 'var(--app-ink)' }}
            >
              <LifeBuoy className="w-3 h-3" />
              Reportar un problema
            </button>
          </div>
        </footer>
      </main>

      {/* Floating Bottom Cart Bar with Spring Scale Bounce & Animated Odometer Price */}
      {totalItems > 0 && (
        <div
          className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md z-30 px-4 pb-4 pt-3 pointer-events-none"
          style={{
            background:
              'linear-gradient(to top, var(--app-canvas) 62%, transparent 100%)',
          }}
        >
          <button
            key={cartBumpKey}
            type="button"
            onClick={onOpenCart}
            className="animate-cart-spring pointer-events-auto w-full h-14 px-4 rounded-2xl shadow-xl flex items-center justify-between gap-3 cursor-pointer transition-transform active:scale-[0.985]"
            style={{
              backgroundColor: 'var(--brand-primary)',
              color: 'var(--brand-primary-fg)',
            }}
          >
            <div className="flex items-center gap-2.5">
              <span className="animate-pop-badge min-w-[28px] h-7 px-2 rounded-lg bg-black/15 flex items-center justify-center text-xs font-bold tabular-nums">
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
                  {store.transferDiscountPercent > 0
                    ? 'Estimado transf.'
                    : 'Total'}
                </span>
                <AnimatedPrice
                  value={estimatedCashTotal}
                  className="text-sm font-bold"
                />
              </div>
              <ChevronRight className="w-4 h-4 opacity-85 shrink-0" />
            </div>
          </button>
        </div>
      )}

      {/* Full-Screen Vertical Stories Viewer Modal */}
      <StoriesViewerModal
        stories={activeStories}
        initialIndex={storyStartIndex}
        isOpen={storyViewerOpen}
        store={store}
        onClose={() => setStoryViewerOpen(false)}
        onMarkViewed={handleMarkStoryViewed}
        onAddToCart={onAddToCart}
        onConsultWhatsApp={onConsultWhatsApp}
        onOpenProductDetail={onSelectProduct}
      />

      {/* Interactive Store Locations & Google Maps Sheet */}
      <StoreLocationsSheet
        isOpen={locationsOpen}
        store={store}
        scheduleSummary={scheduleSummary}
        onClose={() => setLocationsOpen(false)}
      />
    </div>
  );
}
