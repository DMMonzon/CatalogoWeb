import { useCallback, useEffect, useMemo, useRef, useState, CSSProperties } from 'react';
import { Check } from 'lucide-react';
import { AdminView } from './components/AdminView';
import { applyPercentAndRounding, RoundingStep } from './components/BulkPriceSheet';
import { CartSheet } from './components/CartSheet';
import { DemoSwitcher } from './components/DemoSwitcher';
import { ProductDetailSheet } from './components/ProductDetailSheet';
import { StorefrontView } from './components/StorefrontView';
import { SupportModal } from './components/SupportModal';
import { WhatsAppPreviewModal } from './components/WhatsAppPreviewModal';
import { INITIAL_DEMO_STORES } from './data/demos';
import {
  CartItem,
  CheckoutForm,
  MonthlyStoreMetrics,
  Product,
  ProductVariant,
  StoreConfig,
  WhatsAppPreviewData,
} from './types';
import { getBrandTokens } from './utils/color';
import { getVariantListPrice } from './utils/format';
import { createEmptyMetrics, getCurrentMonthKey } from './utils/metrics';
import { DEFAULT_WEEKLY_SCHEDULE } from './utils/schedule';
import {
  buildProductInquiryPreview,
  buildWhatsAppOrderPreview,
} from './utils/whatsapp';

const STORAGE_STORES_KEY = 'catalogowa_stores_v1';
const STORAGE_ACTIVE_KEY = 'catalogowa_active_store_v1';
const STORAGE_CARTS_KEY = 'catalogowa_carts_v1';
const STORAGE_METRICS_KEY = 'catalogowa_metrics_v1';

function loadStoredStores(): StoreConfig[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_STORES_KEY);
    if (!raw) return INITIAL_DEMO_STORES;
    const parsed = JSON.parse(raw) as StoreConfig[];
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.map((store) => {
        if (store.weeklySchedule) return store;
        const fallbackDemo = INITIAL_DEMO_STORES.find((d) => d.id === store.id);
        return {
          ...store,
          weeklySchedule:
            fallbackDemo?.weeklySchedule ?? DEFAULT_WEEKLY_SCHEDULE,
        };
      });
    }
    return INITIAL_DEMO_STORES;
  } catch {
    return INITIAL_DEMO_STORES;
  }
}

function loadStoredActiveId(stores: StoreConfig[]): string {
  try {
    const params = new URLSearchParams(window.location.search);
    const storeFromUrl = params.get('store');
    if (storeFromUrl && stores.some((s) => s.id === storeFromUrl)) {
      return storeFromUrl;
    }
    const saved = window.localStorage.getItem(STORAGE_ACTIVE_KEY);
    if (saved && stores.some((s) => s.id === saved)) return saved;
  } catch {
    // ignore storage read errors
  }
  return stores[0].id;
}

function loadStoredCarts(): Record<string, CartItem[]> {
  try {
    const raw = window.localStorage.getItem(STORAGE_CARTS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, CartItem[]>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function loadStoredMetrics(): Record<string, MonthlyStoreMetrics> {
  try {
    const raw = window.localStorage.getItem(STORAGE_METRICS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, MonthlyStoreMetrics>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

const DEFAULT_CHECKOUT: CheckoutForm = {
  paymentMethod: 'cash_transfer',
  deliveryMethod: 'pickup',
  customerName: '',
  address: '',
  notes: '',
};

export default function App() {
  const [stores, setStores] = useState<StoreConfig[]>(() => loadStoredStores());
  const [activeStoreId, setActiveStoreId] = useState<string>(() =>
    loadStoredActiveId(loadStoredStores())
  );
  const [cartsByStore, setCartsByStore] = useState<Record<string, CartItem[]>>(
    () => loadStoredCarts()
  );
  const [metricsByKey, setMetricsByKey] = useState<
    Record<string, MonthlyStoreMetrics>
  >(() => loadStoredMetrics());
  const lastTrackedVisitRef = useRef<string | null>(null);

  const [view, setView] = useState<'storefront' | 'admin'>(() =>
    window.location.pathname === '/admin' ? 'admin' : 'storefront'
  );
  const [adminUnlocked, setAdminUnlocked] = useState(false);

  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [cartBumpKey, setCartBumpKey] = useState(0);
  const [checkoutForm, setCheckoutForm] = useState<CheckoutForm>(DEFAULT_CHECKOUT);
  const [waPreview, setWaPreview] = useState<WhatsAppPreviewData | null>(null);
  const [supportOpen, setSupportOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const interval = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(interval);
  }, []);

  const activeStore = useMemo(
    () => stores.find((s) => s.id === activeStoreId) ?? stores[0],
    [stores, activeStoreId]
  );

  const activeCart = cartsByStore[activeStore.id] ?? [];

  const selectedProduct = useMemo(
    () =>
      selectedProductId
        ? activeStore.products.find((p) => p.id === selectedProductId) ?? null
        : null,
    [activeStore.products, selectedProductId]
  );

  // Persist to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_STORES_KEY, JSON.stringify(stores));
    } catch {
      // ignore quota errors
    }
  }, [stores]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_ACTIVE_KEY, activeStoreId);
    } catch {
      // ignore
    }
  }, [activeStoreId]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_CARTS_KEY,
        JSON.stringify(cartsByStore)
      );
    } catch {
      // ignore
    }
  }, [cartsByStore]);

  const currentMonthKey = getCurrentMonthKey(now);
  const activeMetricsKey = `${activeStore.id}::${currentMonthKey}`;
  const activeMetrics =
    metricsByKey[activeMetricsKey] ?? createEmptyMetrics(currentMonthKey);

  const incrementMetric = useCallback(
    (
      storeId: string,
      field: 'visits' | 'whatsappOrders' | 'restockRequests'
    ) => {
      const mKey = getCurrentMonthKey();
      const key = `${storeId}::${mKey}`;
      setMetricsByKey((prev) => {
        const current = prev[key] ?? createEmptyMetrics(mKey);
        return {
          ...prev,
          [key]: {
            ...current,
            [field]: current[field] + 1,
          },
        };
      });
    },
    []
  );

  // Track real storefront visit per active store session
  useEffect(() => {
    if (view !== 'storefront') return;
    if (lastTrackedVisitRef.current === activeMetricsKey) return;
    lastTrackedVisitRef.current = activeMetricsKey;
    incrementMetric(activeStore.id, 'visits');
  }, [view, activeMetricsKey, activeStore.id, incrementMetric]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_METRICS_KEY,
        JSON.stringify(metricsByKey)
      );
    } catch {
      // ignore
    }
  }, [metricsByKey]);

  // Browser back/forward sync for /admin
  useEffect(() => {
    const onPopState = () => {
      setView(window.location.pathname === '/admin' ? 'admin' : 'storefront');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigateTo = useCallback((nextView: 'storefront' | 'admin') => {
    setView(nextView);
    const targetPath = nextView === 'admin' ? '/admin' : '/';
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 2200);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const brandTokens = useMemo(
    () => getBrandTokens(activeStore.primaryColor),
    [activeStore.primaryColor]
  );

  const brandStyle = useMemo(
    () =>
      ({
        '--brand-primary': brandTokens.primary,
        '--brand-primary-fg': brandTokens.foreground,
        '--brand-primary-soft': brandTokens.soft,
        '--brand-primary-border': brandTokens.border,
      }) as CSSProperties,
    [brandTokens]
  );

  // Cart handlers
  const handleAddToCart = useCallback(
    (product: Product, variant: ProductVariant | undefined, quantity: number) => {
      const key = `${product.id}::${variant?.id ?? 'base'}`;
      const unitListPrice = getVariantListPrice(product, variant);

      setCartsByStore((prev) => {
        const current = prev[activeStore.id] ?? [];
        const existing = current.find((item) => item.key === key);
        const updated = existing
          ? current.map((item) =>
              item.key === key
                ? { ...item, quantity: item.quantity + quantity, unitListPrice }
                : item
            )
          : [
              ...current,
              {
                key,
                productId: product.id,
                variantId: variant?.id,
                variantLabel: variant?.label,
                title: product.title,
                imageUrl: product.imageUrl,
                visualPreset: product.visualPreset,
                unit: product.unit,
                priceMode: product.priceMode,
                unitListPrice,
                quantity,
              },
            ];
        return { ...prev, [activeStore.id]: updated };
      });

      setCartBumpKey((k) => k + 1);
      showToast(
        variant
          ? `Sumado: ${product.title} (${variant.label})`
          : `Sumado al pedido: ${product.title}`
      );
    },
    [activeStore.id, showToast]
  );

  const handleQuickAdd = useCallback(
    (product: Product) => {
      handleAddToCart(product, undefined, 1);
    },
    [handleAddToCart]
  );

  const handleUpdateCartQty = useCallback(
    (key: string, delta: number) => {
      setCartsByStore((prev) => {
        const current = prev[activeStore.id] ?? [];
        const updated = current
          .map((item) =>
            item.key === key
              ? { ...item, quantity: item.quantity + delta }
              : item
          )
          .filter((item) => item.quantity > 0);
        return { ...prev, [activeStore.id]: updated };
      });
    },
    [activeStore.id]
  );

  const handleRemoveCartItem = useCallback(
    (key: string) => {
      setCartsByStore((prev) => ({
        ...prev,
        [activeStore.id]: (prev[activeStore.id] ?? []).filter(
          (item) => item.key !== key
        ),
      }));
    },
    [activeStore.id]
  );

  const handleClearCart = useCallback(() => {
    setCartsByStore((prev) => ({ ...prev, [activeStore.id]: [] }));
    showToast('Pedido vaciado');
  }, [activeStore.id, showToast]);

  const handleConsultWhatsApp = useCallback(
    (
      product: Product,
      variant: ProductVariant | undefined,
      type: 'consult' | 'restock'
    ) => {
      const preview = buildProductInquiryPreview(
        activeStore,
        product,
        variant,
        type
      );
      incrementMetric(
        activeStore.id,
        type === 'restock' ? 'restockRequests' : 'whatsappOrders'
      );
      setSelectedProductId(null);
      setWaPreview(preview);
    },
    [activeStore, incrementMetric]
  );

  const handleQuickRestockAlert = useCallback(
    (product: Product) => {
      handleConsultWhatsApp(product, undefined, 'restock');
    },
    [handleConsultWhatsApp]
  );

  const handleSubmitOrder = useCallback(() => {
    const preview = buildWhatsAppOrderPreview(
      activeStore,
      activeCart,
      checkoutForm
    );
    incrementMetric(activeStore.id, 'whatsappOrders');
    setWaPreview(preview);
  }, [activeStore, activeCart, checkoutForm, incrementMetric]);

  // Admin handlers
  const handleUpdateStore = useCallback(
    (patch: Partial<StoreConfig>) => {
      setStores((prev) =>
        prev.map((s) => (s.id === activeStore.id ? { ...s, ...patch } : s))
      );
    },
    [activeStore.id]
  );

  const handleToggleStock = useCallback(
    (productId: string) => {
      setStores((prev) =>
        prev.map((s) =>
          s.id === activeStore.id
            ? {
                ...s,
                products: s.products.map((p) =>
                  p.id === productId ? { ...p, inStock: !p.inStock } : p
                ),
              }
            : s
        )
      );
      showToast('Stock actualizado');
    },
    [activeStore.id, showToast]
  );

  const handleUpdateInlinePrice = useCallback(
    (productId: string, newListPrice: number) => {
      setStores((prev) =>
        prev.map((s) =>
          s.id === activeStore.id
            ? {
                ...s,
                products: s.products.map((p) => {
                  if (p.id !== productId) return p;
                  const hasOverrides = p.variants.some(
                    (v) => typeof v.priceOverride === 'number' && v.priceOverride > 0
                  );
                  if (!hasOverrides) {
                    return { ...p, listPrice: newListPrice };
                  }
                  const baseRef = Math.min(
                    ...p.variants
                      .map((v) => v.priceOverride)
                      .filter((val): val is number => typeof val === 'number' && val > 0)
                  );
                  const ratio = baseRef > 0 ? newListPrice / baseRef : 1;
                  return {
                    ...p,
                    listPrice: newListPrice,
                    variants: p.variants.map((v) =>
                      typeof v.priceOverride === 'number' && v.priceOverride > 0
                        ? { ...v, priceOverride: Math.round(v.priceOverride * ratio) }
                        : v
                    ),
                  };
                }),
              }
            : s
        )
      );
      showToast('Precio actualizado en vivo');
    },
    [activeStore.id, showToast]
  );

  const handleBulkAdjustPrices = useCallback(
    (category: string, percent: number, roundTo: RoundingStep) => {
      let updatedCount = 0;
      setStores((prev) =>
        prev.map((s) => {
          if (s.id !== activeStore.id) return s;
          return {
            ...s,
            products: s.products.map((p) => {
              if (p.priceMode === 'consult') return p;
              if (category !== 'Todas' && p.category !== category) return p;
              updatedCount += 1;
              return {
                ...p,
                listPrice: applyPercentAndRounding(p.listPrice, percent, roundTo),
                variants: p.variants.map((v) =>
                  typeof v.priceOverride === 'number' && v.priceOverride > 0
                    ? {
                        ...v,
                        priceOverride: applyPercentAndRounding(
                          v.priceOverride,
                          percent,
                          roundTo
                        ),
                      }
                    : v
                ),
              };
            }),
          };
        })
      );
      const sign = percent > 0 ? `+${percent}%` : `${percent}%`;
      showToast(
        `Ajuste ${sign} aplicado${updatedCount > 0 ? ` a ${updatedCount} productos` : ''}`
      );
    },
    [activeStore.id, showToast]
  );

  const handleSaveProduct = useCallback(
    (savedProduct: Product) => {
      setStores((prev) =>
        prev.map((s) => {
          if (s.id !== activeStore.id) return s;
          const exists = s.products.some((p) => p.id === savedProduct.id);
          const nextProducts = exists
            ? s.products.map((p) =>
                p.id === savedProduct.id ? savedProduct : p
              )
            : [savedProduct, ...s.products];
          const nextCategories = s.categories.includes(savedProduct.category)
            ? s.categories
            : [...s.categories, savedProduct.category];
          return {
            ...s,
            categories: nextCategories,
            products: nextProducts,
          };
        })
      );
      showToast('Producto guardado en el catálogo');
    },
    [activeStore.id, showToast]
  );

  const handleDeleteProduct = useCallback(
    (productId: string) => {
      setStores((prev) =>
        prev.map((s) =>
          s.id === activeStore.id
            ? {
                ...s,
                products: s.products.filter((p) => p.id !== productId),
              }
            : s
        )
      );
      showToast('Producto eliminado');
    },
    [activeStore.id, showToast]
  );

  const handleResetDemos = useCallback(() => {
    setStores(INITIAL_DEMO_STORES);
    setCartsByStore({});
    setCheckoutForm(DEFAULT_CHECKOUT);
    try {
      window.localStorage.removeItem(STORAGE_STORES_KEY);
      window.localStorage.removeItem(STORAGE_CARTS_KEY);
    } catch {
      // ignore
    }
    showToast('Demos restaurados a valores originales');
  }, [showToast]);

  const handleSelectDemo = useCallback(
    (storeId: string) => {
      setActiveStoreId(storeId);
      setSelectedProductId(null);
      setCartOpen(false);
      const next = stores.find((s) => s.id === storeId);
      if (next) {
        showToast(`Rubro activo: ${next.name}`);
      }
    },
    [stores, showToast]
  );

  return (
    <div
      style={brandStyle}
      className="min-h-screen w-full bg-[#ECEEF1] flex justify-center"
    >
      {/* Mobile-First Centered White-Label Shell */}
      <div className="w-full max-w-md min-h-screen bg-[#F8F9FA] shadow-2xl relative flex flex-col">
        {/* Discrete Multi-Rubro Demo Switcher */}
        <DemoSwitcher
          stores={stores}
          activeStoreId={activeStore.id}
          onSelectStore={handleSelectDemo}
        />

        {view === 'storefront' ? (
          <StorefrontView
            key={activeStore.id}
            store={activeStore}
            now={now}
            cartItems={activeCart}
            cartBumpKey={cartBumpKey}
            onOpenAdmin={() => navigateTo('admin')}
            onSelectProduct={(product) => setSelectedProductId(product.id)}
            onQuickAdd={handleQuickAdd}
            onQuickRestockAlert={handleQuickRestockAlert}
            onOpenCart={() => setCartOpen(true)}
            onOpenSupport={() => setSupportOpen(true)}
          />
        ) : (
          <AdminView
            store={activeStore}
            now={now}
            metrics={activeMetrics}
            isUnlocked={adminUnlocked}
            onUnlock={() => setAdminUnlocked(true)}
            onBackToStorefront={() => navigateTo('storefront')}
            onUpdateStore={handleUpdateStore}
            onToggleStock={handleToggleStock}
            onUpdateInlinePrice={handleUpdateInlinePrice}
            onBulkAdjustPrices={handleBulkAdjustPrices}
            onSaveProduct={handleSaveProduct}
            onDeleteProduct={handleDeleteProduct}
            onResetDemos={handleResetDemos}
            onOpenSupport={() => setSupportOpen(true)}
            onNotify={showToast}
          />
        )}

        {/* Product Detail Bottom Sheet */}
        <ProductDetailSheet
          product={selectedProduct}
          store={activeStore}
          onClose={() => setSelectedProductId(null)}
          onAddToCart={handleAddToCart}
          onConsultWhatsApp={handleConsultWhatsApp}
          onNotify={showToast}
        />

        {/* Cart & Checkout Bottom Sheet */}
        <CartSheet
          isOpen={cartOpen}
          store={activeStore}
          items={activeCart}
          checkoutForm={checkoutForm}
          onChangeForm={(patch) =>
            setCheckoutForm((prev) => ({ ...prev, ...patch }))
          }
          onUpdateQty={handleUpdateCartQty}
          onRemoveItem={handleRemoveCartItem}
          onClearCart={handleClearCart}
          onClose={() => setCartOpen(false)}
          onSubmitOrder={handleSubmitOrder}
        />

        {/* WhatsApp Formatted Message Preview Modal */}
        <WhatsAppPreviewModal
          preview={waPreview}
          onClose={() => setWaPreview(null)}
          onNotify={showToast}
        />

        {/* DM2 Labs Technical Support Modal */}
        <SupportModal
          isOpen={supportOpen}
          store={activeStore}
          currentView={view}
          onClose={() => setSupportOpen(false)}
          onNotify={showToast}
        />

        {/* Crisp Feedback Toast */}
        {toastMessage && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-20 left-1/2 -translate-x-1/2 z-[70] max-w-[calc(100%-2rem)] bg-[#111827] text-white text-xs font-medium px-3.5 py-2.5 rounded-xl shadow-lg flex items-center gap-2 animate-fade-in"
          >
            <Check className="w-3.5 h-3.5 text-[#4ADE80] shrink-0" />
            <span className="truncate">{toastMessage}</span>
          </div>
        )}
      </div>
    </div>
  );
}
