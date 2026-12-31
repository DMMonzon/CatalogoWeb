import { useCallback, useEffect, useMemo, useRef, useState, CSSProperties } from 'react';
import { ArrowLeft, Check, ShieldAlert } from 'lucide-react';
import { AdminView } from './components/AdminView';
import { applyPercentAndRounding, RoundingStep } from './components/BulkPriceSheet';
import { CartSheet } from './components/CartSheet';
import { DemoSwitcher } from './components/DemoSwitcher';
import { ProductDetailSheet } from './components/ProductDetailSheet';
import { RoleLoginView } from './components/RoleLoginView';
import { StorefrontView } from './components/StorefrontView';
import { SuperAdminView } from './components/superadmin/SuperAdminView';
import { SupportModal } from './components/SupportModal';
import {
  SuspendedAdminView,
  SuspendedStorefrontView,
} from './components/SuspendedViews';
import { WhatsAppPreviewModal } from './components/WhatsAppPreviewModal';
import {
  buildFallbackSaasMeta,
  DEFAULT_SAAS_BY_STORE_ID,
  EXTRA_SUPERADMIN_STORES,
  getStoreSaas,
  INITIAL_INBOX_THREADS,
  INITIAL_PLATFORM_STORES,
  PLAN_PRICES,
  PLAN_PRODUCT_LIMITS,
} from './data/superadmin';
import {
  AccountStatus,
  CartItem,
  CheckoutForm,
  InboxTag,
  InboxThread,
  MonthlyStoreMetrics,
  Product,
  ProductVariant,
  SimulatedPlan,
  StoreActionStats,
  StoreConfig,
  StoreSaasMeta,
  WhatsAppPreviewData,
} from './types';
import { ATMOSPHERE_THEMES, getBrandTokens } from './utils/color';
import { formatVariantDisplay, getVariantListPrice } from './utils/format';
import { createEmptyMetrics, getCurrentMonthKey } from './utils/metrics';
import { DEFAULT_WEEKLY_SCHEDULE } from './utils/schedule';
import {
  buildProductInquiryPreview,
  buildWhatsAppOrderPreview,
} from './utils/whatsapp';

const STORAGE_STORES_KEY = 'catalogowa_stores_v1';
const STORAGE_SA_SEEDED_KEY = 'catalogowa_sa_seeded_v1';
const STORAGE_INBOX_KEY = 'catalogowa_sa_inbox_v1';
const STORAGE_ACTIVE_KEY = 'catalogowa_active_store_v1';
const STORAGE_CARTS_KEY = 'catalogowa_carts_v1';
const STORAGE_METRICS_KEY = 'catalogowa_metrics_v1';

type AppView = 'login' | 'storefront' | 'admin' | 'superadmin';

function resolveViewFromPath(pathname: string, search = ''): AppView {
  if (pathname === '/superadmin') return 'superadmin';
  if (pathname === '/admin') return 'admin';
  if (pathname === '/catalogo') return 'storefront';
  const params = new URLSearchParams(search);
  if (params.get('store')) return 'storefront';
  return 'login';
}

function triggerHapticTap() {
  try {
    if (
      typeof navigator !== 'undefined' &&
      typeof navigator.vibrate === 'function'
    ) {
      navigator.vibrate(15);
    }
  } catch {
    // ignore unsupported browsers
  }
}

function loadStoredStores(): StoreConfig[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_STORES_KEY);
    if (!raw) {
      window.localStorage.setItem(STORAGE_SA_SEEDED_KEY, '1');
      return INITIAL_PLATFORM_STORES;
    }
    const parsed = JSON.parse(raw) as StoreConfig[];
    if (Array.isArray(parsed) && parsed.length > 0) {
      const migrated = parsed.map((store) => {
        const fallbackDemo = INITIAL_PLATFORM_STORES.find(
          (d) => d.id === store.id
        );
        const migratedProducts = (store.products ?? []).map((p) => {
          const demoProduct = fallbackDemo?.products.find(
            (dp) => dp.id === p.id
          );
          let nextProduct = p;
          if (
            (!nextProduct.images || nextProduct.images.length === 0) &&
            demoProduct?.images &&
            demoProduct.images.length > 0 &&
            nextProduct.imageUrl === demoProduct.imageUrl
          ) {
            nextProduct = { ...nextProduct, images: demoProduct.images };
          }
          if (!nextProduct.variantGroupName && demoProduct?.variantGroupName) {
            nextProduct = {
              ...nextProduct,
              variantGroupName: demoProduct.variantGroupName,
            };
          }
          return nextProduct;
        });

        const migratedBranches =
          Array.isArray(store.branches) && store.branches.length > 0
            ? store.branches
            : fallbackDemo?.branches ?? [
                {
                  id: `${store.id}-b1`,
                  name: 'Casa Central',
                  address: store.address || 'Dirección del local',
                  scheduleNote: store.scheduleHint,
                },
              ];

        const saasFallback =
          DEFAULT_SAAS_BY_STORE_ID[store.id] ??
          fallbackDemo?.saas ??
          buildFallbackSaasMeta(store);

        return {
          ...store,
          weeklySchedule:
            store.weeklySchedule ??
            fallbackDemo?.weeklySchedule ??
            DEFAULT_WEEKLY_SCHEDULE,
          heroCoverUrl:
            store.heroCoverUrl !== undefined
              ? store.heroCoverUrl
              : fallbackDemo?.heroCoverUrl,
          atmosphere:
            store.atmosphere ?? fallbackDemo?.atmosphere ?? 'minimal',
          defaultViewMode:
            store.defaultViewMode ??
            fallbackDemo?.defaultViewMode ??
            'editorial',
          branches: migratedBranches,
          address: migratedBranches[0]?.address ?? store.address,
          restockAlertEnabled:
            store.restockAlertEnabled !== undefined
              ? store.restockAlertEnabled
              : true,
          products: migratedProducts,
          saas: store.saas
            ? {
                ...saasFallback,
                ...store.saas,
                actionStats: {
                  ...saasFallback.actionStats,
                  ...(store.saas.actionStats ?? {}),
                },
                dailyStats:
                  Array.isArray(store.saas.dailyStats) &&
                  store.saas.dailyStats.length > 0
                    ? store.saas.dailyStats
                    : saasFallback.dailyStats,
              }
            : saasFallback,
        };
      });

      const alreadySeeded = window.localStorage.getItem(STORAGE_SA_SEEDED_KEY);
      if (!alreadySeeded) {
        const missingExtras = EXTRA_SUPERADMIN_STORES.filter(
          (extra) => !migrated.some((s) => s.id === extra.id)
        );
        window.localStorage.setItem(STORAGE_SA_SEEDED_KEY, '1');
        return [...migrated, ...missingExtras];
      }

      return migrated;
    }
    return INITIAL_PLATFORM_STORES;
  } catch {
    return INITIAL_PLATFORM_STORES;
  }
}

function loadStoredInbox(): InboxThread[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_INBOX_KEY);
    if (!raw) return INITIAL_INBOX_THREADS;
    const parsed = JSON.parse(raw) as InboxThread[];
    return Array.isArray(parsed) && parsed.length > 0
      ? parsed
      : INITIAL_INBOX_THREADS;
  } catch {
    return INITIAL_INBOX_THREADS;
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
  const [inboxThreads, setInboxThreads] = useState<InboxThread[]>(() =>
    loadStoredInbox()
  );
  const lastTrackedVisitRef = useRef<string | null>(null);

  const [view, setView] = useState<AppView>(() =>
    resolveViewFromPath(window.location.pathname, window.location.search)
  );
  const [adminUnlocked, setAdminUnlocked] = useState(false);
  const [impersonatingStoreId, setImpersonatingStoreId] = useState<
    string | null
  >(null);
  const [superAdminOverrideSuspended, setSuperAdminOverrideSuspended] =
    useState(false);

  const activeStore = useMemo(
    () => stores.find((s) => s.id === activeStoreId) ?? stores[0],
    [stores, activeStoreId]
  );
  const activeSaas = useMemo(() => getStoreSaas(activeStore), [activeStore]);

  const [simulatedPlan, setSimulatedPlan] = useState<SimulatedPlan>(
    () => getStoreSaas(loadStoredStores()[0]).plan
  );

  // Sync admin plan simulator when switching store or when SuperAdmin changes plan
  useEffect(() => {
    setSimulatedPlan(activeSaas.plan);
  }, [activeStore.id, activeSaas.plan]);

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
      window.localStorage.setItem(
        STORAGE_INBOX_KEY,
        JSON.stringify(inboxThreads)
      );
    } catch {
      // ignore
    }
  }, [inboxThreads]);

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

  // Track real storefront visit per active store session (only when active)
  useEffect(() => {
    if (view !== 'storefront') return;
    if (activeSaas.status === 'suspended') return;
    if (lastTrackedVisitRef.current === activeMetricsKey) return;
    lastTrackedVisitRef.current = activeMetricsKey;
    incrementMetric(activeStore.id, 'visits');
  }, [
    view,
    activeMetricsKey,
    activeStore.id,
    activeSaas.status,
    incrementMetric,
  ]);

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

  // Browser back/forward sync for /login, /catalogo, /admin and /superadmin
  useEffect(() => {
    const onPopState = () => {
      setView(
        resolveViewFromPath(window.location.pathname, window.location.search)
      );
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigateTo = useCallback((nextView: AppView) => {
    setView(nextView);
    const targetPath =
      nextView === 'superadmin'
        ? '/superadmin'
        : nextView === 'admin'
          ? '/admin'
          : nextView === 'storefront'
            ? '/catalogo'
            : '/';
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
    const timer = window.setTimeout(() => setToastMessage(null), 2400);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const atmosphereTheme = useMemo(
    () => ATMOSPHERE_THEMES[activeStore.atmosphere ?? 'minimal'],
    [activeStore.atmosphere]
  );

  const brandTokens = useMemo(
    () =>
      getBrandTokens(
        activeStore.primaryColor,
        activeStore.atmosphere ?? 'minimal'
      ),
    [activeStore.primaryColor, activeStore.atmosphere]
  );

  const brandStyle = useMemo(
    () =>
      ({
        '--brand-primary': brandTokens.primary,
        '--brand-primary-fg': brandTokens.foreground,
        '--brand-primary-soft': brandTokens.soft,
        '--brand-primary-border': brandTokens.border,
        '--app-outer': atmosphereTheme.outerBg,
        '--app-canvas': atmosphereTheme.canvasBg,
        '--app-surface': atmosphereTheme.surfaceBg,
        '--app-surface-subtle': atmosphereTheme.surfaceSubtleBg,
        '--app-border': atmosphereTheme.border,
        '--app-border-strong': atmosphereTheme.borderStrong,
        '--app-ink': atmosphereTheme.ink,
        '--app-ink-secondary': atmosphereTheme.inkSecondary,
        '--app-ink-muted': atmosphereTheme.inkMuted,
        '--app-hero-fade': atmosphereTheme.heroFadeHex,
      }) as CSSProperties,
    [brandTokens, atmosphereTheme]
  );

  // Cart handlers
  const handleAddToCart = useCallback(
    (product: Product, variant: ProductVariant | undefined, quantity: number) => {
      const key = `${product.id}::${variant?.id ?? 'base'}`;
      const unitListPrice = getVariantListPrice(product, variant);
      const variantGroupName = variant ? product.variantGroupName : undefined;

      setCartsByStore((prev) => {
        const current = prev[activeStore.id] ?? [];
        const existing = current.find((item) => item.key === key);
        const updated = existing
          ? current.map((item) =>
              item.key === key
                ? {
                    ...item,
                    quantity: item.quantity + quantity,
                    unitListPrice,
                    variantGroupName,
                    variantLabel: variant?.label,
                  }
                : item
            )
          : [
              ...current,
              {
                key,
                productId: product.id,
                variantId: variant?.id,
                variantGroupName,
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
      triggerHapticTap();
      const variantSummary = variant
        ? formatVariantDisplay(variantGroupName, variant.label)
        : '';
      showToast(
        variantSummary
          ? `Sumado: ${product.title} (${variantSummary})`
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
      if (delta > 0) {
        setCartBumpKey((k) => k + 1);
        triggerHapticTap();
      }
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
        prev.map((s) => {
          if (s.id !== activeStore.id) return s;
          const next = { ...s, ...patch };
          if (patch.branches && patch.branches.length > 0) {
            next.address = patch.branches[0].address;
          }
          return next;
        })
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

  const handleTrackAction = useCallback(
    (action: keyof StoreActionStats) => {
      setStores((prev) =>
        prev.map((s) => {
          if (s.id !== activeStore.id) return s;
          const currentSaas = getStoreSaas(s);
          return {
            ...s,
            saas: {
              ...currentSaas,
              lastAdminAccess: new Date().toISOString(),
              actionStats: {
                ...currentSaas.actionStats,
                [action]: (currentSaas.actionStats[action] ?? 0) + 1,
              },
            },
          };
        })
      );
    },
    [activeStore.id]
  );

  const handleBulkAdjustPrices = useCallback(
    (category: string, percent: number, roundTo: RoundingStep) => {
      let updatedCount = 0;
      setStores((prev) =>
        prev.map((s) => {
          if (s.id !== activeStore.id) return s;
          const currentSaas = getStoreSaas(s);
          return {
            ...s,
            saas: {
              ...currentSaas,
              lastAdminAccess: new Date().toISOString(),
              actionStats: {
                ...currentSaas.actionStats,
                bulkAdjustments: currentSaas.actionStats.bulkAdjustments + 1,
              },
            },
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

  const handleAddCategory = useCallback(
    (name: string) => {
      const clean = name.trim();
      if (!clean) return;
      setStores((prev) =>
        prev.map((s) => {
          if (s.id !== activeStore.id) return s;
          if (
            s.categories.some((c) => c.toLowerCase() === clean.toLowerCase())
          ) {
            return s;
          }
          return { ...s, categories: [...s.categories, clean] };
        })
      );
      showToast(`Categoría "${clean}" creada`);
    },
    [activeStore.id, showToast]
  );

  const handleRenameCategory = useCallback(
    (oldName: string, newName: string) => {
      const clean = newName.trim();
      if (!clean || clean === oldName) return;
      setStores((prev) =>
        prev.map((s) => {
          if (s.id !== activeStore.id) return s;
          const nextCategories = Array.from(
            new Set(
              s.categories.map((c) => (c === oldName ? clean : c))
            )
          );
          if (!nextCategories.includes(clean)) {
            nextCategories.push(clean);
          }
          const nextProducts = s.products.map((p) =>
            p.category === oldName ? { ...p, category: clean } : p
          );
          return {
            ...s,
            categories: nextCategories,
            products: nextProducts,
          };
        })
      );
      showToast(`Categoría renombrada a "${clean}"`);
    },
    [activeStore.id, showToast]
  );

  const handleDeleteCategory = useCallback(
    (name: string) => {
      setStores((prev) =>
        prev.map((s) => {
          if (s.id !== activeStore.id) return s;
          const remaining = s.categories.filter((c) => c !== name);
          const fallbackCat = remaining[0] ?? 'General';
          const nextCategories =
            remaining.length > 0 ? remaining : [fallbackCat];
          const nextProducts = s.products.map((p) =>
            p.category === name ? { ...p, category: fallbackCat } : p
          );
          return {
            ...s,
            categories: nextCategories,
            products: nextProducts,
          };
        })
      );
      showToast(`Categoría "${name}" eliminada`);
    },
    [activeStore.id, showToast]
  );

  const handleResetDemos = useCallback(() => {
    setStores(INITIAL_PLATFORM_STORES);
    setInboxThreads(INITIAL_INBOX_THREADS);
    setCartsByStore({});
    setCheckoutForm(DEFAULT_CHECKOUT);
    setImpersonatingStoreId(null);
    setSuperAdminOverrideSuspended(false);
    try {
      window.localStorage.removeItem(STORAGE_STORES_KEY);
      window.localStorage.removeItem(STORAGE_CARTS_KEY);
      window.localStorage.removeItem(STORAGE_INBOX_KEY);
      window.localStorage.setItem(STORAGE_SA_SEEDED_KEY, '1');
    } catch {
      // ignore
    }
    showToast('Demos y datos restaurados a valores originales');
  }, [showToast]);

  const handleSelectDemo = useCallback(
    (storeId: string) => {
      setActiveStoreId(storeId);
      setSelectedProductId(null);
      setCartOpen(false);
      setSuperAdminOverrideSuspended(false);
      const next = stores.find((s) => s.id === storeId);
      if (next) {
        showToast(`Comercio activo: ${next.name}`);
      }
    },
    [stores, showToast]
  );

  // SuperAdmin Handlers
  const handleCreateStore = useCallback(
    (newStore: StoreConfig) => {
      setStores((prev) => [newStore, ...prev]);
      showToast(`Comercio "${newStore.name}" creado y activado`);
    },
    [showToast]
  );

  const handleUpdateStoreSaas = useCallback(
    (storeId: string, patch: Partial<StoreSaasMeta>) => {
      setStores((prev) =>
        prev.map((s) => {
          if (s.id !== storeId) return s;
          const currentSaas = getStoreSaas(s);
          return {
            ...s,
            saas: {
              ...currentSaas,
              ...patch,
            },
          };
        })
      );
      showToast('Datos de suscripción actualizados');
    },
    [showToast]
  );

  const handleToggleStoreStatus = useCallback(
    (storeId: string, nextStatus: AccountStatus) => {
      const target = stores.find((s) => s.id === storeId);
      setStores((prev) =>
        prev.map((s) => {
          if (s.id !== storeId) return s;
          const currentSaas = getStoreSaas(s);
          return {
            ...s,
            saas: {
              ...currentSaas,
              status: nextStatus,
            },
          };
        })
      );
      showToast(
        nextStatus === 'suspended'
          ? `${target?.name ?? 'Comercio'} suspendido`
          : `${target?.name ?? 'Comercio'} reactivado`
      );
    },
    [stores, showToast]
  );

  const handleDeleteStore = useCallback(
    (storeId: string) => {
      setStores((prev) => {
        if (prev.length <= 1) return prev;
        const next = prev.filter((s) => s.id !== storeId);
        if (activeStoreId === storeId && next[0]) {
          setActiveStoreId(next[0].id);
        }
        return next;
      });
      showToast('Comercio eliminado de la plataforma');
    },
    [activeStoreId, showToast]
  );

  const handleImpersonateStore = useCallback(
    (storeId: string) => {
      setActiveStoreId(storeId);
      setImpersonatingStoreId(storeId);
      setAdminUnlocked(true);
      setSuperAdminOverrideSuspended(false);
      setSelectedProductId(null);
      setCartOpen(false);
      navigateTo('admin');
      const target = stores.find((s) => s.id === storeId);
      if (target) {
        showToast(`Ingresaste al /admin de ${target.name}`);
      }
    },
    [stores, navigateTo, showToast]
  );

  const handleReturnToSuperAdmin = useCallback(() => {
    setImpersonatingStoreId(null);
    setSuperAdminOverrideSuspended(false);
    navigateTo('superadmin');
  }, [navigateTo]);

  // Live SuperAdmin Inbox Handlers
  const handleMarkThreadRead = useCallback((threadId: string) => {
    setInboxThreads((prev) =>
      prev.map((t) => (t.id === threadId && t.unread ? { ...t, unread: false } : t))
    );
  }, []);

  const handleReplyThread = useCallback(
    (threadId: string, text: string) => {
      const nowIso = new Date().toISOString();
      setInboxThreads((prev) =>
        prev.map((t) =>
          t.id === threadId
            ? {
                ...t,
                unread: false,
                updatedAt: nowIso,
                messages: [
                  ...t.messages,
                  {
                    id: `m-${Date.now()}`,
                    sender: 'superadmin',
                    senderName: 'DM2 Labs',
                    text,
                    timestamp: nowIso,
                  },
                ],
              }
            : t
        )
      );
      showToast('Respuesta enviada al comercio');
    },
    [showToast]
  );

  const handleToggleResolved = useCallback((threadId: string) => {
    setInboxThreads((prev) =>
      prev.map((t) =>
        t.id === threadId ? { ...t, resolved: !t.resolved } : t
      )
    );
  }, []);

  const handleApproveUpgrade = useCallback(
    (storeId: string, threadId: string) => {
      const target = stores.find((s) => s.id === storeId);
      const nowIso = new Date().toISOString();

      setStores((prev) =>
        prev.map((s) => {
          if (s.id !== storeId) return s;
          const currentSaas = getStoreSaas(s);
          return {
            ...s,
            saas: {
              ...currentSaas,
              plan: 'premium',
              monthlyPrice: PLAN_PRICES.premium,
              productLimit: PLAN_PRODUCT_LIMITS.premium,
              paymentStatus: 'up_to_date',
              status: 'active',
            },
          };
        })
      );

      setInboxThreads((prev) =>
        prev.map((t) =>
          t.id === threadId
            ? {
                ...t,
                unread: false,
                resolved: true,
                updatedAt: nowIso,
                messages: [
                  ...t.messages,
                  {
                    id: `m-upgrade-${Date.now()}`,
                    sender: 'superadmin',
                    senderName: 'DM2 Labs',
                    text: `¡Listo! Ya aprobamos el upgrade a Plan Premium para ${
                      target?.name ?? 'tu comercio'
                    }. Todas las funciones PRO (Placas 9:16, Ajuste masivo %, Lista PDF y Vidriera 24/7) quedaron habilitadas al instante en tu panel /admin.`,
                    timestamp: nowIso,
                  },
                ],
              }
            : t
        )
      );

      showToast(
        `${target?.name ?? 'Comercio'} actualizado a Plan Premium al instante`
      );
    },
    [stores, showToast]
  );

  const handlePushUpgradeRequest = useCallback(
    (featureTitle: string) => {
      const nowIso = new Date().toISOString();
      const saas = getStoreSaas(activeStore);
      const newThread: InboxThread = {
        id: `thread-upgrade-${Date.now()}`,
        storeId: activeStore.id,
        storeName: activeStore.name,
        tag: 'Pedido de Upgrade a Premium',
        subject: `Solicitud Plan Premium — ${featureTitle}`,
        unread: true,
        updatedAt: nowIso,
        messages: [
          {
            id: `m-${Date.now()}`,
            sender: 'merchant',
            senderName: `${saas.ownerName || activeStore.name} (${activeStore.name})`,
            text: `Hola DM2 Labs! Desde el panel /admin toqué "Activar Plan Premium" porque quiero habilitar "${featureTitle}" en el catálogo de ${activeStore.name}.`,
            timestamp: nowIso,
          },
        ],
      };
      setInboxThreads((prev) => [newThread, ...prev]);
      showToast('Solicitud de upgrade recibida en SuperAdmin');
    },
    [activeStore, showToast]
  );

  const handlePushSupportMessage = useCallback(
    (payload: {
      tag: InboxTag;
      subject: string;
      text: string;
      contact?: string;
    }) => {
      const nowIso = new Date().toISOString();
      const saas = getStoreSaas(activeStore);
      const newThread: InboxThread = {
        id: `thread-support-${Date.now()}`,
        storeId: activeStore.id,
        storeName: activeStore.name,
        tag: payload.tag,
        subject: payload.subject,
        unread: true,
        updatedAt: nowIso,
        messages: [
          {
            id: `m-${Date.now()}`,
            sender: 'merchant',
            senderName: `${saas.ownerName || activeStore.name} (${activeStore.name})`,
            text: payload.text,
            timestamp: nowIso,
          },
        ],
      };
      setInboxThreads((prev) => [newThread, ...prev]);
    },
    [activeStore]
  );

  const unreadInboxCount = useMemo(
    () => inboxThreads.filter((t) => t.unread).length,
    [inboxThreads]
  );

  const handleSwitchRole = useCallback(() => {
    setImpersonatingStoreId(null);
    setSuperAdminOverrideSuspended(false);
    setSelectedProductId(null);
    setCartOpen(false);
    navigateTo('login');
  }, [navigateTo]);

  const handleEnterAsMerchant = useCallback(
    (storeId: string) => {
      setActiveStoreId(storeId);
      setImpersonatingStoreId(null);
      setSuperAdminOverrideSuspended(false);
      setAdminUnlocked(true);
      setSelectedProductId(null);
      setCartOpen(false);
      setStores((prev) =>
        prev.map((s) =>
          s.id === storeId
            ? {
                ...s,
                saas: {
                  ...getStoreSaas(s),
                  lastAdminAccess: new Date().toISOString(),
                },
              }
            : s
        )
      );
      navigateTo('admin');
    },
    [navigateTo]
  );

  const handleEnterAsCustomer = useCallback(
    (storeId: string) => {
      setActiveStoreId(storeId);
      setImpersonatingStoreId(null);
      setSuperAdminOverrideSuspended(false);
      setSelectedProductId(null);
      setCartOpen(false);
      navigateTo('storefront');
    },
    [navigateTo]
  );

  // Initial Role Login Screen
  if (view === 'login') {
    return (
      <>
        <RoleLoginView
          stores={stores}
          defaultStoreId={activeStore.id}
          unreadSuperAdminCount={unreadInboxCount}
          onEnterSuperAdmin={() => {
            setImpersonatingStoreId(null);
            navigateTo('superadmin');
          }}
          onEnterMerchant={handleEnterAsMerchant}
          onEnterStorefront={handleEnterAsCustomer}
        />

        {toastMessage && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[80] max-w-sm bg-[#111827] text-white text-xs font-medium px-4 py-2.5 rounded-xl shadow-lg flex items-center gap-2 animate-fade-in"
          >
            <Check className="w-3.5 h-3.5 text-[#4ADE80] shrink-0" />
            <span className="truncate">{toastMessage}</span>
          </div>
        )}
      </>
    );
  }

  // Full-Width Desktop SaaS Workspace for /superadmin
  if (view === 'superadmin') {
    return (
      <>
        <SuperAdminView
          stores={stores}
          metricsByKey={metricsByKey}
          currentMonthKey={currentMonthKey}
          threads={inboxThreads}
          onExitToStorefront={handleSwitchRole}
          onCreateStore={handleCreateStore}
          onUpdateStoreSaas={handleUpdateStoreSaas}
          onToggleStoreStatus={handleToggleStoreStatus}
          onDeleteStore={handleDeleteStore}
          onImpersonateStore={handleImpersonateStore}
          onMarkThreadRead={handleMarkThreadRead}
          onReplyThread={handleReplyThread}
          onToggleResolved={handleToggleResolved}
          onApproveUpgrade={handleApproveUpgrade}
        />

        {toastMessage && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-6 right-6 z-[80] max-w-sm bg-[#111827] text-white text-xs font-medium px-4 py-2.5 rounded-xl shadow-lg flex items-center gap-2 animate-fade-in"
          >
            <Check className="w-3.5 h-3.5 text-[#4ADE80] shrink-0" />
            <span className="truncate">{toastMessage}</span>
          </div>
        )}
      </>
    );
  }

  const isStoreSuspended = activeSaas.status === 'suspended';

  return (
    <div
      style={{ ...brandStyle, backgroundColor: 'var(--app-outer)' }}
      className="min-h-screen w-full flex justify-center transition-colors duration-200"
    >
      {/* Mobile-First Centered White-Label Shell */}
      <div
        className="w-full max-w-md min-h-screen shadow-2xl relative flex flex-col transition-colors duration-200"
        style={{
          backgroundColor: 'var(--app-canvas)',
          color: 'var(--app-ink)',
        }}
      >
        {/* Sticky SuperAdmin Impersonation Top Banner */}
        {impersonatingStoreId && (
          <div className="sticky top-0 z-50 bg-[#FDE047] border-b border-[#EAB308] text-[#111827] px-3 py-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0 text-[11.5px] font-bold">
              <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Viendo como SuperAdmin</span>
            </div>
            <button
              type="button"
              onClick={handleReturnToSuperAdmin}
              className="h-7 px-2.5 rounded-lg bg-[#111827] hover:bg-[#1F2937] text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3 h-3" />
              <span>Volver a mi panel</span>
            </button>
          </div>
        )}

        {/* Discrete Role Bar + Optional Catalog Switcher (Storefront & Suspended Views) */}
        {view === 'storefront' && (
          <DemoSwitcher
            stores={stores}
            activeStoreId={activeStore.id}
            roleLabel="Vista Cliente"
            onSelectStore={handleSelectDemo}
            onSwitchRole={handleSwitchRole}
          />
        )}

        {view === 'storefront' ? (
          isStoreSuspended ? (
            <SuspendedStorefrontView
              store={activeStore}
              onOpenAdmin={() => navigateTo('admin')}
            />
          ) : (
            <StorefrontView
              key={activeStore.id}
              store={activeStore}
              now={now}
              cartItems={activeCart}
              cartBumpKey={cartBumpKey}
              onOpenAdmin={() => navigateTo('admin')}
              onSelectProduct={(product) => setSelectedProductId(product.id)}
              onQuickAdd={handleQuickAdd}
              onAddToCart={handleAddToCart}
              onUpdateCartQty={handleUpdateCartQty}
              onConsultWhatsApp={handleConsultWhatsApp}
              onQuickRestockAlert={handleQuickRestockAlert}
              onOpenCart={() => setCartOpen(true)}
              onOpenSupport={() => setSupportOpen(true)}
            />
          )
        ) : isStoreSuspended && !superAdminOverrideSuspended ? (
          <SuspendedAdminView
            store={activeStore}
            isImpersonating={impersonatingStoreId === activeStore.id}
            onBackToStorefront={() => navigateTo('storefront')}
            onSwitchRole={handleSwitchRole}
            onEnterAnywayAsSuperAdmin={() =>
              setSuperAdminOverrideSuspended(true)
            }
          />
        ) : (
          <AdminView
            store={activeStore}
            now={now}
            metrics={activeMetrics}
            simulatedPlan={simulatedPlan}
            onChangeSimulatedPlan={setSimulatedPlan}
            isUnlocked={adminUnlocked}
            onUnlock={() => {
              setAdminUnlocked(true);
              setStores((prev) =>
                prev.map((s) =>
                  s.id === activeStore.id
                    ? {
                        ...s,
                        saas: {
                          ...getStoreSaas(s),
                          lastAdminAccess: new Date().toISOString(),
                        },
                      }
                    : s
                )
              );
            }}
            onBackToStorefront={() => navigateTo('storefront')}
            onSwitchRole={handleSwitchRole}
            onUpdateStore={handleUpdateStore}
            onToggleStock={handleToggleStock}
            onUpdateInlinePrice={handleUpdateInlinePrice}
            onBulkAdjustPrices={handleBulkAdjustPrices}
            onSaveProduct={handleSaveProduct}
            onDeleteProduct={handleDeleteProduct}
            onAddCategory={handleAddCategory}
            onRenameCategory={handleRenameCategory}
            onDeleteCategory={handleDeleteCategory}
            onResetDemos={handleResetDemos}
            onOpenSupport={() => setSupportOpen(true)}
            onNotify={showToast}
            onRequestUpgrade={handlePushUpgradeRequest}
            onTrackAction={handleTrackAction}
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
          onSubmitToInbox={handlePushSupportMessage}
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
