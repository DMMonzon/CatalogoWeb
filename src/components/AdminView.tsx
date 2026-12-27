import { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  Clock,
  Copy,
  Crown,
  FileDown,
  HelpCircle,
  ImagePlus,
  KeyRound,
  LifeBuoy,
  Package,
  Pencil,
  Percent,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Store,
  Trash2,
  X,
} from 'lucide-react';
import {
  DayKey,
  DaySchedule,
  MonthlyStoreMetrics,
  Product,
  StoreConfig,
} from '../types';
import { formatARS } from '../utils/format';
import { processLogoFile } from '../utils/image';
import { downloadStorePriceListPdf } from '../utils/pdfPriceList';
import {
  DEFAULT_WEEKLY_SCHEDULE,
  formatScheduleSummary,
  getStoreOpenStatus,
  ORDERED_DAYS,
} from '../utils/schedule';
import { AdminHelpTab } from './AdminHelpTab';
import { AdminProductFormSheet } from './AdminProductFormSheet';
import { AdminProTab } from './AdminProTab';
import { BulkPriceSheet, RoundingStep } from './BulkPriceSheet';
import { HelpHint } from './HelpHint';
import { ProductVisual } from './ProductVisual';
import { QrPosterModal } from './QrPosterModal';
import { StoreLogoMark } from './StoreLogoMark';
import { StoryPosterModal } from './StoryPosterModal';

interface AdminViewProps {
  store: StoreConfig;
  now: Date;
  metrics: MonthlyStoreMetrics;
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
  onResetDemos: () => void;
  onOpenSupport: () => void;
  onNotify: (message: string) => void;
}

const BRAND_SWATCHES = [
  '#18181B',
  '#EA580C',
  '#1D4ED8',
  '#0F766E',
  '#7C3AED',
  '#BE123C',
  '#15803D',
];

const DISCOUNT_PRESETS = [0, 10, 15, 20];

export function AdminView({
  store,
  now,
  metrics,
  isUnlocked,
  onUnlock,
  onBackToStorefront,
  onUpdateStore,
  onToggleStock,
  onUpdateInlinePrice,
  onBulkAdjustPrices,
  onSaveProduct,
  onDeleteProduct,
  onResetDemos,
  onOpenSupport,
  onNotify,
}: AdminViewProps) {
  const [activeTab, setActiveTab] = useState<
    'products' | 'business' | 'pro' | 'help'
  >('products');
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
  const [storyProductId, setStoryProductId] = useState<string | null>(null);
  const [storyModalOpen, setStoryModalOpen] = useState(false);
  const [bulkPriceOpen, setBulkPriceOpen] = useState(false);
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const logoInputRef = useRef<HTMLInputElement | null>(null);

  const handleDownloadPdf = () => {
    downloadStorePriceListPdf(store);
    onNotify('Lista de precios descargada en PDF');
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
      <div className="min-h-[calc(100vh-34px)] bg-[#F8F9FA] px-5 py-8 flex flex-col justify-between">
        <div>
          <button
            type="button"
            onClick={onBackToStorefront}
            className="inline-flex items-center gap-1.5 h-10 px-3 -ml-3 rounded-xl text-xs font-semibold text-[#4B5563] hover:text-[#111827] hover:bg-white cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Volver a la vidriera
          </button>
        </div>

        <div className="bg-white border border-[#E5E7EB] rounded-3xl p-6 space-y-5 my-auto">
          <div className="flex items-center gap-3">
            <StoreLogoMark
              name={store.name}
              monogram={store.monogram}
              logoUrl={store.logoUrl}
              size="lg"
            />
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-[#6B7280]">
                Acceso rápido · /admin
              </p>
              <h1 className="text-lg font-bold text-[#111827] truncate">
                {store.name}
              </h1>
            </div>
          </div>

          <p className="text-sm text-[#4B5563] leading-relaxed">
            Administrá stock con un toque, actualizá precios en línea y probá
            cómo se adapta tu marca blanca cambiando nombre, color primario o
            descuentos en vivo.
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
              className="w-full h-11 px-4 rounded-xl bg-white border border-[#E5E7EB] hover:bg-[#F8F9FA] text-xs font-semibold text-[#4B5563] cursor-pointer"
            >
              Seguir viendo el catálogo
            </button>
          </div>
        </div>

        <p className="text-center text-[11px] text-[#6B7280] pt-4">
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
    <div className="min-h-[calc(100vh-34px)] bg-[#F8F9FA] pb-12">
      {/* Sticky Admin Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#E5E7EB]">
        <div className="px-4 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onBackToStorefront}
              aria-label="Volver a la vidriera"
              className="w-10 h-10 rounded-xl border border-[#E5E7EB] bg-white hover:bg-[#F8F9FA] flex items-center justify-center text-[#111827] cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <h1 className="text-[15px] font-bold text-[#111827] leading-tight">
                Panel Admin
              </h1>
              <p className="text-[11.5px] text-[#6B7280] truncate">
                {store.name}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onBackToStorefront}
            className="h-9 px-3 rounded-xl border border-[#E5E7EB] bg-white hover:bg-[#F8F9FA] text-xs font-semibold text-[#111827] cursor-pointer whitespace-nowrap shrink-0"
          >
            Ver vidriera
          </button>
        </div>

        {/* Admin Tabs */}
        <div className="px-4 pb-3">
          <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[#F3F4F6]">
            <button
              type="button"
              onClick={() => setActiveTab('products')}
              className={`h-9 px-1.5 rounded-lg text-[11.5px] font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'products'
                  ? 'shadow-xs'
                  : 'text-[#6B7280] hover:text-[#111827]'
              }`}
              style={
                activeTab === 'products'
                  ? {
                      backgroundColor: 'var(--brand-primary)',
                      color: 'var(--brand-primary-fg)',
                    }
                  : undefined
              }
            >
              <Package className="w-3.5 h-3.5 shrink-0" />
              <span>Productos</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('business')}
              className={`h-9 px-1.5 rounded-lg text-[11.5px] font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'business'
                  ? 'shadow-xs'
                  : 'text-[#6B7280] hover:text-[#111827]'
              }`}
              style={
                activeTab === 'business'
                  ? {
                      backgroundColor: 'var(--brand-primary)',
                      color: 'var(--brand-primary-fg)',
                    }
                  : undefined
              }
            >
              <Store className="w-3.5 h-3.5 shrink-0" />
              <span>Negocio</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('pro')}
              className={`h-9 px-1.5 rounded-lg text-[11.5px] font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'pro'
                  ? 'shadow-xs'
                  : 'text-[#6B7280] hover:text-[#111827]'
              }`}
              style={
                activeTab === 'pro'
                  ? {
                      backgroundColor: 'var(--brand-primary)',
                      color: 'var(--brand-primary-fg)',
                    }
                  : undefined
              }
            >
              <Crown className="w-3.5 h-3.5 shrink-0" />
              <span>Pro</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('help')}
              className={`h-9 px-1.5 rounded-lg text-[11.5px] font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === 'help'
                  ? 'shadow-xs'
                  : 'text-[#6B7280] hover:text-[#111827]'
              }`}
              style={
                activeTab === 'help'
                  ? {
                      backgroundColor: 'var(--brand-primary)',
                      color: 'var(--brand-primary-fg)',
                    }
                  : undefined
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
            {/* Search + New Product */}
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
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
                onClick={() => {
                  setEditingProduct(null);
                  setFormOpen(true);
                }}
                className="h-10 px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
                style={{
                  backgroundColor: 'var(--brand-primary)',
                  color: 'var(--brand-primary-fg)',
                }}
              >
                <Plus className="w-4 h-4" />
                Nuevo Producto
              </button>
            </div>

            {/* Pro Quick Actions Bar (Bulk % + 1-Click PDF) */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setBulkPriceOpen(true)}
                className="h-9 px-3 rounded-xl bg-white border border-[#E5E7EB] hover:border-[#D1D5DB] text-[11.5px] font-semibold text-[#111827] inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
              >
                <Percent className="w-3.5 h-3.5 text-[#4B5563]" />
                <span>Ajuste masivo %</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadPdf}
                className="h-9 px-3 rounded-xl bg-white border border-[#E5E7EB] hover:border-[#D1D5DB] text-[11.5px] font-semibold text-[#111827] inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
              >
                <FileDown className="w-3.5 h-3.5 text-[#4B5563]" />
                <span>Lista en PDF</span>
              </button>
            </div>

            {/* Compact Stock Summary + Contextual Help */}
            <div className="flex items-center justify-between text-[11.5px] text-[#6B7280] px-0.5 gap-2">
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
              <span className="tabular-nums shrink-0 font-medium text-[#374151]">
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
                              ? ` · ${product.variants.length} variantes`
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
                            onClick={() => {
                              setStoryProductId(product.id);
                              setStoryModalOpen(true);
                            }}
                            title="Crear placa 9:16 para Estado o Historia"
                            className="h-8 px-2.5 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F8F9FA] text-[11.5px] font-semibold text-[#111827] inline-flex items-center gap-1 cursor-pointer shrink-0"
                          >
                            <Sparkles className="w-3 h-3" style={{ color: 'var(--brand-primary)' }} />
                            Placa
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
                <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6 text-center text-xs text-[#6B7280]">
                  No hay productos que coincidan con "{searchQuery}".
                </div>
              )}
            </div>
          </div>
        ) : activeTab === 'business' ? (
          /* Tab Mi Negocio */
          <div className="space-y-4">
            <div className="bg-white border border-[#E5E7EB] rounded-2xl p-4 space-y-4">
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

              {/* Primary Brand Color */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-1">
                    <label className="text-xs font-semibold text-[#374151]">
                      Color primario de marca
                    </label>
                    <HelpHint
                      title="Cómo se aplica tu color de marca"
                      summary="Usamos la regla 90/10: el 90% del catálogo queda en blancos y grises limpios para destacar tus fotos, y tu color se usa solo en botones y pestañas activas."
                      tip="Podés elegir cualquier color (incluso claros como amarillo o celeste): el contraste del texto se ajusta automáticamente para que siempre se lea bien."
                    />
                  </div>
                  <span className="text-[11px] font-mono text-[#6B7280] uppercase">
                    {store.primaryColor}
                  </span>
                </div>

                <div className="flex items-center gap-2.5">
                  <label className="relative w-11 h-11 rounded-xl border border-[#D1D5DB] overflow-hidden cursor-pointer shrink-0">
                    <input
                      type="color"
                      value={store.primaryColor}
                      onChange={(e) =>
                        onUpdateStore({ primaryColor: e.target.value })
                      }
                      aria-label="Elegir color primario"
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                    <span
                      className="block w-full h-full"
                      style={{ backgroundColor: store.primaryColor }}
                    />
                  </label>

                  <div className="flex items-center gap-1.5 flex-wrap">
                    {BRAND_SWATCHES.map((swatch) => {
                      const active =
                        store.primaryColor.toLowerCase() === swatch.toLowerCase();
                      return (
                        <button
                          key={swatch}
                          type="button"
                          onClick={() => onUpdateStore({ primaryColor: swatch })}
                          aria-label={`Elegir color ${swatch}`}
                          className={`w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer transition-transform active:scale-95 ${
                            active ? 'ring-2 ring-offset-2 ring-[#111827]' : ''
                          }`}
                          style={{ backgroundColor: swatch }}
                        >
                          {active && <Check className="w-3.5 h-3.5 text-white" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <p className="mt-2 text-[11px] text-[#6B7280]">
                  Regla 90/10: el color solo se aplica en acentos clave y el
                  contraste del texto se ajusta automáticamente.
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

              {/* Address */}
              <div>
                <label className="block text-xs font-semibold text-[#374151] mb-1">
                  Dirección para retiros
                </label>
                <input
                  type="text"
                  value={store.address}
                  onChange={(e) => onUpdateStore({ address: e.target.value })}
                  className="w-full h-11 px-3.5 rounded-xl bg-white border border-[#D1D5DB] text-sm text-[#111827] focus:outline-none focus:border-[#111827]"
                />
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

            {/* Reset Demos Card */}
            <div className="bg-white border border-[#E5E7EB] rounded-2xl p-4">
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
            <div className="pt-2 pb-1 text-center text-[11.5px] text-[#6B7280] flex items-center justify-center gap-2 flex-wrap">
              <span>
                Plataforma por{' '}
                <strong className="font-semibold text-[#374151]">DM2 Labs</strong>
              </span>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={onOpenSupport}
                className="inline-flex items-center gap-1 font-semibold text-[#111827] underline underline-offset-2 hover:opacity-80 cursor-pointer"
              >
                <LifeBuoy className="w-3 h-3" />
                Asistencia
              </button>
            </div>
          </div>
        ) : activeTab === 'pro' ? (
          <AdminProTab
            store={store}
            metrics={metrics}
            onOpenStoryGenerator={() => {
              setStoryProductId(store.products[0]?.id ?? null);
              setStoryModalOpen(true);
            }}
            onOpenBulkPrice={() => setBulkPriceOpen(true)}
            onOpenQrPoster={() => setQrModalOpen(true)}
            onDownloadPdf={handleDownloadPdf}
            onNotify={onNotify}
          />
        ) : (
          <AdminHelpTab
            onGoToProducts={() => setActiveTab('products')}
            onOpenNewProduct={() => {
              setActiveTab('products');
              setEditingProduct(null);
              setFormOpen(true);
            }}
            onGoToBusiness={() => setActiveTab('business')}
            onGoToPro={() => setActiveTab('pro')}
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
    </div>
  );
}
