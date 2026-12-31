import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Bell,
  Camera,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Copy,
  Crown,
  Eye,
  FileDown,
  HelpCircle,
  ImagePlus,
  KeyRound,
  LayoutGrid,
  LifeBuoy,
  List,
  Lock,
  LogOut,
  MapPin,
  MessageCircle,
  Package,
  Palette,
  Pencil,
  Percent,
  Plus,
  QrCode,
  RotateCcw,
  Search,
  Sparkles,
  Store,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import {
  CatalogViewMode,
  DayKey,
  DaySchedule,
  MonthlyStoreMetrics,
  Product,
  ProFeatureKey,
  SimulatedPlan,
  StoreActionStats,
  StoreAtmosphere,
  StoreBranch,
  StoreConfig,
} from '../types';
import { getBrandTokens, ORDERED_ATMOSPHERES } from '../utils/color';
import { formatARS } from '../utils/format';
import { compressHeroCoverToDataUrl, processLogoFile } from '../utils/image';
import {
  buildMonthlyClientReport,
  formatMonthLabel,
} from '../utils/metrics';
import { downloadStorePriceListPdf } from '../utils/pdfPriceList';
import {
  DEFAULT_WEEKLY_SCHEDULE,
  formatScheduleSummary,
  getStoreOpenStatus,
  ORDERED_DAYS,
} from '../utils/schedule';
import { AdminHelpTab } from './AdminHelpTab';
import { AdminProductFormSheet } from './AdminProductFormSheet';
import { BulkPriceSheet, RoundingStep } from './BulkPriceSheet';
import { CategoryManagerModal } from './CategoryManagerModal';
import { HelpHint } from './HelpHint';
import { ProductVisual } from './ProductVisual';
import { ProUpsellModal } from './ProUpsellModal';
import { QrPosterModal } from './QrPosterModal';
import { StoreLogoMark } from './StoreLogoMark';
import { StoryPosterModal } from './StoryPosterModal';

interface AdminViewProps {
  store: StoreConfig;
  now: Date;
  metrics: MonthlyStoreMetrics;
  simulatedPlan: SimulatedPlan;
  onChangeSimulatedPlan: (plan: SimulatedPlan) => void;
  isUnlocked: boolean;
  onUnlock: () => void;
  onBackToStorefront: () => void;
  onUpdateStore: (patch: Partial<StoreConfig>) => void;
  onToggleStock: (productId: string) => void;
  onUpdateInlinePrice: (productId: string, newListPrice: number) => void;
  onBulkAdjustPrices: (
    category: string,
    percent: number,
    roundTo: RoundingStep
  ) => void;
  onSaveProduct: (product: Product) => void;
  onDeleteProduct: (productId: string) => void;
  onAddCategory: (name: string) => void;
  onRenameCategory: (oldName: string, newName: string) => void;
  onDeleteCategory: (name: string) => void;
  onResetDemos: () => void;
  onOpenSupport: () => void;
  onNotify: (message: string) => void;
  onSwitchRole?: () => void;
  onRequestUpgrade?: (featureTitle: string) => void;
  onTrackAction?: (action: keyof StoreActionStats) => void;
}

const BRAND_SWATCHES: { hex: string; name: string }[] = [
  { hex: '#18181B', name: 'Negro carbón' },
  { hex: '#2563EB', name: 'Azul eléctrico' },
  { hex: '#1E3A8A', name: 'Azul marino' },
  { hex: '#DC2626', name: 'Rojo carmesí' },
  { hex: '#EA580C', name: 'Naranja industrial' },
  { hex: '#059669', name: 'Verde esmeralda' },
  { hex: '#4D7C0F', name: 'Verde oliva' },
  { hex: '#7C3AED', name: 'Violeta' },
  { hex: '#DB2777', name: 'Magenta' },
  { hex: '#EAB308', name: 'Amarillo mostaza' },
  { hex: '#881337', name: 'Bordó' },
  { hex: '#0D9488', name: 'Turquesa' },
];

const DISCOUNT_PRESETS = [0, 10, 15, 20];

export function AdminView({
  store,
  now,
  metrics,
  simulatedPlan,
  onChangeSimulatedPlan,
  isUnlocked,
  onUnlock,
  onBackToStorefront,
  onUpdateStore,
  onToggleStock,
  onUpdateInlinePrice,
  onBulkAdjustPrices,
  onSaveProduct,
  onDeleteProduct,
  onAddCategory,
  onRenameCategory,
  onDeleteCategory,
  onResetDemos,
  onOpenSupport,
  onNotify,
  onSwitchRole,
  onRequestUpgrade,
  onTrackAction,
}: AdminViewProps) {
  const [activeTab, setActiveTab] = useState<'products' | 'business' | 'help'>(
    'products'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [editingPriceId, setEditingPriceId] = useState<string | null>(null);
  const [inlinePriceValue, setInlinePriceValue] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [logoError, setLogoError] = useState<string | null>(null);
  const [logoNote, setLogoNote] = useState<string | null>(null);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [showLogoTips, setShowLogoTips] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [coverError, setCoverError] = useState<string | null>(null);
  const [storyProductId, setStoryProductId] = useState<string | null>(null);
  const [storyModalOpen, setStoryModalOpen] = useState(false);
  const [bulkPriceOpen, setBulkPriceOpen] = useState(false);
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [upsellFeature, setUpsellFeature] = useState<ProFeatureKey | null>(
    null
  );
  const [copiedReport, setCopiedReport] = useState(false);

  // Editable HEX input state
  const [hexDraft, setHexDraft] = useState(store.primaryColor.toUpperCase());

  // Multi-branch inline form state
  const [branchFormOpen, setBranchFormOpen] = useState(false);
  const [editingBranchId, setEditingBranchId] = useState<string | null>(null);
  const [branchName, setBranchName] = useState('');
  const [branchAddress, setBranchAddress] = useState('');
  const [branchScheduleNote, setBranchScheduleNote] = useState('');

  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const coverCameraInputRef = useRef<HTMLInputElement | null>(null);
  const coverGalleryInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setHexDraft(store.primaryColor.toUpperCase());
  }, [store.primaryColor, store.id]);

  const isDark = store.atmosphere === 'dark';
  const isPro = simulatedPlan === 'premium';

  const runPro = (feature: ProFeatureKey, action: () => void) => {
    if (!isPro) {
      setUpsellFeature(feature);
      return;
    }
    action();
  };

  const branches: StoreBranch[] = useMemo(() => {
    if (store.branches && store.branches.length > 0) return store.branches;
    return [
      {
        id: `${store.id}-main`,
        name: 'Casa Central',
        address: store.address,
      },
    ];
  }, [store.branches, store.address, store.id]);

  const openNewBranchForm = () => {
    setEditingBranchId(null);
    setBranchName('');
    setBranchAddress('');
    setBranchScheduleNote('');
    setBranchFormOpen(true);
  };

  const openEditBranchForm = (branch: StoreBranch) => {
    setEditingBranchId(branch.id);
    setBranchName(branch.name);
    setBranchAddress(branch.address);
    setBranchScheduleNote(branch.scheduleNote ?? '');
    setBranchFormOpen(true);
  };

  const handleSaveBranch = () => {
    const cleanName = branchName.trim() || 'Sucursal';
    const cleanAddress = branchAddress.trim();
    if (!cleanAddress) return;
    const cleanNote = branchScheduleNote.trim() || undefined;

    const nextBranches = editingBranchId
      ? branches.map((b) =>
          b.id === editingBranchId
            ? {
                ...b,
                name: cleanName,
                address: cleanAddress,
                scheduleNote: cleanNote,
              }
            : b
        )
      : [
          ...branches,
          {
            id: `branch-${Date.now()}`,
            name: cleanName,
            address: cleanAddress,
            scheduleNote: cleanNote,
          },
        ];

    onUpdateStore({ branches: nextBranches });
    setBranchFormOpen(false);
    setEditingBranchId(null);
    onNotify(
      editingBranchId ? 'Sucursal actualizada' : 'Nueva sucursal agregada'
    );
  };

  const handleDeleteBranch = (branchId: string) => {
    if (branches.length <= 1) return;
    const nextBranches = branches.filter((b) => b.id !== branchId);
    onUpdateStore({ branches: nextBranches });
    onNotify('Sucursal eliminada');
  };

  const handleHexInputChange = (raw: string) => {
    const cleaned = raw.replace(/[^#0-9a-fA-F]/g, '').toUpperCase();
    const withHash = cleaned.startsWith('#') ? cleaned : `#${cleaned}`;
    const trimmed = withHash.slice(0, 7);
    setHexDraft(trimmed);
    if (/^#[0-9A-F]{6}$/.test(trimmed)) {
      onUpdateStore({ primaryColor: trimmed });
    }
  };

  const handleCopyReport = async () => {
    try {
      const report = buildMonthlyClientReport(store, metrics);
      await navigator.clipboard.writeText(report);
      setCopiedReport(true);
      onNotify('Reporte mensual copiado listo para enviar al cliente');
      window.setTimeout(() => setCopiedReport(false), 2000);
    } catch {
      onNotify('No se pudo copiar automáticamente');
    }
  };

  const handleDownloadPdf = () => {
    downloadStorePriceListPdf(store);
    onTrackAction?.('pdfDownloads');
    onNotify('Lista de precios descargada en PDF');
  };

  const handleHeroCoverChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setCoverError(null);
    setUploadingCover(true);
    try {
      const compressed = await compressHeroCoverToDataUrl(file);
      onUpdateStore({ heroCoverUrl: compressed });
      onNotify('Portada del local aplicada en la vidriera');
    } catch (err) {
      setCoverError(
        err instanceof Error ? err.message : 'No pudimos cargar la foto de portada.'
      );
    } finally {
      setUploadingCover(false);
    }
  };

  const handleLogoFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setLogoError(null);
    setLogoNote(null);
    setUploadingLogo(true);
    try {
      const processed = await processLogoFile(file);
      onUpdateStore({ logoUrl: processed.dataUrl });
      if (processed.note) {
        setLogoNote(processed.note);
      }
      onNotify('Logo actualizado en la vidriera');
    } catch (err) {
      setLogoError(
        err instanceof Error ? err.message : 'No pudimos cargar el logo.'
      );
    } finally {
      setUploadingLogo(false);
    }
  };

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return store.products;
    return store.products.filter(
      (p) =>
        p.title.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)
    );
  }, [store.products, searchQuery]);

  // Confirmed Phase 1: Lightweight 1-tap welcome screen on /admin
  if (!isUnlocked) {
    return (
      <div
        className="min-h-[calc(100vh-34px)] px-5 py-8 flex flex-col justify-between"
        style={{ backgroundColor: 'var(--app-canvas)' }}
      >
        <div>
          <button
            type="button"
            onClick={onBackToStorefront}
            className="inline-flex items-center gap-1.5 h-10 px-3 -ml-3 rounded-xl text-xs font-semibold cursor-pointer"
            style={{ color: 'var(--app-ink-secondary)' }}
          >
            <ArrowLeft className="w-4 h-4" />
            Volver a la vidriera
          </button>
        </div>

        <div
          className="border rounded-3xl p-6 space-y-5 my-auto"
          style={{
            backgroundColor: 'var(--app-surface)',
            borderColor: 'var(--app-border)',
          }}
        >
          <div className="flex items-center gap-3">
            <StoreLogoMark
              name={store.name}
              monogram={store.monogram}
              logoUrl={store.logoUrl}
              size="lg"
            />
            <div className="min-w-0">
              <p
                className="text-[11px] font-semibold"
                style={{ color: 'var(--app-ink-muted)' }}
              >
                Acceso rápido · /admin
              </p>
              <h1
                className="text-lg font-bold truncate"
                style={{ color: 'var(--app-ink)' }}
              >
                {store.name}
              </h1>
            </div>
          </div>

          <p
            className="text-sm leading-relaxed"
            style={{ color: 'var(--app-ink-secondary)' }}
          >
            Administrá stock con un toque, actualizá precios en línea, subí la
            portada de tu local y elegí la atmósfera visual de tu catálogo en
            vivo.
          </p>

          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              onClick={onUnlock}
              className="w-full h-12 px-4 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-transform active:scale-[0.985]"
              style={{
                backgroundColor: 'var(--brand-primary)',
                color: 'var(--brand-primary-fg)',
              }}
            >
              <KeyRound className="w-4 h-4" />
              Ingresar como Admin
            </button>
            <button
              type="button"
              onClick={onBackToStorefront}
              className="w-full h-11 px-4 rounded-xl border text-xs font-semibold cursor-pointer"
              style={{
                backgroundColor: 'var(--app-surface)',
                borderColor: 'var(--app-border)',
                color: 'var(--app-ink-secondary)',
              }}
            >
              Seguir viendo el catálogo
            </button>
          </div>
        </div>

        <p
          className="text-center text-[11px] pt-4"
          style={{ color: 'var(--app-ink-muted)' }}
        >
          Modo demostración · Sin contraseña requerida
        </p>
      </div>
    );
  }

  const startInlinePriceEdit = (product: Product) => {
    setEditingPriceId(product.id);
    setInlinePriceValue(String(product.listPrice));
  };

  const commitInlinePriceEdit = (productId: string) => {
    const parsed = parseInt(inlinePriceValue.replace(/\D/g, ''), 10);
    if (!Number.isNaN(parsed) && parsed > 0) {
      onUpdateInlinePrice(productId, parsed);
    }
    setEditingPriceId(null);
  };

  const inStockCount = store.products.filter((p) => p.inStock).length;

  return (
    <div
      className="min-h-[calc(100vh-34px)] pb-12"
      style={{ backgroundColor: 'var(--app-canvas)' }}
    >
      {/* Sticky Admin Header */}
      <header
        className="sticky top-0 z-30 backdrop-blur-md border-b"
        style={{
          backgroundColor: isDark
            ? 'rgba(24, 27, 34, 0.94)'
            : 'rgba(255, 255, 255, 0.95)',
          borderColor: 'var(--app-border)',
        }}
      >
        <div className="px-4 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onBackToStorefront}
              aria-label="Volver a la vidriera"
              className="w-10 h-10 rounded-xl border flex items-center justify-center cursor-pointer shrink-0"
              style={{
                backgroundColor: 'var(--app-surface)',
                borderColor: 'var(--app-border)',
                color: 'var(--app-ink)',
              }}
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <h1
                className="text-[15px] font-bold leading-tight"
                style={{ color: 'var(--app-ink)' }}
              >
                Panel Admin
              </h1>
              <p
                className="text-[11.5px] truncate"
                style={{ color: 'var(--app-ink-muted)' }}
              >
                {store.name}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onBackToStorefront}
              className="h-9 px-2.5 rounded-xl border text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
              style={{
                backgroundColor: 'var(--app-surface)',
                borderColor: 'var(--app-border)',
                color: 'var(--app-ink)',
              }}
            >
              Ver vidriera
            </button>
            {onSwitchRole && (
              <button
                type="button"
                onClick={onSwitchRole}
                title="Cerrar sesión / Cambiar rol"
                aria-label="Cerrar sesión o cambiar rol"
                className="h-9 px-2.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                style={{
                  backgroundColor: 'var(--app-surface-subtle)',
                  borderColor: 'var(--app-border)',
                  color: 'var(--app-ink-secondary)',
                }}
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Salir</span>
              </button>
            )}
          </div>
        </div>

        {/* Discrete Plan Simulator Switch */}
        <div className="px-4 pb-2.5">
          <div
            className="flex items-center justify-between gap-2 rounded-xl border px-2.5 py-1.5"
            style={{
              backgroundColor: 'var(--app-surface-subtle)',
              borderColor: 'var(--app-border)',
            }}
          >
            <span
              className="text-[10.5px] font-semibold shrink-0"
              style={{ color: 'var(--app-ink-muted)' }}
            >
              Simular:
            </span>
            <div
              role="group"
              aria-label="Simulador de plan"
              className="flex items-center gap-1 p-0.5 rounded-lg border"
              style={{
                backgroundColor: 'var(--app-surface)',
                borderColor: 'var(--app-border)',
              }}
            >
              <button
                type="button"
                onClick={() => onChangeSimulatedPlan('base')}
                aria-pressed={simulatedPlan === 'base'}
                className="h-6 px-2.5 rounded-md text-[10.5px] font-bold transition-colors cursor-pointer whitespace-nowrap"
                style={
                  simulatedPlan === 'base'
                    ? {
                        backgroundColor: 'var(--brand-primary)',
                        color: 'var(--brand-primary-fg)',
                      }
                    : { color: 'var(--app-ink-muted)' }
                }
              >
                Plan Base
              </button>
              <button
                type="button"
                onClick={() => onChangeSimulatedPlan('premium')}
                aria-pressed={simulatedPlan === 'premium'}
                className="h-6 px-2.5 rounded-md text-[10.5px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
                style={
                  simulatedPlan === 'premium'
                    ? {
                        backgroundColor: '#111827',
                        color: '#FDE68A',
                      }
                    : { color: 'var(--app-ink-muted)' }
                }
              >
                <Crown className="w-3 h-3 shrink-0" />
                Plan Premium
              </button>
            </div>
          </div>
        </div>

        {/* Admin Tabs (3 Natural Tabs: Productos, Mi Negocio, Ayuda) */}
        <div className="px-4 pb-3">
          <div
            className="grid grid-cols-3 gap-1 p-1 rounded-xl"
            style={{ backgroundColor: 'var(--app-surface-subtle)' }}
          >
            <button
              type="button"
              onClick={() => setActiveTab('products')}
              className="h-9 px-2 rounded-lg text-[12px] font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              style={
                activeTab === 'products'
                  ? {
                      backgroundColor: 'var(--brand-primary)',
                      color: 'var(--brand-primary-fg)',
                    }
                  : { color: 'var(--app-ink-muted)' }
              }
            >
              <Package className="w-3.5 h-3.5 shrink-0" />
              <span>Productos</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('business')}
              className="h-9 px-2 rounded-lg text-[12px] font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              style={
                activeTab === 'business'
                  ? {
                      backgroundColor: 'var(--brand-primary)',
                      color: 'var(--brand-primary-fg)',
                    }
                  : { color: 'var(--app-ink-muted)' }
              }
            >
              <Store className="w-3.5 h-3.5 shrink-0" />
              <span>Mi Negocio</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('help')}
              className="h-9 px-2 rounded-lg text-[12px] font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              style={
                activeTab === 'help'
                  ? {
                      backgroundColor: 'var(--brand-primary)',
                      color: 'var(--brand-primary-fg)',
                    }
                  : { color: 'var(--app-ink-muted)' }
              }
            >
              <HelpCircle className="w-3.5 h-3.5 shrink-0" />
              <span>Ayuda</span>
            </button>
          </div>
        </div>
      </header>

      <main className="px-4 pt-4">
        {activeTab === 'products' ? (
          <div className="space-y-3.5">
            {/* Search + Quick Categories Manager + New Product */}
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <div className="relative flex-1 min-w-0">
                  <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Buscar producto..."
                    className="w-full h-10 pl-9 pr-8 rounded-xl bg-white border border-[#E5E7EB] text-xs text-[#111827] placeholder:text-[#6B7280] focus:outline-none focus:border-[#111827]"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Limpiar búsqueda"
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center text-[#6B7280] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setCategoryModalOpen(true)}
                  title="Gestionar categorías del catálogo"
                  className="h-10 px-2.5 rounded-xl bg-white border border-[#E5E7EB] hover:border-[#D1D5DB] text-xs font-semibold text-[#111827] inline-flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap transition-colors"
                >
                  <Tag className="w-3.5 h-3.5 text-[#4B5563]" />
                  <span>Categorías</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setEditingProduct(null);
                    setFormOpen(true);
                  }}
                  className="h-10 px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0 whitespace-nowrap"
                  style={{
                    backgroundColor: 'var(--brand-primary)',
                    color: 'var(--brand-primary-fg)',
                  }}
                >
                  <Plus className="w-4 h-4" />
                  <span>Nuevo</span>
                </button>
              </div>
            </div>

            {/* Contextual PRO Quick Actions Bar (Ajuste masivo % + Lista PDF) */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => runPro('bulk_price', () => setBulkPriceOpen(true))}
                className={`h-9.5 px-2.5 rounded-xl bg-white border border-[#E5E7EB] hover:border-[#D1D5DB] text-[11.5px] font-semibold text-[#111827] inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all whitespace-nowrap ${
                  !isPro ? 'opacity-75' : ''
                }`}
              >
                {!isPro ? (
                  <Lock className="w-3 h-3 text-[#6B7280] shrink-0" />
                ) : (
                  <Percent className="w-3.5 h-3.5 text-[#4B5563] shrink-0" />
                )}
                <span>Ajuste masivo %</span>
                {!isPro && (
                  <span className="px-1.5 py-0.5 rounded bg-[#FEF3C7] text-[#92400E] text-[9px] font-extrabold tracking-wide leading-none">
                    PRO
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => runPro('pdf_list', handleDownloadPdf)}
                className={`h-9.5 px-2.5 rounded-xl bg-white border border-[#E5E7EB] hover:border-[#D1D5DB] text-[11.5px] font-semibold text-[#111827] inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all whitespace-nowrap ${
                  !isPro ? 'opacity-75' : ''
                }`}
              >
                {!isPro ? (
                  <Lock className="w-3 h-3 text-[#6B7280] shrink-0" />
                ) : (
                  <FileDown className="w-3.5 h-3.5 text-[#4B5563] shrink-0" />
                )}
                <span>Lista PDF</span>
                {!isPro && (
                  <span className="px-1.5 py-0.5 rounded bg-[#FEF3C7] text-[#92400E] text-[9px] font-extrabold tracking-wide leading-none">
                    PRO
                  </span>
                )}
              </button>
            </div>

            {/* Compact Stock Summary + Contextual Help */}
            <div
              className="flex items-center justify-between text-[11.5px] px-0.5 gap-2"
              style={{ color: 'var(--app-ink-muted)' }}
            >
              <div className="flex items-center gap-1 min-w-0">
                <span className="truncate">
                  Tocá el precio o el switch de stock
                </span>
                <HelpHint
                  title="Gestión rápida de productos"
                  summary="Desde esta lista podés administrar tu catálogo diario sin perder tiempo."
                  steps={[
                    'Publicar: tocá "+ Nuevo Producto" arriba a la derecha.',
                    'Pausar stock: tocá el switch verde de cualquier producto para marcarlo "Sin stock" al instante.',
                    'Cambiar precio: tocá el monto de lista directamente en la fila y confirmá con Enter o el tilde.',
                    'Editar o eliminar: tocá "Editar" para modificar variantes, foto o borrarlo con el tacho rojo.',
                  ]}
                />
              </div>
              <span
                className="tabular-nums shrink-0 font-medium"
                style={{ color: 'var(--app-ink-secondary)' }}
              >
                {inStockCount}/{store.products.length} activos
              </span>
            </div>

            {/* Compact Product Rows */}
            <div className="space-y-2.5">
              {filteredProducts.map((product) => {
                const isEditingPrice = editingPriceId === product.id;

                return (
                  <div
                    key={product.id}
                    className="bg-white border border-[#E5E7EB] rounded-2xl p-3 flex items-center gap-3"
                  >
                    <ProductVisual
                      imageUrl={product.imageUrl}
                      visualPreset={product.visualPreset}
                      alt={product.title}
                      brandColor={store.primaryColor}
                      className="w-14 h-14 rounded-xl shrink-0"
                      muted={!product.inStock}
                    />

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h2 className="text-[13px] font-semibold text-[#111827] truncate">
                            {product.title}
                          </h2>
                          <p className="text-[11px] text-[#6B7280] truncate">
                            {product.category}
                            {product.variants.length > 0
                              ? ` · ${product.variants.length} ${
                                  product.variantGroupName
                                    ? `opciones (${product.variantGroupName})`
                                    : 'variantes'
                                }`
                              : ''}
                          </p>
                        </div>

                        {/* Quick Stock Switch */}
                        <button
                          type="button"
                          role="switch"
                          aria-checked={product.inStock}
                          aria-label={`Stock de ${product.title}`}
                          onClick={() => onToggleStock(product.id)}
                          className={`w-10 h-6 rounded-full p-0.5 transition-colors cursor-pointer shrink-0 ${
                            product.inStock ? 'bg-[#16A34A]' : 'bg-[#D1D5DB]'
                          }`}
                        >
                          <span
                            className={`block w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                              product.inStock ? 'translate-x-4' : 'translate-x-0'
                            }`}
                          />
                        </button>
                      </div>

                      <div className="mt-2 flex items-center justify-between gap-2">
                        {/* Inline Price Editor */}
                        {product.priceMode === 'consult' ? (
                          <span className="text-xs font-semibold text-[#4B5563]">
                            A consultar
                          </span>
                        ) : isEditingPrice ? (
                          <div className="flex items-center gap-1">
                            <div className="relative">
                              <span className="absolute left-2 top-1/2 -translate-y-1/2 text-xs text-[#6B7280]">
                                $
                              </span>
                              <input
                                type="text"
                                inputMode="numeric"
                                autoFocus
                                value={inlinePriceValue}
                                onChange={(e) =>
                                  setInlinePriceValue(
                                    e.target.value.replace(/[^\d]/g, '')
                                  )
                                }
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    commitInlinePriceEdit(product.id);
                                  } else if (e.key === 'Escape') {
                                    setEditingPriceId(null);
                                  }
                                }}
                                onBlur={() => commitInlinePriceEdit(product.id)}
                                className="w-24 h-8 pl-5 pr-2 rounded-lg border border-[#111827] bg-white text-xs font-bold tabular-nums text-[#111827] focus:outline-none"
                              />
                            </div>
                            <button
                              type="button"
                              onMouseDown={(e) => e.preventDefault()}
                              onClick={() => commitInlinePriceEdit(product.id)}
                              aria-label="Confirmar precio"
                              className="w-8 h-8 rounded-lg bg-[#111827] text-white flex items-center justify-center cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => startInlinePriceEdit(product)}
                            title="Editar precio de lista en línea"
                            className="inline-flex items-center gap-1.5 px-2 py-1 -ml-2 rounded-lg hover:bg-[#F3F4F6] transition-colors cursor-pointer"
                          >
                            <span className="text-xs font-bold text-[#111827] tabular-nums">
                              {product.priceMode === 'from' ? 'Desde ' : ''}
                              {formatARS(product.listPrice)}
                            </span>
                            <span className="text-[10.5px] text-[#6B7280]">
                              lista
                            </span>
                          </button>
                        )}

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              runPro('story_poster', () => {
                                setStoryProductId(product.id);
                                setStoryModalOpen(true);
                                onTrackAction?.('storyPostersCreated');
                              })
                            }
                            title="Crear placa 9:16 para Estado o Historia"
                            className={`h-8 px-2 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F8F9FA] text-[11px] font-semibold text-[#111827] inline-flex items-center gap-1 cursor-pointer shrink-0 transition-opacity ${
                              !isPro ? 'opacity-75' : ''
                            }`}
                          >
                            {!isPro ? (
                              <Lock className="w-3 h-3 text-[#6B7280] shrink-0" />
                            ) : (
                              <Sparkles
                                className="w-3 h-3 shrink-0"
                                style={{ color: 'var(--brand-primary)' }}
                              />
                            )}
                            <span>Placa 9:16</span>
                            {!isPro && (
                              <span className="px-1 py-0.5 rounded bg-[#FEF3C7] text-[#92400E] text-[8.5px] font-extrabold leading-none">
                                PRO
                              </span>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setEditingProduct(product);
                              setFormOpen(true);
                            }}
                            className="h-8 px-2.5 rounded-lg border border-[#E5E7EB] bg-[#F8F9FA] hover:bg-white text-[11.5px] font-semibold text-[#374151] inline-flex items-center gap-1 cursor-pointer shrink-0"
                          >
                            <Pencil className="w-3 h-3" />
                            Editar
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}

              {filteredProducts.length === 0 && (
                store.products.length === 0 ? (
                  <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6 text-center space-y-3">
                    <div className="w-11 h-11 rounded-2xl bg-[#F3F4F6] text-[#4B5563] flex items-center justify-center mx-auto">
                      <Package className="w-5 h-5" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm font-bold text-[#111827]">
                        Tu catálogo está listo para empezar
                      </p>
                      <p className="text-xs text-[#6B7280] leading-relaxed">
                        Cargá tu primer producto con foto, precio y variantes o
                        subí la portada del local en Mi Negocio.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingProduct(null);
                        setFormOpen(true);
                      }}
                      className="h-10 px-4 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      style={{
                        backgroundColor: 'var(--brand-primary)',
                        color: 'var(--brand-primary-fg)',
                      }}
                    >
                      <Plus className="w-4 h-4" />
                      <span>Cargar primer producto</span>
                    </button>
                  </div>
                ) : (
                  <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6 text-center text-xs text-[#6B7280]">
                    No hay productos que coincidan con "{searchQuery}".
                  </div>
                )
              )}
            </div>
          </div>
        ) : activeTab === 'business' ? (
          /* Tab Mi Negocio */
          <div className="space-y-4">
            {/* 1. Immersive Hero Cover Uploader */}
            <div className="bg-white border border-[#E5E7EB] rounded-2xl p-4 space-y-3 text-[#111827]">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Camera className="w-3.5 h-3.5 text-[#4B5563]" />
                  <h3 className="text-xs font-semibold text-[#111827]">
                    Foto de portada del local (Hero)
                  </h3>
                  <HelpHint
                    title="Foto inmersiva de portada"
                    summary="Aparece en la cabecera principal de tu catálogo con degradado automático para que tu logo y nombre siempre se lean perfecto."
                    steps={[
                      'Tocá "Sacar foto" para fotografiar la vidriera o el interior de tu local desde el celular.',
                      'O tocá "Galería" para elegir una foto horizontal (16:9) que ya tengas guardada.',
                      'El cambio se aplica en vivo en el Hero apenas se carga.',
                    ]}
                  />
                </div>
                {store.heroCoverUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateStore({ heroCoverUrl: undefined });
                      setCoverError(null);
                      onNotify('Portada quitada · usando fondo degradado');
                    }}
                    className="text-[11px] font-semibold text-[#6B7280] hover:text-[#DC2626] cursor-pointer"
                  >
                    Quitar
                  </button>
                )}
              </div>

              {/* Live Hero Mini-Preview */}
              <div className="relative h-28 w-full rounded-xl overflow-hidden border border-[#E5E7EB] bg-[#111827]">
                {store.heroCoverUrl ? (
                  <img
                    src={store.heroCoverUrl}
                    alt={`Portada actual de ${store.name}`}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div
                    className="w-full h-full"
                    style={{
                      background: `linear-gradient(135deg, ${store.primaryColor} 0%, #111827 100%)`,
                    }}
                  />
                )}
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background:
                      'linear-gradient(to bottom, rgba(0,0,0,0.05) 0%, rgba(0,0,0,0.55) 100%)',
                  }}
                />
                <div className="absolute bottom-2 left-2.5 right-2.5 flex items-center gap-2 rounded-xl bg-black/45 backdrop-blur-sm border border-white/15 px-2.5 py-1.5 text-white">
                  <StoreLogoMark
                    name={store.name}
                    monogram={store.monogram}
                    logoUrl={store.logoUrl}
                    primaryColor={store.primaryColor}
                    useBrandVars={false}
                    size="xs"
                  />
                  <div className="min-w-0">
                    <div className="text-[11.5px] font-bold truncate leading-tight">
                      {store.name}
                    </div>
                    <div className="text-[10px] text-white/75 truncate">
                      Vista previa del Hero
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => coverCameraInputRef.current?.click()}
                  disabled={uploadingCover}
                  className="h-10 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-transform active:scale-[0.98] disabled:opacity-60"
                  style={{
                    backgroundColor: 'var(--brand-primary)',
                    color: 'var(--brand-primary-fg)',
                  }}
                >
                  <Camera className="w-3.5 h-3.5 shrink-0" />
                  <span>{uploadingCover ? 'Cargando...' : 'Sacar foto'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => coverGalleryInputRef.current?.click()}
                  disabled={uploadingCover}
                  className="h-10 px-3 rounded-xl bg-white border border-[#D1D5DB] hover:bg-[#F3F4F6] text-xs font-semibold text-[#111827] flex items-center justify-center gap-1.5 cursor-pointer transition-colors disabled:opacity-60"
                >
                  <ImagePlus className="w-3.5 h-3.5 shrink-0 text-[#4B5563]" />
                  <span>Elegir galería</span>
                </button>
              </div>

              <input
                ref={coverCameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleHeroCoverChange}
                className="hidden"
              />
              <input
                ref={coverGalleryInputRef}
                type="file"
                accept="image/*"
                onChange={handleHeroCoverChange}
                className="hidden"
              />

              {coverError && (
                <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] px-3 py-2 text-[11.5px] font-medium text-[#B91C1C]">
                  {coverError}
                </div>
              )}
            </div>

            {/* 2. Curated Atmospheres (3 Presets) + Default View Mode */}
            <div className="bg-white border border-[#E5E7EB] rounded-2xl p-4 space-y-4 text-[#111827]">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Palette className="w-3.5 h-3.5 text-[#4B5563]" />
                    <h3 className="text-xs font-semibold text-[#111827]">
                      Atmósfera visual del catálogo
                    </h3>
                  </div>
                  <span className="text-[10.5px] font-medium text-[#6B7280]">
                    Contraste AA
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {ORDERED_ATMOSPHERES.map((theme) => {
                    const isSelected =
                      (store.atmosphere ?? 'minimal') === theme.id;
                    return (
                      <button
                        key={theme.id}
                        type="button"
                        onClick={() => {
                          onUpdateStore({
                            atmosphere: theme.id as StoreAtmosphere,
                          });
                          onNotify(`Atmósfera aplicada: ${theme.label}`);
                        }}
                        className={`rounded-xl border p-2 text-left transition-all cursor-pointer ${
                          isSelected
                            ? 'ring-2 ring-offset-1 ring-[#111827] border-[#111827]'
                            : 'border-[#E5E7EB] hover:border-[#9CA3AF]'
                        }`}
                      >
                        {/* Live mini UI preview swatch */}
                        <div
                          className="h-12 rounded-lg border p-1.5 flex flex-col justify-between mb-2"
                          style={{
                            backgroundColor: theme.canvasBg,
                            borderColor: theme.border,
                          }}
                        >
                          <div className="flex items-center justify-between">
                            <span
                              className="w-7 h-1.5 rounded-full"
                              style={{ backgroundColor: theme.ink }}
                            />
                            <span
                              className="w-2.5 h-2.5 rounded-full"
                              style={{ backgroundColor: store.primaryColor }}
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-1">
                            <div
                              className="h-4 rounded border"
                              style={{
                                backgroundColor: theme.surfaceBg,
                                borderColor: theme.border,
                              }}
                            />
                            <div
                              className="h-4 rounded border"
                              style={{
                                backgroundColor: theme.surfaceBg,
                                borderColor: theme.border,
                              }}
                            />
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[11px] font-bold text-[#111827] leading-tight">
                            {theme.label.split(' ')[0]}
                          </span>
                          {isSelected && (
                            <Check className="w-3 h-3 text-[#111827] shrink-0" />
                          )}
                        </div>
                        <span className="block text-[10px] text-[#6B7280] leading-tight truncate mt-0.5">
                          {theme.id === 'minimal'
                            ? 'Minimalista'
                            : theme.id === 'dark'
                              ? 'Modo oscuro'
                              : 'Artesanal'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Default Catalog Density */}
              <div className="pt-3 border-t border-[#F3F4F6] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#111827]">
                    Vista inicial de productos
                  </span>
                  <span className="text-[10.5px] text-[#6B7280]">
                    El cliente también puede alternar
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      {
                        id: 'editorial' as CatalogViewMode,
                        label: 'Editorial (2 cols)',
                        desc: 'Fotos grandes 4:5',
                        icon: LayoutGrid,
                      },
                      {
                        id: 'list' as CatalogViewMode,
                        label: 'Lista Rápida',
                        desc: 'Filas con - / + directo',
                        icon: List,
                      },
                    ] as const
                  ).map((opt) => {
                    const active =
                      (store.defaultViewMode ?? 'editorial') === opt.id;
                    const Icon = opt.icon;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          onUpdateStore({ defaultViewMode: opt.id });
                          onNotify(`Vista inicial: ${opt.label}`);
                        }}
                        className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                          active
                            ? 'border-transparent'
                            : 'bg-[#F8F9FA] border-[#E5E7EB] text-[#374151] hover:bg-white'
                        }`}
                        style={
                          active
                            ? {
                                backgroundColor: 'var(--brand-primary)',
                                color: 'var(--brand-primary-fg)',
                              }
                            : undefined
                        }
                      >
                        <div className="flex items-center gap-1.5">
                          <Icon className="w-3.5 h-3.5 shrink-0" />
                          <span className="text-xs font-semibold">
                            {opt.label}
                          </span>
                        </div>
                        <p
                          className={`text-[10.5px] mt-0.5 ${
                            active ? 'opacity-80' : 'text-[#6B7280]'
                          }`}
                        >
                          {opt.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="bg-white border border-[#E5E7EB] rounded-2xl p-4 space-y-4 text-[#111827]">
              {/* Store Logo Uploader & Standard Guidelines */}
              <div className="rounded-2xl bg-[#F8F9FA] border border-[#E5E7EB] p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    <label className="text-xs font-semibold text-[#111827]">
                      Logo del comercio
                    </label>
                    <HelpHint
                      title="Estándar para el logo del comercio"
                      summary="Tu logo se muestra en el encabezado de la vidriera y en el menú del catálogo."
                      steps={[
                        'Usá formato cuadrado 1:1 (ideal 512×512 px, mínimo 200×200 px) y un peso máximo de 2 MB.',
                        'Elegí PNG con fondo transparente o fondo blanco limpio.',
                        'Priorizá el isotipo o iniciales claras sin textos diminutos para que se lea nítido en el celular.',
                      ]}
                      tip="Si subís un logo rectangular, la app lo centra automáticamente sin recortarlo."
                    />
                  </div>
                  <span className="text-[10.5px] font-medium text-[#6B7280]">
                    1:1 · 512×512 · Máx. 2 MB
                  </span>
                </div>

                <div className="flex items-center gap-3.5">
                  <StoreLogoMark
                    name={store.name}
                    monogram={store.monogram}
                    logoUrl={store.logoUrl}
                    size="lg"
                  />

                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => logoInputRef.current?.click()}
                        disabled={uploadingLogo}
                        className="h-10 px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-transform active:scale-[0.98] disabled:opacity-60"
                        style={{
                          backgroundColor: 'var(--brand-primary)',
                          color: 'var(--brand-primary-fg)',
                        }}
                      >
                        <ImagePlus className="w-3.5 h-3.5" />
                        {uploadingLogo
                          ? 'Optimizando...'
                          : store.logoUrl
                            ? 'Cambiar logo'
                            : 'Subir logo'}
                      </button>

                      {store.logoUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            onUpdateStore({ logoUrl: undefined });
                            setLogoNote(null);
                            setLogoError(null);
                            onNotify('Logo quitado · usando inicial del comercio');
                          }}
                          aria-label="Quitar logo"
                          className="h-10 px-3 rounded-xl border border-[#E5E7EB] bg-white hover:bg-[#FEF2F2] hover:border-[#FECACA] hover:text-[#DC2626] text-xs font-semibold text-[#4B5563] inline-flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Quitar
                        </button>
                      )}
                    </div>

                    <p className="text-[11px] text-[#6B7280] leading-snug">
                      PNG (fondo transparente ideal), WebP, JPG o SVG.
                    </p>
                  </div>
                </div>

                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  onChange={handleLogoFileChange}
                  className="hidden"
                />

                {logoError && (
                  <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] px-3 py-2 text-[11.5px] font-medium text-[#B91C1C]">
                    {logoError}
                  </div>
                )}

                {logoNote && !logoError && (
                  <div className="rounded-xl bg-white border border-[#E5E7EB] px-3 py-2 text-[11.5px] text-[#4B5563]">
                    {logoNote}
                  </div>
                )}

                {/* Helpful Guide for a Great Store Logo */}
                <div className="pt-1 border-t border-[#E5E7EB]/80">
                  <button
                    type="button"
                    onClick={() => setShowLogoTips((prev) => !prev)}
                    className="w-full flex items-center justify-between text-[11.5px] font-semibold text-[#374151] hover:text-[#111827] py-0.5 cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <HelpCircle className="w-3.5 h-3.5 text-[#6B7280]" />
                      ¿Cómo preparar un buen logo para tu catálogo?
                    </span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 text-[#6B7280] transition-transform ${
                        showLogoTips ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {showLogoTips && (
                    <ul className="mt-2.5 space-y-1.5 text-[11.5px] text-[#4B5563] leading-relaxed pl-1">
                      <li>
                        <strong className="text-[#111827]">Medida ideal:</strong>{' '}
                        cuadrado 1:1 de 512×512 px (mínimo 200×200 px) y hasta 2 MB.
                      </li>
                      <li>
                        <strong className="text-[#111827]">Fondo limpio:</strong>{' '}
                        usá PNG con fondo transparente o blanco puro para que se
                        integre prolijo en el encabezado.
                      </li>
                      <li>
                        <strong className="text-[#111827]">Lectura en celular:</strong>{' '}
                        priorizá tu isotipo o iniciales grandes; evitá slogans con
                        letra muy chiquita porque el logo se ve en formato compacto.
                      </li>
                      <li>
                        <strong className="text-[#111827]">Ajuste automático:</strong>{' '}
                        si subís un logo horizontal o vertical, lo centramos sin
                        recortarlo y lo optimizamos para que cargue al instante.
                      </li>
                    </ul>
                  )}
                </div>
              </div>

              {/* Store Name */}
              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1">
                  Nombre del comercio
                </label>
                <input
                  type="text"
                  value={store.name}
                  onChange={(e) => {
                    const nextName = e.target.value;
                    const firstLetter =
                      nextName.trim().charAt(0).toUpperCase() || store.monogram;
                    onUpdateStore({ name: nextName, monogram: firstLetter });
                  }}
                  className="w-full h-11 px-3.5 rounded-xl bg-white border border-[#D1D5DB] text-sm font-medium text-[#111827] focus:outline-none focus:border-[#111827]"
                />
              </div>

              {/* Primary Brand Color (12 Curated Swatches + Custom Color + Editable HEX) */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    <label className="text-xs font-semibold text-[#374151]">
                      Color primario de marca
                    </label>
                    <HelpHint
                      title="Cómo se aplica tu color de marca"
                      summary="Usamos la regla 90/10: el 90% del catálogo queda limpio para destacar tus fotos, y tu color se aplica en botones y pestañas activas."
                      tip="Podés elegir entre 12 colores curados o ingresar el código HEX exacto de tu logo. El contraste del texto (blanco o negro) se calcula automáticamente."
                    />
                  </div>
                  <span
                    className="text-[10px] font-bold px-2 py-0.5 rounded-md"
                    style={{
                      backgroundColor: store.primaryColor,
                      color: getBrandTokens(store.primaryColor, 'minimal')
                        .foreground,
                    }}
                  >
                    Contraste auto ·{' '}
                    {getBrandTokens(store.primaryColor, 'minimal')
                      .foreground === '#111827'
                      ? 'Texto oscuro'
                      : 'Texto claro'}
                  </span>
                </div>

                {/* 12 Professional Swatches Grid */}
                <div className="grid grid-cols-6 gap-2">
                  {BRAND_SWATCHES.map((swatch) => {
                    const active =
                      store.primaryColor.toLowerCase() ===
                      swatch.hex.toLowerCase();
                    const checkFg = getBrandTokens(
                      swatch.hex,
                      'minimal'
                    ).foreground;
                    return (
                      <button
                        key={swatch.hex}
                        type="button"
                        title={swatch.name}
                        onClick={() =>
                          onUpdateStore({ primaryColor: swatch.hex })
                        }
                        aria-label={`Elegir color ${swatch.name} (${swatch.hex})`}
                        className={`h-9 rounded-xl flex items-center justify-center cursor-pointer transition-transform active:scale-95 border border-black/10 ${
                          active ? 'ring-2 ring-offset-2 ring-[#111827]' : ''
                        }`}
                        style={{ backgroundColor: swatch.hex }}
                      >
                        {active && (
                          <Check
                            className="w-4 h-4 stroke-[2.75]"
                            style={{ color: checkFg }}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Custom Color Picker + Editable HEX Field */}
                <div className="flex items-center gap-2 pt-0.5">
                  <label className="relative w-11 h-10 rounded-xl border border-[#D1D5DB] overflow-hidden cursor-pointer shrink-0 shadow-2xs">
                    <input
                      type="color"
                      value={
                        /^#[0-9A-Fa-f]{6}$/.test(store.primaryColor)
                          ? store.primaryColor
                          : '#18181B'
                      }
                      onChange={(e) =>
                        onUpdateStore({
                          primaryColor: e.target.value.toUpperCase(),
                        })
                      }
                      aria-label="Selector de color personalizado"
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                    <span
                      className="block w-full h-full"
                      style={{ backgroundColor: store.primaryColor }}
                    />
                  </label>

                  <div className="flex-1 relative">
                    <input
                      type="text"
                      value={hexDraft}
                      onChange={(e) => handleHexInputChange(e.target.value)}
                      onBlur={() =>
                        setHexDraft(store.primaryColor.toUpperCase())
                      }
                      maxLength={7}
                      spellCheck={false}
                      placeholder="#EA580C"
                      aria-label="Código HEX de color de marca"
                      className="w-full h-10 px-3 rounded-xl bg-[#F8F9FA] border border-[#D1D5DB] focus:bg-white focus:border-[#111827] text-xs font-mono font-bold uppercase text-[#111827] focus:outline-none"
                    />
                    <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-semibold text-[#6B7280]">
                      HEX personalizado
                    </span>
                  </div>
                </div>

                <p className="text-[11px] text-[#6B7280]">
                  Regla 90/10: si elegís un tono brillante (como amarillo), los
                  botones ajustan automáticamente a texto oscuro legible.
                </p>
              </div>

              {/* Transfer Discount % */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-1">
                    <label className="text-xs font-semibold text-[#374151]">
                      Descuento por transferencia / efectivo
                    </label>
                    <HelpHint
                      title="Descuento automático por transferencia"
                      summary="Todos tus productos muestran automáticamente el precio con este descuento bien destacado y el precio de lista tachado debajo."
                      tip="Si vendés al mismo precio con todos los medios de pago, simplemente elegí 0% y el banner promocional se oculta solo."
                    />
                  </div>
                  <span className="text-xs font-bold text-[#111827] tabular-nums">
                    {store.transferDiscountPercent}% OFF
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    max={50}
                    value={store.transferDiscountPercent}
                    onChange={(e) => {
                      const num = Math.min(
                        50,
                        Math.max(0, parseInt(e.target.value, 10) || 0)
                      );
                      onUpdateStore({ transferDiscountPercent: num });
                    }}
                    className="w-20 h-10 px-3 rounded-xl bg-white border border-[#D1D5DB] text-sm font-semibold tabular-nums text-[#111827] focus:outline-none focus:border-[#111827]"
                  />
                  <div className="flex items-center gap-1.5 flex-1">
                    {DISCOUNT_PRESETS.map((pct) => {
                      const active = store.transferDiscountPercent === pct;
                      return (
                        <button
                          key={pct}
                          type="button"
                          onClick={() =>
                            onUpdateStore({ transferDiscountPercent: pct })
                          }
                          className={`flex-1 h-10 rounded-xl border text-xs font-semibold tabular-nums cursor-pointer transition-colors ${
                            active
                              ? 'border-transparent'
                              : 'bg-white border-[#E5E7EB] text-[#4B5563]'
                          }`}
                          style={
                            active
                              ? {
                                  backgroundColor: 'var(--brand-primary)',
                                  color: 'var(--brand-primary-fg)',
                                }
                              : undefined
                          }
                        >
                          {pct}%
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* WhatsApp Phone */}
              <div>
                <div className="flex items-center gap-1 mb-1">
                  <label className="block text-xs font-semibold text-[#374151]">
                    Número de WhatsApp (con código de país)
                  </label>
                  <HelpHint
                    title="Formato correcto de WhatsApp (Argentina)"
                    summary="Es el número al que van a llegar los pedidos y consultas de tus clientes cuando toquen Enviar por WhatsApp."
                    steps={[
                      'Escribí 549 al principio (código de Argentina + indicador móvil).',
                      'Sumá el código de área sin el 0 (ej. 11 para CABA/GBA, 351 para Córdoba, 341 para Rosario).',
                      'Agregá tu número sin el 15 y sin guiones. Ejemplo: 5491158429103.',
                    ]}
                  />
                </div>
                <input
                  type="tel"
                  value={store.whatsappPhone}
                  onChange={(e) =>
                    onUpdateStore({
                      whatsappPhone: e.target.value.replace(/[^\d+ ]/g, ''),
                    })
                  }
                  placeholder="5491155550000"
                  className="w-full h-11 px-3.5 rounded-xl bg-white border border-[#D1D5DB] text-sm tabular-nums text-[#111827] focus:outline-none focus:border-[#111827]"
                />
              </div>

              {/* Multiple Business Branches / Addresses */}
              <div className="pt-3 border-t border-[#F3F4F6] space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#4B5563]" />
                    <label className="text-xs font-semibold text-[#111827]">
                      Sucursales y direcciones ({branches.length})
                    </label>
                    <HelpHint
                      title="Sucursales con mapa interactivo"
                      summary="Tus clientes ven un botón con pin en el Hero que abre Google Maps interactivo con cada local y cómo llegar."
                      tip="Incluí calle, altura y localidad (ej. 'Av. Santa Fe 2840, Palermo, CABA') para que el pin caiga exacto en el mapa."
                    />
                  </div>
                  <button
                    type="button"
                    onClick={openNewBranchForm}
                    className="h-7 px-2.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
                    style={{
                      backgroundColor: 'var(--brand-primary)',
                      color: 'var(--brand-primary-fg)',
                    }}
                  >
                    <Plus className="w-3 h-3" />
                    Agregar sucursal
                  </button>
                </div>

                <div className="space-y-2">
                  {branches.map((branch, idx) => (
                    <div
                      key={branch.id}
                      className="rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] p-3 flex items-start justify-between gap-2"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold text-[#111827] truncate">
                            {branch.name}
                          </span>
                          {idx === 0 && (
                            <span className="px-1.5 py-0.5 rounded bg-white border border-[#E5E7EB] text-[9.5px] font-semibold text-[#4B5563]">
                              Principal
                            </span>
                          )}
                        </div>
                        <p className="text-[11.5px] text-[#4B5563] mt-0.5 leading-snug">
                          {branch.address}
                        </p>
                        {branch.scheduleNote && (
                          <p className="text-[10.5px] text-[#6B7280] mt-0.5">
                            {branch.scheduleNote}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditBranchForm(branch)}
                          aria-label={`Editar ${branch.name}`}
                          className="w-8 h-8 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F3F4F6] text-[#374151] flex items-center justify-center cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        {branches.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleDeleteBranch(branch.id)}
                            aria-label={`Eliminar ${branch.name}`}
                            className="w-8 h-8 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#FEF2F2] hover:border-[#FECACA] hover:text-[#DC2626] text-[#6B7280] flex items-center justify-center cursor-pointer transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Inline Add / Edit Branch Form */}
                {branchFormOpen && (
                  <div className="rounded-xl border-2 border-[#111827] bg-white p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#111827]">
                        {editingBranchId ? 'Editar sucursal' : 'Nueva sucursal'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setBranchFormOpen(false)}
                        className="w-7 h-7 rounded-lg text-[#6B7280] hover:bg-[#F3F4F6] flex items-center justify-center cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-[#374151] mb-1">
                        Nombre de la sucursal
                      </label>
                      <input
                        type="text"
                        value={branchName}
                        onChange={(e) => setBranchName(e.target.value)}
                        placeholder="Ej. Casa Central o Sucursal Belgrano"
                        className="w-full h-10 px-3 rounded-xl bg-[#F8F9FA] border border-[#D1D5DB] focus:bg-white focus:border-[#111827] text-xs font-medium text-[#111827] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-[#374151] mb-1">
                        Dirección completa y localidad
                      </label>
                      <input
                        type="text"
                        value={branchAddress}
                        onChange={(e) => setBranchAddress(e.target.value)}
                        placeholder="Ej. Av. Cabildo 2140, Belgrano, CABA"
                        className="w-full h-10 px-3 rounded-xl bg-[#F8F9FA] border border-[#D1D5DB] focus:bg-white focus:border-[#111827] text-xs text-[#111827] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-[#374151] mb-1">
                        Horario o aclaración (opcional)
                      </label>
                      <input
                        type="text"
                        value={branchScheduleNote}
                        onChange={(e) => setBranchScheduleNote(e.target.value)}
                        placeholder="Ej. Lun a Sáb 10 a 20 hs · Retiro en el acto"
                        className="w-full h-10 px-3 rounded-xl bg-[#F8F9FA] border border-[#D1D5DB] focus:bg-white focus:border-[#111827] text-xs text-[#111827] focus:outline-none"
                      />
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setBranchFormOpen(false)}
                        className="flex-1 h-9 rounded-xl border border-[#E5E7EB] bg-white text-xs font-semibold text-[#4B5563] cursor-pointer"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        onClick={handleSaveBranch}
                        disabled={!branchAddress.trim()}
                        className="flex-1 h-9 rounded-xl text-xs font-semibold cursor-pointer disabled:opacity-45"
                        style={{
                          backgroundColor: 'var(--brand-primary)',
                          color: 'var(--brand-primary-fg)',
                        }}
                      >
                        {editingBranchId ? 'Guardar cambios' : 'Agregar'}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Automatic Day-by-Day Opening Hours */}
              <div className="pt-3 border-t border-[#F3F4F6] space-y-3">
                {(() => {
                  const schedule = store.weeklySchedule ?? DEFAULT_WEEKLY_SCHEDULE;
                  const liveStatus = getStoreOpenStatus(schedule, now);

                  const updateDay = (dayKey: DayKey, patch: Partial<DaySchedule>) => {
                    const nextSchedule = {
                      ...schedule,
                      [dayKey]: {
                        ...schedule[dayKey],
                        ...patch,
                      },
                    };
                    onUpdateStore({
                      weeklySchedule: nextSchedule,
                      scheduleHint: formatScheduleSummary(nextSchedule),
                      isOpen: getStoreOpenStatus(nextSchedule, now).isOpen,
                    });
                  };

                  const copyMondayToWeekdays = () => {
                    const mon = schedule[1];
                    const nextSchedule = {
                      ...schedule,
                      2: { ...mon },
                      3: { ...mon },
                      4: { ...mon },
                      5: { ...mon },
                    };
                    onUpdateStore({
                      weeklySchedule: nextSchedule,
                      scheduleHint: formatScheduleSummary(nextSchedule),
                      isOpen: getStoreOpenStatus(nextSchedule, now).isOpen,
                    });
                  };

                  return (
                    <>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-[#4B5563]" />
                            <h3 className="text-xs font-semibold text-[#111827]">
                              Horarios de atención (automático)
                            </h3>
                            <HelpHint
                              title="Horarios automáticos día por día"
                              summary="Una vez que configurás tus días y horarios, la vidriera muestra sola si el local está Abierto ahora o Cerrado y a qué hora abre o cierra."
                              steps={[
                                'Usá el switch de cada día para indicar si abrís o cerrás esa jornada.',
                                'Cargá la hora de apertura y cierre en formato 24 hs.',
                                'Si hacés horario cortado (mañana y tarde), tocá "+ Cortado" en ese día.',
                                'Tocá "Lun a Vie" para copiar rápido el horario del lunes al resto de la semana hábil.',
                              ]}
                            />
                          </div>
                          <p className="text-[11px] text-[#6B7280] mt-0.5">
                            La vidriera muestra Abierto o Cerrado según la hora actual.
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={copyMondayToWeekdays}
                          title="Copiar el horario del lunes de martes a viernes"
                          className="h-7 px-2 rounded-lg border border-[#E5E7EB] bg-[#F8F9FA] hover:bg-white text-[10.5px] font-semibold text-[#374151] inline-flex items-center gap-1 cursor-pointer shrink-0 whitespace-nowrap"
                        >
                          <Copy className="w-3 h-3" />
                          Lun a Vie
                        </button>
                      </div>

                      {/* Live Auto-Status Preview */}
                      <div className="rounded-xl bg-[#F8F9FA] border border-[#E5E7EB] px-3 py-2.5 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${
                              liveStatus.isOpen ? 'bg-[#16A34A]' : 'bg-[#9CA3AF]'
                            }`}
                          />
                          <div className="min-w-0">
                            <span
                              className={`text-xs font-bold ${
                                liveStatus.isOpen ? 'text-[#15803D]' : 'text-[#4B5563]'
                              }`}
                            >
                              {liveStatus.label}
                            </span>
                            <span className="text-[11px] text-[#6B7280] ml-1.5">
                              · {liveStatus.detail}
                            </span>
                          </div>
                        </div>
                        <span className="text-[11px] font-semibold text-[#6B7280] tabular-nums shrink-0">
                          {now.toLocaleTimeString('es-AR', {
                            hour: '2-digit',
                            minute: '2-digit',
                            hour12: false,
                          })}{' '}
                          hs
                        </span>
                      </div>

                      {/* Day-by-Day Rows */}
                      <div className="space-y-2">
                        {ORDERED_DAYS.map((dayMeta) => {
                          const day = schedule[dayMeta.key] ?? DEFAULT_WEEKLY_SCHEDULE[dayMeta.key];
                          const isToday = now.getDay() === dayMeta.key;

                          return (
                            <div
                              key={dayMeta.key}
                              className={`rounded-xl border px-3 py-2.5 transition-colors ${
                                day.enabled
                                  ? 'bg-white border-[#E5E7EB]'
                                  : 'bg-[#F8F9FA] border-[#F1F3F5]'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <span
                                    className={`text-xs font-semibold ${
                                      day.enabled ? 'text-[#111827]' : 'text-[#9CA3AF]'
                                    }`}
                                  >
                                    {dayMeta.label}
                                  </span>
                                  {isToday && (
                                    <span
                                      className="text-[10px] font-bold px-1.5 py-0.5 rounded-md"
                                      style={{
                                        backgroundColor: 'var(--brand-primary-soft)',
                                        color: 'var(--brand-primary)',
                                      }}
                                    >
                                      Hoy
                                    </span>
                                  )}
                                </div>

                                <div className="flex items-center gap-2 shrink-0">
                                  {day.enabled && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateDay(dayMeta.key, {
                                          secondShift: !day.secondShift,
                                          open2: day.open2 || '16:00',
                                          close2: day.close2 || '20:00',
                                        })
                                      }
                                      className={`h-6 px-2 rounded-md text-[10.5px] font-semibold transition-colors cursor-pointer ${
                                        day.secondShift
                                          ? 'bg-[#111827] text-white'
                                          : 'bg-[#F3F4F6] text-[#6B7280] hover:text-[#111827]'
                                      }`}
                                    >
                                      {day.secondShift ? 'Cortado ✓' : '+ Cortado'}
                                    </button>
                                  )}

                                  <button
                                    type="button"
                                    role="switch"
                                    aria-checked={day.enabled}
                                    aria-label={`Atención día ${dayMeta.label}`}
                                    onClick={() =>
                                      updateDay(dayMeta.key, { enabled: !day.enabled })
                                    }
                                    className={`w-10 h-6 rounded-full p-0.5 transition-colors cursor-pointer ${
                                      day.enabled ? 'bg-[#16A34A]' : 'bg-[#D1D5DB]'
                                    }`}
                                  >
                                    <span
                                      className={`block w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                                        day.enabled ? 'translate-x-4' : 'translate-x-0'
                                      }`}
                                    />
                                  </button>
                                </div>
                              </div>

                              {day.enabled ? (
                                <div className="mt-2 space-y-1.5">
                                  <div className="flex items-center gap-2">
                                    {day.secondShift && (
                                      <span className="text-[10.5px] font-medium text-[#6B7280] w-11 shrink-0">
                                        Mañana
                                      </span>
                                    )}
                                    <input
                                      type="time"
                                      aria-label={`Apertura ${dayMeta.label}`}
                                      value={day.open}
                                      onChange={(e) =>
                                        updateDay(dayMeta.key, { open: e.target.value })
                                      }
                                      className="flex-1 h-9 px-2.5 rounded-lg bg-[#F8F9FA] border border-[#E5E7EB] text-xs font-semibold tabular-nums text-[#111827] focus:bg-white focus:border-[#111827] focus:outline-none"
                                    />
                                    <span className="text-[11px] text-[#9CA3AF]">a</span>
                                    <input
                                      type="time"
                                      aria-label={`Cierre ${dayMeta.label}`}
                                      value={day.close}
                                      onChange={(e) =>
                                        updateDay(dayMeta.key, { close: e.target.value })
                                      }
                                      className="flex-1 h-9 px-2.5 rounded-lg bg-[#F8F9FA] border border-[#E5E7EB] text-xs font-semibold tabular-nums text-[#111827] focus:bg-white focus:border-[#111827] focus:outline-none"
                                    />
                                  </div>

                                  {day.secondShift && (
                                    <div className="flex items-center gap-2">
                                      <span className="text-[10.5px] font-medium text-[#6B7280] w-11 shrink-0">
                                        Tarde
                                      </span>
                                      <input
                                        type="time"
                                        aria-label={`Apertura tarde ${dayMeta.label}`}
                                        value={day.open2 ?? '16:00'}
                                        onChange={(e) =>
                                          updateDay(dayMeta.key, { open2: e.target.value })
                                        }
                                        className="flex-1 h-9 px-2.5 rounded-lg bg-[#F8F9FA] border border-[#E5E7EB] text-xs font-semibold tabular-nums text-[#111827] focus:bg-white focus:border-[#111827] focus:outline-none"
                                      />
                                      <span className="text-[11px] text-[#9CA3AF]">a</span>
                                      <input
                                        type="time"
                                        aria-label={`Cierre tarde ${dayMeta.label}`}
                                        value={day.close2 ?? '20:00'}
                                        onChange={(e) =>
                                          updateDay(dayMeta.key, { close2: e.target.value })
                                        }
                                        className="flex-1 h-9 px-2.5 rounded-lg bg-[#F8F9FA] border border-[#E5E7EB] text-xs font-semibold tabular-nums text-[#111827] focus:bg-white focus:border-[#111827] focus:outline-none"
                                      />
                                    </div>
                                  )}
                                </div>
                              ) : (
                                <p className="mt-1 text-[11px] text-[#9CA3AF]">
                                  Cerrado todo el día
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </>
                  );
                })()}
              </div>
            </div>

            {/* Contextual PRO Features Integrated in Mi Negocio */}
            {/* 1. Botón "Avisame cuando vuelva" (Sin stock) */}
            <div
              onClick={() => {
                if (!isPro) setUpsellFeature('restock_alert');
              }}
              className={`bg-white border border-[#E5E7EB] rounded-2xl p-4 text-[#111827] transition-opacity ${
                !isPro ? 'opacity-75 cursor-pointer' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5 min-w-0">
                  <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5"
                    style={{
                      backgroundColor: '#F0FDF4',
                      color: '#16A34A',
                    }}
                  >
                    <Bell className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <h3 className="text-xs font-bold text-[#111827]">
                        Botón "Avisame cuando vuelva"
                      </h3>
                      {!isPro && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#FEF3C7] text-[#92400E] text-[9.5px] font-extrabold leading-none">
                          <Lock className="w-2.5 h-2.5" />
                          PRO
                        </span>
                      )}
                    </div>
                    <p className="text-[11.5px] text-[#6B7280] mt-0.5 leading-snug">
                      En productos sin stock, muestra un botón a tu WhatsApp
                      para captar demanda en lugar de perder la venta.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={isPro && store.restockAlertEnabled !== false}
                  aria-label="Activar botón Avisame cuando vuelva"
                  onClick={(e) => {
                    e.stopPropagation();
                    runPro('restock_alert', () => {
                      const next = !(store.restockAlertEnabled !== false);
                      onUpdateStore({ restockAlertEnabled: next });
                      onNotify(
                        next
                          ? 'Botón "Avisame cuando vuelva" activado'
                          : 'Botón "Avisame cuando vuelva" pausado'
                      );
                    });
                  }}
                  className={`w-10 h-6 rounded-full p-0.5 transition-colors cursor-pointer shrink-0 ${
                    isPro && store.restockAlertEnabled !== false
                      ? 'bg-[#16A34A]'
                      : 'bg-[#D1D5DB]'
                  }`}
                >
                  <span
                    className={`block w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                      isPro && store.restockAlertEnabled !== false
                        ? 'translate-x-4'
                        : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>

            {/* 2. Reporte mensual de visitas y pedidos */}
            <section
              onClick={() => {
                if (!isPro) setUpsellFeature('monthly_metrics');
              }}
              className={`bg-white border border-[#E5E7EB] rounded-2xl p-4 space-y-3 text-[#111827] transition-opacity ${
                !isPro ? 'opacity-75 cursor-pointer' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <BarChart3 className="w-4 h-4 text-[#4B5563]" />
                    <h3 className="text-xs font-bold text-[#111827]">
                      Reporte mensual de visitas y pedidos
                    </h3>
                    {!isPro && (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#FEF3C7] text-[#92400E] text-[9.5px] font-extrabold leading-none">
                        <Lock className="w-2.5 h-2.5" />
                        PRO
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#6B7280] mt-0.5">
                    {formatMonthLabel(metrics.monthKey)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    runPro('monthly_metrics', handleCopyReport);
                  }}
                  className="h-8 px-2.5 rounded-lg border border-[#E5E7EB] bg-[#F8F9FA] hover:bg-white text-[11px] font-semibold text-[#111827] inline-flex items-center gap-1 cursor-pointer shrink-0"
                >
                  {!isPro ? (
                    <>
                      <Lock className="w-3 h-3 text-[#6B7280]" />
                      Ver reporte
                    </>
                  ) : copiedReport ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                      Copiado
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-[#6B7280]" />
                      Copiar reporte
                    </>
                  )}
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-xl bg-[#F8F9FA] border border-[#E5E7EB] p-2.5">
                  <div className="flex items-center gap-1 text-[10.5px] font-medium text-[#6B7280]">
                    <Eye className="w-3 h-3 shrink-0" />
                    <span className="truncate">Visitas</span>
                  </div>
                  <div
                    className={`mt-1 text-xl font-extrabold text-[#111827] tabular-nums ${
                      !isPro ? 'blur-[3px] select-none' : ''
                    }`}
                  >
                    {metrics.visits}
                  </div>
                </div>

                <div className="rounded-xl bg-[#F8F9FA] border border-[#E5E7EB] p-2.5">
                  <div className="flex items-center gap-1 text-[10.5px] font-medium text-[#6B7280]">
                    <MessageCircle className="w-3 h-3 shrink-0 text-[#16A34A]" />
                    <span className="truncate">Pedidos WA</span>
                  </div>
                  <div
                    className={`mt-1 text-xl font-extrabold text-[#111827] tabular-nums ${
                      !isPro ? 'blur-[3px] select-none' : ''
                    }`}
                  >
                    {metrics.whatsappOrders}
                  </div>
                </div>

                <div className="rounded-xl bg-[#F8F9FA] border border-[#E5E7EB] p-2.5">
                  <div className="flex items-center gap-1 text-[10.5px] font-medium text-[#6B7280]">
                    <Bell className="w-3 h-3 shrink-0" />
                    <span className="truncate">Avisos</span>
                  </div>
                  <div
                    className={`mt-1 text-xl font-extrabold text-[#111827] tabular-nums ${
                      !isPro ? 'blur-[3px] select-none' : ''
                    }`}
                  >
                    {metrics.restockRequests}
                  </div>
                </div>
              </div>
            </section>

            {/* 3. Kit Vidriera 24/7 (Cartel QR imprimible) */}
            <button
              type="button"
              onClick={() => runPro('qr_poster', () => setQrModalOpen(true))}
              className={`w-full bg-white border border-[#E5E7EB] hover:border-[#D1D5DB] rounded-2xl p-3.5 flex items-center gap-3 text-left cursor-pointer transition-all text-[#111827] ${
                !isPro ? 'opacity-75' : ''
              }`}
            >
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: 'var(--brand-primary-soft)',
                  color: 'var(--brand-primary)',
                }}
              >
                <QrCode className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[12.5px] font-bold text-[#111827]">
                    Kit "Vidriera 24/7" (Cartel QR)
                  </span>
                  {!isPro && (
                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#FEF3C7] text-[#92400E] text-[9.5px] font-extrabold leading-none">
                      <Lock className="w-2.5 h-2.5" />
                      PRO
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-[#6B7280] mt-0.5 leading-snug">
                  Descargá o imprimí tu cartel QR para pegar en la vidriera.
                </p>
              </div>
              <ChevronRight className="w-4 h-4 text-[#9CA3AF] shrink-0" />
            </button>

            {/* Reset Demos Card */}
            <div className="bg-white border border-[#E5E7EB] rounded-2xl p-4 text-[#111827]">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-xs font-semibold text-[#111827]">
                    Datos guardados en este navegador
                  </h3>
                  <p className="text-[11.5px] text-[#6B7280] mt-0.5">
                    Los cambios se guardan automáticamente en tu dispositivo.
                  </p>
                </div>
              </div>

              {!confirmingReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmingReset(true)}
                  className="mt-3 w-full h-10 px-3.5 rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] hover:bg-white text-xs font-semibold text-[#374151] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Restaurar demos originales
                </button>
              ) : (
                <div className="mt-3 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmingReset(false)}
                    className="flex-1 h-10 rounded-xl border border-[#E5E7EB] bg-white text-xs font-semibold text-[#4B5563] cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onResetDemos();
                      setConfirmingReset(false);
                    }}
                    className="flex-1 h-10 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-semibold cursor-pointer"
                  >
                    Confirmar reset
                  </button>
                </div>
              )}
            </div>

            {/* Quiet DM2 Labs Support Footer */}
            <div
              className="pt-2 pb-1 text-center text-[11.5px] flex items-center justify-center gap-2 flex-wrap"
              style={{ color: 'var(--app-ink-muted)' }}
            >
              <span>
                Plataforma por{' '}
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
                className="inline-flex items-center gap-1 font-semibold underline underline-offset-2 hover:opacity-80 cursor-pointer"
                style={{ color: 'var(--app-ink)' }}
              >
                <LifeBuoy className="w-3 h-3" />
                Asistencia
              </button>
            </div>
          </div>
        ) : (
          <AdminHelpTab
            onGoToProducts={() => setActiveTab('products')}
            onOpenNewProduct={() => {
              setActiveTab('products');
              setEditingProduct(null);
              setFormOpen(true);
            }}
            onGoToBusiness={() => setActiveTab('business')}
            onOpenSupport={onOpenSupport}
          />
        )}
      </main>

      <AdminProductFormSheet
        isOpen={formOpen}
        editingProduct={editingProduct}
        store={store}
        onClose={() => setFormOpen(false)}
        onSave={onSaveProduct}
        onDelete={onDeleteProduct}
        onCreateCategory={onAddCategory}
      />

      <CategoryManagerModal
        isOpen={categoryModalOpen}
        store={store}
        onClose={() => setCategoryModalOpen(false)}
        onAddCategory={onAddCategory}
        onRenameCategory={onRenameCategory}
        onDeleteCategory={onDeleteCategory}
      />

      <StoryPosterModal
        isOpen={storyModalOpen}
        store={store}
        initialProductId={storyProductId}
        onClose={() => setStoryModalOpen(false)}
        onNotify={onNotify}
      />

      <BulkPriceSheet
        isOpen={bulkPriceOpen}
        store={store}
        onClose={() => setBulkPriceOpen(false)}
        onApply={onBulkAdjustPrices}
      />

      <QrPosterModal
        isOpen={qrModalOpen}
        store={store}
        onClose={() => setQrModalOpen(false)}
        onNotify={onNotify}
      />

      <ProUpsellModal
        feature={upsellFeature}
        store={store}
        onClose={() => setUpsellFeature(null)}
        onRequestUpgrade={onRequestUpgrade}
        onSimulatePremium={() => {
          onChangeSimulatedPlan('premium');
          onNotify('Simulador cambiado a Plan Premium');
        }}
      />
    </div>
  );
}
