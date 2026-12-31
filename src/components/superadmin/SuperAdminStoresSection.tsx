import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  BarChart3,
  Calendar,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  CreditCard,
  Globe,
  LogIn,
  Mail,
  MessageCircle,
  Package,
  PauseCircle,
  Pencil,
  Phone,
  PlayCircle,
  Plus,
  Search,
  StickyNote,
  Trash2,
  User,
  X,
} from 'lucide-react';
import {
  build14DaySeries,
  getStoreAccessUsername,
  getStoreSaas,
  PLAN_PRICES,
  PLAN_PRODUCT_LIMITS,
} from '../../data/superadmin';
import {
  AccountStatus,
  MonthlyStoreMetrics,
  PaymentStatus,
  SimulatedPlan,
  StoreConfig,
  StoreSaasMeta,
} from '../../types';
import { formatARS } from '../../utils/format';
import { DEFAULT_WEEKLY_SCHEDULE } from '../../utils/schedule';
import { StoreLogoMark } from '../StoreLogoMark';

interface SuperAdminStoresSectionProps {
  stores: StoreConfig[];
  metricsByKey: Record<string, MonthlyStoreMetrics>;
  currentMonthKey: string;
  openNewModalSignal: number;
  onCreateStore: (newStore: StoreConfig) => void;
  onUpdateStoreSaas: (storeId: string, patch: Partial<StoreSaasMeta>) => void;
  onToggleStoreStatus: (storeId: string, nextStatus: AccountStatus) => void;
  onDeleteStore: (storeId: string) => void;
  onImpersonateStore: (storeId: string) => void;
  onOpenStoreMetrics: (storeId: string) => void;
}

type FilterKey = 'all' | 'active' | 'suspended' | 'premium';

const PAYMENT_LABEL: Record<
  PaymentStatus,
  { text: string; color: string; dot: string }
> = {
  up_to_date: {
    text: 'Al día',
    color: 'text-[#16A34A]',
    dot: 'bg-[#16A34A]',
  },
  due_soon: {
    text: 'Por vencer',
    color: 'text-[#D97706]',
    dot: 'bg-[#D97706]',
  },
  overdue: {
    text: 'Vencido',
    color: 'text-[#DC2626]',
    dot: 'bg-[#DC2626]',
  },
};

function computeNextDueDate(billingDay: number): string {
  const now = new Date();
  const safeDay = Math.min(28, Math.max(1, billingDay));
  const candidate = new Date(now.getFullYear(), now.getMonth(), safeDay);
  if (candidate.getTime() < now.getTime()) {
    candidate.setMonth(candidate.getMonth() + 1);
  }
  const y = candidate.getFullYear();
  const m = String(candidate.getMonth() + 1).padStart(2, '0');
  const d = String(candidate.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatDateDMY(isoDate: string): string {
  const [y, m, d] = isoDate.split('-');
  if (!y || !m || !d) return isoDate;
  return `${d}/${m}/${y}`;
}

function formatRelativeAccess(isoString: string): string {
  const ts = Date.parse(isoString);
  if (Number.isNaN(ts)) return 'Sin registros';
  const diffMins = Math.max(0, Math.round((Date.now() - ts) / 60000));
  if (diffMins < 2) return 'Hace un momento';
  if (diffMins < 60) return `Hace ${diffMins} min`;
  const diffHours = Math.round(diffMins / 60);
  if (diffHours < 24) return `Hace ${diffHours} h`;
  const diffDays = Math.round(diffHours / 24);
  return `Hace ${diffDays} día${diffDays > 1 ? 's' : ''}`;
}

export function SuperAdminStoresSection({
  stores,
  metricsByKey,
  currentMonthKey,
  openNewModalSignal,
  onCreateStore,
  onUpdateStoreSaas,
  onToggleStoreStatus,
  onDeleteStore,
  onImpersonateStore,
  onOpenStoreMetrics,
}: SuperAdminStoresSectionProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FilterKey>('all');
  const [selectedStoreId, setSelectedStoreId] = useState<string | null>(null);
  const [newModalOpen, setNewModalOpen] = useState(false);
  const [editingStoreId, setEditingStoreId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<StoreConfig | null>(null);

  useEffect(() => {
    if (openNewModalSignal > 0) {
      setNewModalOpen(true);
    }
  }, [openNewModalSignal]);

  const selectedStore = useMemo(
    () =>
      selectedStoreId
        ? stores.find((s) => s.id === selectedStoreId) ?? null
        : null,
    [stores, selectedStoreId]
  );

  // If the selected store was deleted, return to list
  useEffect(() => {
    if (selectedStoreId && !selectedStore) {
      setSelectedStoreId(null);
    }
  }, [selectedStoreId, selectedStore]);

  const filteredStores = useMemo(() => {
    const q = search.trim().toLowerCase();
    return stores.filter((store) => {
      const saas = getStoreSaas(store);
      if (filter === 'active' && saas.status !== 'active') return false;
      if (filter === 'suspended' && saas.status !== 'suspended') return false;
      if (filter === 'premium' && saas.plan !== 'premium') return false;
      if (!q) return true;
      return (
        store.name.toLowerCase().includes(q) ||
        store.industry.toLowerCase().includes(q) ||
        saas.ownerEmail.toLowerCase().includes(q) ||
        saas.subdomain.toLowerCase().includes(q) ||
        (saas.customDomain ?? '').toLowerCase().includes(q)
      );
    });
  }, [stores, search, filter]);

  const editingStore = useMemo(
    () => stores.find((s) => s.id === editingStoreId) ?? null,
    [stores, editingStoreId]
  );

  const counts = useMemo(() => {
    let active = 0;
    let suspended = 0;
    let premium = 0;
    stores.forEach((s) => {
      const saas = getStoreSaas(s);
      if (saas.status === 'active') active += 1;
      else suspended += 1;
      if (saas.plan === 'premium') premium += 1;
    });
    return { all: stores.length, active, suspended, premium };
  }, [stores]);

  const openDetail = (storeId: string) => {
    setSelectedStoreId(storeId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-4">
      {selectedStore ? (
        <StoreDetailScreen
          store={selectedStore}
          metricsByKey={metricsByKey}
          currentMonthKey={currentMonthKey}
          canDelete={stores.length > 1}
          onBack={() => setSelectedStoreId(null)}
          onEdit={() => setEditingStoreId(selectedStore.id)}
          onImpersonate={() => onImpersonateStore(selectedStore.id)}
          onOpenMetrics={() => onOpenStoreMetrics(selectedStore.id)}
          onToggleStatus={(nextStatus) =>
            onToggleStoreStatus(selectedStore.id, nextStatus)
          }
          onMarkPaid={() =>
            onUpdateStoreSaas(selectedStore.id, {
              paymentStatus: 'up_to_date',
              status: 'active',
            })
          }
          onRequestDelete={() => setDeleteTarget(selectedStore)}
        />
      ) : (
        <>
          {/* Search + Filters + New Store CTA */}
          <div className="bg-white border border-[#E5E7EB] rounded-2xl p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="relative flex-1 sm:max-w-sm">
                <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar comercio, rubro, email o dominio..."
                  className="w-full h-10 pl-9 pr-8 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] focus:bg-white focus:border-[#111827] text-xs text-[#111827] placeholder:text-[#6B7280] focus:outline-none"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    aria-label="Limpiar búsqueda"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6B7280] hover:text-[#111827] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setNewModalOpen(true)}
                className="h-10 px-4 rounded-xl bg-[#111827] hover:bg-[#1F2937] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Nuevo Comercio</span>
              </button>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {(
                [
                  { key: 'all', label: `Todos (${counts.all})` },
                  { key: 'active', label: `Activos (${counts.active})` },
                  {
                    key: 'suspended',
                    label: `Suspendidos (${counts.suspended})`,
                  },
                  {
                    key: 'premium',
                    label: `Plan Premium (${counts.premium})`,
                  },
                ] as { key: FilterKey; label: string }[]
              ).map((tab) => {
                const isSelected = filter === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setFilter(tab.key)}
                    className={`h-8 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums border ${
                      isSelected
                        ? 'bg-[#111827] text-white border-[#111827]'
                        : 'bg-[#F9FAFB] text-[#4B5563] border-[#E5E7EB] hover:text-[#111827]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Helper hint */}
          <p className="text-xs text-[#6B7280] px-1">
            Tocá un comercio para abrir su ficha completa, cobrar, suspender o
            ingresar como cliente.
          </p>

          {/* Vertical-Optimized Interactive Store Cards Grid */}
          {filteredStores.length === 0 ? (
            <div className="bg-white border border-[#E5E7EB] rounded-2xl px-6 py-12 text-center space-y-2">
              <p className="text-sm font-semibold text-[#111827]">
                No encontramos comercios con ese filtro
              </p>
              <p className="text-xs text-[#6B7280]">
                Probá limpiando la búsqueda o cargá un nuevo cliente ahora
                mismo.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setFilter('all');
                }}
                className="mt-2 h-9 px-3.5 rounded-xl border border-[#E5E7EB] text-xs font-semibold text-[#111827] hover:bg-[#F9FAFB] cursor-pointer"
              >
                Ver todos los comercios
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredStores.map((store) => {
                const saas = getStoreSaas(store);
                const live = metricsByKey[`${store.id}::${currentMonthKey}`];
                const monthVisits =
                  saas.monthlyVisitsBaseline + (live?.visits ?? 0);
                const monthOrders =
                  saas.monthlyOrdersBaseline + (live?.whatsappOrders ?? 0);
                const paymentInfo = PAYMENT_LABEL[saas.paymentStatus];
                const isSuspended = saas.status === 'suspended';

                return (
                  <button
                    key={store.id}
                    type="button"
                    onClick={() => openDetail(store.id)}
                    className={`w-full text-left bg-white border rounded-2xl p-4 transition-all cursor-pointer hover:border-[#9CA3AF] active:scale-[0.995] flex flex-col gap-3.5 ${
                      isSuspended
                        ? 'border-[#FECACA] bg-[#FEF2F2]/25'
                        : 'border-[#E5E7EB]'
                    }`}
                  >
                    {/* Top Row: Identity + Chevron */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <StoreLogoMark
                          name={store.name}
                          monogram={store.monogram}
                          logoUrl={store.logoUrl}
                          primaryColor={store.primaryColor}
                          useBrandVars={false}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="text-sm font-bold text-[#111827] truncate">
                              {store.name}
                            </h3>
                            {isSuspended && (
                              <span className="px-1.5 py-0.5 rounded bg-[#FEE2E2] text-[#B91C1C] text-[10px] font-bold uppercase tracking-wide shrink-0">
                                Suspendido
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#6B7280] truncate mt-0.5">
                            {store.industry} ·{' '}
                            {saas.customDomain || saas.subdomain}
                          </p>
                        </div>
                      </div>

                      <div className="w-8 h-8 rounded-lg bg-[#F9FAFB] border border-[#E5E7EB] flex items-center justify-center text-[#6B7280] shrink-0">
                        <ChevronRight className="w-4 h-4" />
                      </div>
                    </div>

                    {/* Clean Divider + Compact 3-Column Metric Summary */}
                    <div className="pt-3 border-t border-[#E5E7EB] grid grid-cols-3 gap-2 text-xs">
                      <div className="min-w-0">
                        <span className="block text-[10.5px] text-[#6B7280]">
                          Plan / Abono
                        </span>
                        <span className="block font-semibold text-[#111827] truncate mt-0.5">
                          {saas.plan === 'premium' ? 'Premium' : 'Base'}
                        </span>
                        <span className="block text-[11px] text-[#4B5563] tabular-nums">
                          {formatARS(saas.monthlyPrice)}
                        </span>
                      </div>

                      <div className="min-w-0">
                        <span className="block text-[10.5px] text-[#6B7280]">
                          Estado de pago
                        </span>
                        <span
                          className={`mt-0.5 inline-flex items-center gap-1.5 font-semibold ${paymentInfo.color}`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full shrink-0 ${paymentInfo.dot}`}
                          />
                          {paymentInfo.text}
                        </span>
                        <span className="block text-[11px] text-[#6B7280] tabular-nums">
                          Vto. {formatDateDMY(saas.dueDate)}
                        </span>
                      </div>

                      <div className="min-w-0 text-right tabular-nums">
                        <span className="block text-[10.5px] text-[#6B7280]">
                          Actividad mes
                        </span>
                        <span className="block font-bold text-[#16A34A] mt-0.5">
                          {monthOrders.toLocaleString('es-AR')} WA
                        </span>
                        <span className="block text-[11px] text-[#6B7280]">
                          {monthVisits.toLocaleString('es-AR')} visitas
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Modal: + Nuevo Comercio */}
      {newModalOpen && (
        <NewStoreModal
          onClose={() => setNewModalOpen(false)}
          onCreate={(created) => {
            onCreateStore(created);
            setNewModalOpen(false);
            setSelectedStoreId(created.id);
          }}
        />
      )}

      {/* Drawer: Editar datos bloqueados */}
      {editingStore && (
        <EditStoreDrawer
          store={editingStore}
          onClose={() => setEditingStoreId(null)}
          onSave={(patch) => {
            onUpdateStoreSaas(editingStore.id, patch);
            setEditingStoreId(null);
          }}
        />
      )}

      {/* Modal: Confirmar eliminación */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-[70] bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setDeleteTarget(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-white border border-[#E5E7EB] rounded-2xl p-5 shadow-2xl space-y-4"
          >
            <div className="space-y-1.5">
              <h3 className="text-base font-bold text-[#111827]">
                ¿Eliminar {deleteTarget.name}?
              </h3>
              <p className="text-xs text-[#4B5563] leading-relaxed">
                Se borrará el catálogo, sus productos y su registro de abono en
                la plataforma. Si el cliente solo tiene pago atrasado, te
                conviene usar <strong>Suspender</strong> en su lugar.
              </p>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="h-9 px-3.5 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F9FAFB] text-xs font-semibold text-[#374151] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  const idToDelete = deleteTarget.id;
                  onDeleteStore(idToDelete);
                  setDeleteTarget(null);
                  if (selectedStoreId === idToDelete) {
                    setSelectedStoreId(null);
                  }
                }}
                className="h-9 px-3.5 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-semibold cursor-pointer"
              >
                Sí, eliminar comercio
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* StoreDetailScreen (Vertical-Optimized Cards View)                          */
/* -------------------------------------------------------------------------- */

function StoreDetailScreen({
  store,
  metricsByKey,
  currentMonthKey,
  canDelete,
  onBack,
  onEdit,
  onImpersonate,
  onOpenMetrics,
  onToggleStatus,
  onMarkPaid,
  onRequestDelete,
}: {
  store: StoreConfig;
  metricsByKey: Record<string, MonthlyStoreMetrics>;
  currentMonthKey: string;
  canDelete: boolean;
  onBack: () => void;
  onEdit: () => void;
  onImpersonate: () => void;
  onOpenMetrics: () => void;
  onToggleStatus: (nextStatus: AccountStatus) => void;
  onMarkPaid: () => void;
  onRequestDelete: () => void;
}) {
  const saas = getStoreSaas(store);
  const live = metricsByKey[`${store.id}::${currentMonthKey}`];
  const monthVisits = saas.monthlyVisitsBaseline + (live?.visits ?? 0);
  const monthOrders = saas.monthlyOrdersBaseline + (live?.whatsappOrders ?? 0);
  const conversion =
    monthVisits > 0 ? ((monthOrders / monthVisits) * 100).toFixed(1) : '0.0';

  const paymentInfo = PAYMENT_LABEL[saas.paymentStatus];
  const isSuspended = saas.status === 'suspended';
  const isOverdue = saas.paymentStatus === 'overdue';
  const needsReminder = saas.paymentStatus !== 'up_to_date';

  const cleanPhone = store.whatsappPhone.replace(/[^\d]/g, '');
  const waReminderText = isOverdue
    ? `Hola ${saas.ownerName || store.name}! Te escribimos de DM2 Labs para recordarte que el abono mensual de *${store.name}* (${formatARS(saas.monthlyPrice)}) venció el ${formatDateDMY(saas.dueDate)}. Avisanos cuando transfieras así lo dejamos registrado.`
    : needsReminder
      ? `Hola ${saas.ownerName || store.name}! Te avisamos desde DM2 Labs que el abono mensual de *${store.name}* (${formatARS(saas.monthlyPrice)}) vence el ${formatDateDMY(saas.dueDate)}. ¡Cualquier consulta estamos a disposición!`
      : `Hola ${saas.ownerName || store.name}! Te escribimos del equipo de soporte de DM2 Labs por el catálogo de *${store.name}*.`;
  const waHref = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(
    waReminderText
  )}`;

  const productUsagePct = Math.min(
    100,
    Math.round((store.products.length / Math.max(1, saas.productLimit)) * 100)
  );

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Top Back Bar */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="h-9 px-3 rounded-xl border border-[#E5E7EB] bg-white hover:bg-[#F9FAFB] text-xs font-semibold text-[#111827] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Volver a Comercios</span>
        </button>

        <button
          type="button"
          onClick={onEdit}
          className="h-9 px-3 rounded-xl border border-[#E5E7EB] bg-white hover:bg-[#F9FAFB] text-xs font-semibold text-[#111827] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
        >
          <Pencil className="w-3.5 h-3.5 text-[#4B5563]" />
          <span>Editar datos</span>
        </button>
      </div>

      {/* Store Hero Identity & Primary Actions Card */}
      <section className="bg-white border border-[#E5E7EB] rounded-2xl p-5 space-y-4">
        <div className="flex items-start gap-3.5">
          <StoreLogoMark
            name={store.name}
            monogram={store.monogram}
            logoUrl={store.logoUrl}
            primaryColor={store.primaryColor}
            useBrandVars={false}
            size="md"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg font-bold tracking-tight text-[#111827] leading-snug">
                {store.name}
              </h2>
              <span
                className={`px-2 py-0.5 rounded-md text-[10.5px] font-bold uppercase tracking-wide ${
                  isSuspended
                    ? 'bg-[#FEE2E2] text-[#B91C1C]'
                    : 'bg-[#DCFCE7] text-[#15803D]'
                }`}
              >
                {isSuspended ? 'Suspendido' : 'Activo'}
              </span>
            </div>
            <p className="text-xs text-[#6B7280] mt-0.5">{store.industry}</p>
            <p className="text-xs text-[#374151] font-medium mt-1 break-all">
              {saas.customDomain || saas.subdomain}
            </p>
          </div>
        </div>

        {/* Action Buttons Stack (Touch-friendly vertical layout) */}
        <div className="space-y-2.5 pt-1">
          <button
            type="button"
            onClick={onImpersonate}
            className="w-full h-11 px-4 rounded-xl bg-[#111827] hover:bg-[#1F2937] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <LogIn className="w-4 h-4 shrink-0" />
            <span>Entrar como cliente (/admin)</span>
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onOpenMetrics}
              className="h-10 px-3 rounded-xl border border-[#E5E7EB] bg-white hover:bg-[#F9FAFB] text-xs font-semibold text-[#111827] inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <BarChart3 className="w-3.5 h-3.5 text-[#4B5563]" />
              <span>Métricas 14d</span>
            </button>

            <button
              type="button"
              onClick={() =>
                onToggleStatus(isSuspended ? 'active' : 'suspended')
              }
              className={`h-10 px-3 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                isSuspended
                  ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D] hover:bg-[#DCFCE7]'
                  : 'border-[#FDE68A] bg-[#FFFBEB] text-[#B45309] hover:bg-[#FEF3C7]'
              }`}
            >
              {isSuspended ? (
                <>
                  <PlayCircle className="w-3.5 h-3.5" />
                  <span>Reactivar cuenta</span>
                </>
              ) : (
                <>
                  <PauseCircle className="w-3.5 h-3.5" />
                  <span>Suspender</span>
                </>
              )}
            </button>
          </div>

          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full h-10 px-4 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] hover:bg-[#DCFCE7] text-[#15803D] text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <MessageCircle className="w-4 h-4 shrink-0" />
            <span>
              {needsReminder
                ? 'Enviar recordatorio de pago por WhatsApp'
                : 'Escribir al comercio por WhatsApp'}
            </span>
          </a>
        </div>
      </section>

      {/* Cards Grid: 1 col vertical on mobile, 2 cols on lg desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Card 1: Suscripción y Cobranza */}
        <section className="bg-white border border-[#E5E7EB] rounded-2xl overflow-hidden flex flex-col justify-between">
          <div>
            <div className="px-5 py-3.5 border-b border-[#E5E7EB] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-[#4B5563]" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#374151]">
                  Suscripción y Cobranza
                </h3>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-bold ${paymentInfo.color}`}
              >
                {isOverdue && <AlertCircle className="w-3.5 h-3.5" />}
                {paymentInfo.text}
              </span>
            </div>

            <dl className="divide-y divide-[#E5E7EB] text-xs">
              <div className="px-5 py-3 flex items-center justify-between gap-3">
                <dt className="text-[#6B7280]">Plan contratado</dt>
                <dd className="font-bold text-[#111827]">
                  {saas.plan === 'premium' ? 'Plan Premium' : 'Plan Base'}
                </dd>
              </div>
              <div className="px-5 py-3 flex items-center justify-between gap-3">
                <dt className="text-[#6B7280]">Abono mensual</dt>
                <dd className="font-bold text-[#111827] tabular-nums">
                  {formatARS(saas.monthlyPrice)} / mes
                </dd>
              </div>
              <div className="px-5 py-3 flex items-center justify-between gap-3">
                <dt className="text-[#6B7280] inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#9CA3AF]" />
                  Próximo vencimiento
                </dt>
                <dd
                  className={`font-semibold tabular-nums ${
                    isOverdue ? 'text-[#DC2626]' : 'text-[#111827]'
                  }`}
                >
                  {formatDateDMY(saas.dueDate)}
                </dd>
              </div>
              <div className="px-5 py-3 flex items-center justify-between gap-3">
                <dt className="text-[#6B7280]">Día de cobro mensual</dt>
                <dd className="font-medium text-[#111827] tabular-nums">
                  Día {saas.billingDay} de cada mes
                </dd>
              </div>
            </dl>
          </div>

          {needsReminder && (
            <div className="p-4 bg-[#F9FAFB] border-t border-[#E5E7EB]">
              <button
                type="button"
                onClick={onMarkPaid}
                className="w-full h-9 px-3 rounded-xl bg-white hover:bg-[#F0FDF4] border border-[#D1D5DB] hover:border-[#86EFAC] text-xs font-semibold text-[#111827] hover:text-[#15803D] inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
                <span>Registrar pago al día y activar</span>
              </button>
            </div>
          )}
        </section>

        {/* Card 2: Rendimiento y Catálogo */}
        <section className="bg-white border border-[#E5E7EB] rounded-2xl overflow-hidden flex flex-col justify-between">
          <div>
            <div className="px-5 py-3.5 border-b border-[#E5E7EB] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Package className="w-4 h-4 text-[#4B5563]" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#374151]">
                  Actividad del Mes y Catálogo
                </h3>
              </div>
              <button
                type="button"
                onClick={onOpenMetrics}
                className="text-xs font-semibold text-[#111827] underline underline-offset-2 cursor-pointer"
              >
                Ver gráfico
              </button>
            </div>

            <div className="grid grid-cols-2 divide-x divide-y divide-[#E5E7EB] text-xs">
              <div className="p-4">
                <span className="text-[11px] text-[#6B7280] block">
                  Visitas al catálogo
                </span>
                <span className="mt-1 block text-xl font-bold text-[#111827] tabular-nums">
                  {monthVisits.toLocaleString('es-AR')}
                </span>
              </div>
              <div className="p-4">
                <span className="text-[11px] text-[#6B7280] block">
                  Pedidos WhatsApp
                </span>
                <span className="mt-1 block text-xl font-bold text-[#16A34A] tabular-nums">
                  {monthOrders.toLocaleString('es-AR')}
                </span>
              </div>
              <div className="p-4">
                <span className="text-[11px] text-[#6B7280] block">
                  Conversión estimada
                </span>
                <span className="mt-1 block text-lg font-bold text-[#111827] tabular-nums">
                  {conversion}%
                </span>
              </div>
              <div className="p-4">
                <span className="text-[11px] text-[#6B7280] block">
                  Último acceso /admin
                </span>
                <span className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[#111827]">
                  <Clock className="w-3.5 h-3.5 text-[#9CA3AF]" />
                  {formatRelativeAccess(saas.lastAdminAccess)}
                </span>
              </div>
            </div>
          </div>

          <div className="px-5 py-3.5 border-t border-[#E5E7EB] space-y-2 bg-[#F9FAFB]">
            <div className="flex items-center justify-between text-xs tabular-nums">
              <span className="text-[#6B7280] font-medium">
                Productos cargados
              </span>
              <span className="font-bold text-[#111827]">
                {store.products.length} / {saas.productLimit}
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[#E5E7EB] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#111827]"
                style={{ width: `${Math.max(4, productUsagePct)}%` }}
              />
            </div>
          </div>
        </section>

        {/* Card 3: Dominios y Datos del Titular */}
        <section className="bg-white border border-[#E5E7EB] rounded-2xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#E5E7EB] flex items-center gap-2">
            <Globe className="w-4 h-4 text-[#4B5563]" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#374151]">
              Dominios y Contacto del Titular
            </h3>
          </div>

          <dl className="divide-y divide-[#E5E7EB] text-xs">
            <div className="px-5 py-3 flex items-center justify-between gap-3">
              <dt className="text-[#6B7280] shrink-0">Usuario de acceso</dt>
              <dd className="font-bold text-[#111827] font-mono">
                @{getStoreAccessUsername(store)}
              </dd>
            </div>
            <div className="px-5 py-3 space-y-0.5">
              <dt className="text-[11px] text-[#6B7280]">
                Subdominio plataforma
              </dt>
              <dd className="font-semibold text-[#111827] break-all">
                {saas.subdomain}
              </dd>
            </div>
            <div className="px-5 py-3 space-y-0.5">
              <dt className="text-[11px] text-[#6B7280]">
                Dominio personalizado
              </dt>
              <dd className="font-semibold text-[#111827] break-all">
                {saas.customDomain || (
                  <span className="font-normal text-[#9CA3AF]">
                    Sin dominio propio configurado
                  </span>
                )}
              </dd>
            </div>
            <div className="px-5 py-3 flex items-center justify-between gap-3">
              <dt className="text-[#6B7280] inline-flex items-center gap-1.5 shrink-0">
                <User className="w-3.5 h-3.5 text-[#9CA3AF]" />
                Titular
              </dt>
              <dd className="font-semibold text-[#111827] text-right truncate">
                {saas.ownerName || store.name}
              </dd>
            </div>
            <div className="px-5 py-3 flex items-center justify-between gap-3">
              <dt className="text-[#6B7280] inline-flex items-center gap-1.5 shrink-0">
                <Mail className="w-3.5 h-3.5 text-[#9CA3AF]" />
                Email acceso
              </dt>
              <dd className="font-medium text-[#111827] text-right break-all">
                {saas.ownerEmail}
              </dd>
            </div>
            <div className="px-5 py-3 flex items-center justify-between gap-3">
              <dt className="text-[#6B7280] inline-flex items-center gap-1.5 shrink-0">
                <Phone className="w-3.5 h-3.5 text-[#9CA3AF]" />
                WhatsApp
              </dt>
              <dd className="font-medium text-[#111827] tabular-nums">
                +{cleanPhone}
              </dd>
            </div>
          </dl>
        </section>

        {/* Card 4: Notas Privadas Internas del Vendedor */}
        <section className="bg-white border border-[#E5E7EB] rounded-2xl overflow-hidden flex flex-col justify-between">
          <div>
            <div className="px-5 py-3.5 border-b border-[#E5E7EB] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <StickyNote className="w-4 h-4 text-[#4B5563]" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#374151]">
                  Notas Privadas del Vendedor
                </h3>
              </div>
              <button
                type="button"
                onClick={onEdit}
                className="text-xs font-semibold text-[#111827] underline underline-offset-2 cursor-pointer"
              >
                Editar
              </button>
            </div>

            <div className="p-5">
              {saas.internalNotes.trim() ? (
                <p className="text-xs text-[#374151] leading-relaxed whitespace-pre-wrap">
                  {saas.internalNotes}
                </p>
              ) : (
                <p className="text-xs text-[#9CA3AF] italic">
                  Sin notas internas registradas para este comercio.
                </p>
              )}
              <p className="mt-3 text-[11px] text-[#6B7280]">
                Alta registrada el {formatDateDMY(saas.createdAt)} · Solo
                visible en SuperAdmin.
              </p>
            </div>
          </div>

          <div className="px-5 py-3.5 bg-[#F9FAFB] border-t border-[#E5E7EB] flex items-center justify-between gap-3">
            <span className="text-[11px] text-[#6B7280]">
              ¿Dar de baja definitiva?
            </span>
            <button
              type="button"
              disabled={!canDelete}
              onClick={onRequestDelete}
              className="h-8 px-3 rounded-lg border border-[#FECACA] bg-white hover:bg-[#FEF2F2] text-[#DC2626] disabled:opacity-40 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Eliminar comercio</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* NewStoreModal                                                              */
/* -------------------------------------------------------------------------- */

const INDUSTRY_OPTIONS = [
  'Indumentaria',
  'Pinturería',
  'Limpieza',
  'Mecánica',
  'Vivero & Deco',
  'Bazar & Hogar',
  'Otro',
];

const INITIAL_COLOR_SWATCHES = [
  '#18181B',
  '#2563EB',
  '#059669',
  '#EA580C',
  '#DC2626',
  '#7C3AED',
  '#0D9488',
  '#DB2777',
];

function sanitizeUsername(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 24);
}

function NewStoreModal({
  onClose,
  onCreate,
}: {
  onClose: () => void;
  onCreate: (store: StoreConfig) => void;
}) {
  const [name, setName] = useState('');
  const [accessUsername, setAccessUsername] = useState('');
  const [usernameTouched, setUsernameTouched] = useState(false);
  const [industryPreset, setIndustryPreset] = useState('Limpieza');
  const [customIndustry, setCustomIndustry] = useState('');
  const [plan, setPlan] = useState<SimulatedPlan>('base');
  const [initialStatus, setInitialStatus] = useState<AccountStatus>('active');
  const [primaryColor, setPrimaryColor] = useState('#2563EB');
  const [whatsappPhone, setWhatsappPhone] = useState('54911');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [billingDay, setBillingDay] = useState(10);
  const [includeSampleProduct, setIncludeSampleProduct] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const effectiveUsername =
    sanitizeUsername(accessUsername) ||
    sanitizeUsername(name) ||
    'nuevolocal';
  const effectiveIndustry =
    industryPreset === 'Otro'
      ? customIndustry.trim() || 'Comercio local'
      : industryPreset;

  const handleNameChange = (val: string) => {
    setName(val);
    if (!usernameTouched) {
      setAccessUsername(sanitizeUsername(val));
    }
    if (error) setError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Ingresá el nombre del comercio.');
      return;
    }
    const cleanUser = sanitizeUsername(effectiveUsername);
    if (cleanUser.length < 3) {
      setError(
        'Ingresá un nombre de acceso de al menos 3 letras o números (sin espacios).'
      );
      return;
    }

    const cleanPhone =
      whatsappPhone.replace(/[^\d]/g, '') || '5491158429103';
    const cleanEmail =
      ownerEmail.trim() && ownerEmail.includes('@')
        ? ownerEmail.trim()
        : `contacto@${cleanUser}.com.ar`;

    const id = `${cleanUser}-${Math.floor(100 + Math.random() * 900)}`;

    const newStore: StoreConfig = {
      id,
      demoLabel: name.trim().slice(0, 18),
      industry: effectiveIndustry,
      name: name.trim(),
      monogram: name.trim().charAt(0).toUpperCase() || 'C',
      atmosphere: 'minimal',
      defaultViewMode: 'editorial',
      tagline: `Catálogo oficial · ${effectiveIndustry}`,
      primaryColor,
      transferDiscountPercent: 10,
      whatsappPhone: cleanPhone,
      isOpen: true,
      weeklySchedule: DEFAULT_WEEKLY_SCHEDULE,
      address: 'Dirección a configurar en Mi Negocio',
      branches: [
        {
          id: `${id}-b1`,
          name: 'Casa Central',
          address: 'Dirección a configurar en Mi Negocio',
          scheduleNote: 'Lun a Sáb · 9 a 19 hs',
        },
      ],
      restockAlertEnabled: true,
      scheduleHint: 'Lun a Sáb · 9 a 19 hs',
      categories: ['General'],
      products: includeSampleProduct
        ? [
            {
              id: `${id}-p1`,
              title: 'Producto de ejemplo inicial',
              description:
                'Editá o eliminá este artículo desde tu panel /admin y sumá tu catálogo real.',
              category: 'General',
              visualPreset: 'generic',
              priceMode: 'fixed',
              listPrice: 18500,
              unit: 'x unidad',
              inStock: true,
              badge: 'Nuevo',
              variants: [],
            },
          ]
        : [],
      saas: {
        plan,
        status: initialStatus,
        paymentStatus: initialStatus === 'active' ? 'up_to_date' : 'due_soon',
        monthlyPrice: PLAN_PRICES[plan],
        billingDay,
        dueDate: computeNextDueDate(billingDay),
        ownerName: name.trim(),
        ownerEmail: cleanEmail,
        accessUsername: cleanUser,
        subdomain: `${cleanUser}.dm2catalogo.com.ar`,
        customDomain: '',
        productLimit: PLAN_PRODUCT_LIMITS[plan],
        internalNotes: 'Alta nueva creada en vivo desde SuperAdmin.',
        createdAt: new Date().toISOString().slice(0, 10),
        lastAdminAccess: new Date().toISOString(),
        monthlyVisitsBaseline: 0,
        monthlyOrdersBaseline: 0,
        dailyStats: build14DaySeries(
          [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
          [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
        ),
        actionStats: {
          storyPostersCreated: 0,
          pdfDownloads: 0,
          bulkAdjustments: 0,
          qrPostersShared: 0,
        },
      },
    };

    onCreate(newStore);
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4 animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Dar de alta nuevo comercio"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-white border border-[#E5E7EB] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
      >
        <div className="px-5 py-4 border-b border-[#E5E7EB] flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-[#111827]">
              Crear Nuevo Comercio
            </h3>
            <p className="text-xs text-[#6B7280] mt-0.5">
              Se habilita en vivo para entrar desde el Login como Comerciante o
              Cliente
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="w-8 h-8 rounded-lg border border-[#E5E7EB] flex items-center justify-center text-[#6B7280] hover:text-[#111827] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="p-5 space-y-4 overflow-y-auto text-xs"
        >
          {/* Nombre del Comercio */}
          <div>
            <label className="block font-semibold text-[#374151] mb-1">
              Nombre del Comercio *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="Ej. Limpieza Total"
              className="w-full h-10 px-3 rounded-xl border border-[#D1D5DB] focus:border-[#111827] focus:outline-none text-[#111827]"
            />
          </div>

          {/* Nombre de Acceso / Usuario del Cliente + Live Subdomain Preview */}
          <div>
            <label className="block font-semibold text-[#374151] mb-1">
              Nombre de Acceso / Usuario del Cliente *
            </label>
            <div className="flex items-center rounded-xl border border-[#D1D5DB] focus-within:border-[#111827] overflow-hidden">
              <span className="pl-3 pr-1 text-[#6B7280] font-bold">@</span>
              <input
                type="text"
                value={accessUsername}
                onChange={(e) => {
                  setUsernameTouched(true);
                  setAccessUsername(sanitizeUsername(e.target.value));
                  if (error) setError(null);
                }}
                placeholder="limpiezatotal"
                className="w-full h-10 pr-3 focus:outline-none text-[#111827] font-mono"
              />
            </div>
            <p className="mt-1.5 text-[11px] text-[#6B7280] break-all">
              Acceso asignado:{' '}
              <strong className="text-[#111827] font-mono">
                {effectiveUsername}.dm2catalogo.com.ar
              </strong>
            </p>
          </div>

          {/* Rubro */}
          <div className="space-y-2">
            <label className="block font-semibold text-[#374151]">
              Rubro *
            </label>
            <div className="flex flex-wrap gap-1.5">
              {INDUSTRY_OPTIONS.map((opt) => {
                const selected = industryPreset === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setIndustryPreset(opt)}
                    className={`h-8 px-3 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                      selected
                        ? 'bg-[#111827] text-white border-[#111827]'
                        : 'bg-white text-[#4B5563] border-[#E5E7EB] hover:border-[#D1D5DB]'
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
            {industryPreset === 'Otro' && (
              <input
                type="text"
                value={customIndustry}
                onChange={(e) => setCustomIndustry(e.target.value)}
                placeholder="Escribí el rubro (ej. Librería & Papelería)"
                className="w-full h-9 px-3 rounded-lg border border-[#D1D5DB] focus:border-[#111827] focus:outline-none text-[#111827]"
              />
            )}
          </div>

          {/* Plan Inicial + Estado Inicial */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block font-semibold text-[#374151] mb-1.5">
                Plan inicial
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(['base', 'premium'] as SimulatedPlan[]).map((p) => {
                  const selected = plan === p;
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPlan(p)}
                      className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                        selected
                          ? 'border-[#111827] bg-[#111827] text-white'
                          : 'border-[#E5E7EB] bg-white text-[#111827] hover:border-[#D1D5DB]'
                      }`}
                    >
                      <div className="font-bold">
                        {p === 'premium' ? 'Premium' : 'Base'}
                      </div>
                      <div
                        className={`text-[10.5px] tabular-nums mt-0.5 ${
                          selected ? 'text-white/80' : 'text-[#6B7280]'
                        }`}
                      >
                        {formatARS(PLAN_PRICES[p])}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block font-semibold text-[#374151] mb-1.5">
                Estado inicial
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setInitialStatus('active')}
                  className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                    initialStatus === 'active'
                      ? 'border-[#16A34A] bg-[#F0FDF4] text-[#15803D]'
                      : 'border-[#E5E7EB] bg-white text-[#4B5563] hover:border-[#D1D5DB]'
                  }`}
                >
                  <div className="font-bold">Habilitado</div>
                  <div className="text-[10.5px] opacity-80 mt-0.5">
                    Activo hoy
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setInitialStatus('suspended')}
                  className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                    initialStatus === 'suspended'
                      ? 'border-[#D97706] bg-[#FFFBEB] text-[#B45309]'
                      : 'border-[#E5E7EB] bg-white text-[#4B5563] hover:border-[#D1D5DB]'
                  }`}
                >
                  <div className="font-bold">Pausado</div>
                  <div className="text-[10.5px] opacity-80 mt-0.5">
                    Pendiente
                  </div>
                </button>
              </div>
            </div>
          </div>

          {/* Color Primario Inicial */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="font-semibold text-[#374151]">
                Color primario inicial
              </label>
              <span className="text-[11px] font-mono text-[#6B7280]">
                {primaryColor.toUpperCase()}
              </span>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {INITIAL_COLOR_SWATCHES.map((hex) => {
                const selected =
                  primaryColor.toLowerCase() === hex.toLowerCase();
                return (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setPrimaryColor(hex)}
                    aria-label={`Elegir color ${hex}`}
                    className={`w-8 h-8 rounded-lg border-2 flex items-center justify-center cursor-pointer transition-transform ${
                      selected
                        ? 'border-[#111827] scale-105'
                        : 'border-transparent hover:scale-105'
                    }`}
                    style={{ backgroundColor: hex }}
                  >
                    {selected && <Check className="w-4 h-4 text-white" />}
                  </button>
                );
              })}

              <label className="h-8 px-2.5 rounded-lg border border-[#D1D5DB] bg-[#F9FAFB] hover:bg-white inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#374151] cursor-pointer">
                <input
                  type="color"
                  value={primaryColor}
                  onChange={(e) => setPrimaryColor(e.target.value)}
                  className="w-4 h-4 rounded border-0 bg-transparent cursor-pointer p-0"
                />
                <span>Personalizado</span>
              </label>
            </div>
          </div>

          {/* WhatsApp + Email + Billing Day */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block font-semibold text-[#374151] mb-1">
                WhatsApp del comercio *
              </label>
              <input
                type="tel"
                value={whatsappPhone}
                onChange={(e) => setWhatsappPhone(e.target.value)}
                placeholder="5491155443322"
                className="w-full h-9 px-3 rounded-lg border border-[#D1D5DB] focus:border-[#111827] focus:outline-none text-[#111827] tabular-nums"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#374151] mb-1">
                Email del dueño (opcional)
              </label>
              <input
                type="email"
                value={ownerEmail}
                onChange={(e) => setOwnerEmail(e.target.value)}
                placeholder={`contacto@${effectiveUsername}.com.ar`}
                className="w-full h-9 px-3 rounded-lg border border-[#D1D5DB] focus:border-[#111827] focus:outline-none text-[#111827]"
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-xl bg-[#F9FAFB] border border-[#E5E7EB] px-3.5 py-2.5">
            <label className="flex items-center gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeSampleProduct}
                onChange={(e) => setIncludeSampleProduct(e.target.checked)}
                className="w-4 h-4 rounded accent-[#111827] cursor-pointer"
              />
              <span className="text-xs font-medium text-[#374151]">
                Incluir 1 producto de ejemplo (si no, arranca vacío listo para
                cargar)
              </span>
            </label>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="text-[11px] text-[#6B7280]">Cobro día</span>
              <input
                type="number"
                min={1}
                max={28}
                value={billingDay}
                onChange={(e) =>
                  setBillingDay(
                    Math.min(28, Math.max(1, Number(e.target.value) || 1))
                  )
                }
                className="w-12 h-7 px-1.5 rounded-md border border-[#D1D5DB] bg-white text-center font-semibold text-[#111827] tabular-nums"
              />
            </div>
          </div>

          {error && (
            <div className="rounded-lg bg-[#FEF2F2] border border-[#FECACA] px-3 py-2 text-[#B91C1C] font-medium">
              {error}
            </div>
          )}

          <div className="pt-2 border-t border-[#E5E7EB] flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F9FAFB] font-semibold text-[#374151] cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="h-9 px-4 rounded-lg bg-[#111827] hover:bg-[#1F2937] text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>
                {initialStatus === 'active'
                  ? 'Crear y habilitar catálogo'
                  : 'Crear comercio pausado'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* EditStoreDrawer (Locked Platform Data)                                     */
/* -------------------------------------------------------------------------- */

function EditStoreDrawer({
  store,
  onClose,
  onSave,
}: {
  store: StoreConfig;
  onClose: () => void;
  onSave: (patch: Partial<StoreSaasMeta>) => void;
}) {
  const saas = getStoreSaas(store);
  const [plan, setPlan] = useState<SimulatedPlan>(saas.plan);
  const [status, setStatus] = useState<AccountStatus>(saas.status);
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>(
    saas.paymentStatus
  );
  const [monthlyPrice, setMonthlyPrice] = useState(String(saas.monthlyPrice));
  const [dueDate, setDueDate] = useState(saas.dueDate);
  const [accessUsername, setAccessUsername] = useState(
    getStoreAccessUsername(store)
  );
  const [subdomain, setSubdomain] = useState(saas.subdomain);
  const [customDomain, setCustomDomain] = useState(saas.customDomain ?? '');
  const [ownerEmail, setOwnerEmail] = useState(saas.ownerEmail);
  const [productLimit, setProductLimit] = useState(String(saas.productLimit));
  const [internalNotes, setInternalNotes] = useState(saas.internalNotes);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handlePlanChange = (nextPlan: SimulatedPlan) => {
    setPlan(nextPlan);
    setMonthlyPrice(String(PLAN_PRICES[nextPlan]));
    setProductLimit(String(PLAN_PRODUCT_LIMITS[nextPlan]));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUser =
      sanitizeUsername(accessUsername) || getStoreAccessUsername(store);
    onSave({
      plan,
      status,
      paymentStatus,
      monthlyPrice: Math.max(0, Number(monthlyPrice) || PLAN_PRICES[plan]),
      dueDate,
      accessUsername: cleanUser,
      subdomain: subdomain.trim() || `${cleanUser}.dm2catalogo.com.ar`,
      customDomain: customDomain.trim(),
      ownerEmail: ownerEmail.trim() || saas.ownerEmail,
      productLimit: Math.max(
        10,
        Number(productLimit) || PLAN_PRODUCT_LIMITS[plan]
      ),
      internalNotes,
    });
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/40 backdrop-blur-[1px] flex justify-end animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Editar datos SaaS de ${store.name}`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white h-full border-l border-[#E5E7EB] shadow-2xl flex flex-col"
      >
        <div className="px-5 py-4 border-b border-[#E5E7EB] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <StoreLogoMark
              name={store.name}
              monogram={store.monogram}
              logoUrl={store.logoUrl}
              primaryColor={store.primaryColor}
              useBrandVars={false}
              size="sm"
            />
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-[#111827] truncate">
                {store.name}
              </h3>
              <p className="text-[11px] text-[#6B7280] truncate">
                Configuración bloqueada · Solo SuperAdmin
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar panel"
            className="w-8 h-8 rounded-lg border border-[#E5E7EB] flex items-center justify-center text-[#6B7280] hover:text-[#111827] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto p-5 space-y-4 text-xs"
        >
          {/* Plan */}
          <div>
            <label className="block font-semibold text-[#374151] mb-1.5">
              Plan de suscripción
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(['base', 'premium'] as SimulatedPlan[]).map((p) => {
                const selected = plan === p;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => handlePlanChange(p)}
                    className={`p-2.5 rounded-xl border text-left cursor-pointer transition-colors ${
                      selected
                        ? 'border-[#111827] bg-[#111827] text-white'
                        : 'border-[#E5E7EB] bg-white text-[#111827] hover:border-[#D1D5DB]'
                    }`}
                  >
                    <div className="font-bold">
                      {p === 'premium' ? 'Plan Premium' : 'Plan Base'}
                    </div>
                    <div
                      className={`text-[11px] tabular-nums mt-0.5 ${
                        selected ? 'text-white/80' : 'text-[#6B7280]'
                      }`}
                    >
                      {formatARS(PLAN_PRICES[p])} / mes
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Account Status + Payment Status */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-[#374151] mb-1">
                Estado de cuenta
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as AccountStatus)}
                className="w-full h-9 px-2.5 rounded-lg border border-[#D1D5DB] bg-white text-[#111827] focus:border-[#111827] focus:outline-none"
              >
                <option value="active">Activo (visible)</option>
                <option value="suspended">Suspendido (pausado)</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-[#374151] mb-1">
                Estado de pago
              </label>
              <select
                value={paymentStatus}
                onChange={(e) =>
                  setPaymentStatus(e.target.value as PaymentStatus)
                }
                className="w-full h-9 px-2.5 rounded-lg border border-[#D1D5DB] bg-white text-[#111827] focus:border-[#111827] focus:outline-none"
              >
                <option value="up_to_date">Al día</option>
                <option value="due_soon">Por vencer</option>
                <option value="overdue">Vencido</option>
              </select>
            </div>
          </div>

          {/* Monthly Price + Due Date */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-[#374151] mb-1">
                Abono mensual (ARS)
              </label>
              <input
                type="number"
                min={0}
                step={500}
                value={monthlyPrice}
                onChange={(e) => setMonthlyPrice(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-[#D1D5DB] focus:border-[#111827] focus:outline-none tabular-nums text-[#111827]"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#374151] mb-1">
                Fecha de vencimiento
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full h-9 px-2.5 rounded-lg border border-[#D1D5DB] focus:border-[#111827] focus:outline-none tabular-nums text-[#111827]"
              />
            </div>
          </div>

          {/* Domains & Username */}
          <div className="space-y-3 pt-1 border-t border-[#E5E7EB]">
            <div>
              <label className="block font-semibold text-[#374151] mb-1">
                Usuario de acceso (Login)
              </label>
              <div className="flex items-center rounded-lg border border-[#D1D5DB] focus-within:border-[#111827] overflow-hidden">
                <span className="pl-2.5 pr-1 text-[#6B7280] font-bold">@</span>
                <input
                  type="text"
                  value={accessUsername}
                  onChange={(e) =>
                    setAccessUsername(sanitizeUsername(e.target.value))
                  }
                  className="w-full h-9 pr-3 focus:outline-none text-[#111827] font-mono"
                />
              </div>
            </div>
            <div>
              <label className="block font-semibold text-[#374151] mb-1">
                Subdominio asignado
              </label>
              <input
                type="text"
                value={subdomain}
                onChange={(e) => setSubdomain(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-[#D1D5DB] focus:border-[#111827] focus:outline-none text-[#111827]"
              />
            </div>

            <div>
              <label className="block font-semibold text-[#374151] mb-1">
                Dominio personalizado (.com.ar)
              </label>
              <input
                type="text"
                value={customDomain}
                onChange={(e) => setCustomDomain(e.target.value)}
                placeholder="Sin dominio personalizado conectado"
                className="w-full h-9 px-3 rounded-lg border border-[#D1D5DB] focus:border-[#111827] focus:outline-none text-[#111827]"
              />
            </div>
          </div>

          {/* Access Email & Product Limit */}
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="block font-semibold text-[#374151] mb-1">
                Email de acceso / titular
              </label>
              <input
                type="email"
                value={ownerEmail}
                onChange={(e) => setOwnerEmail(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-[#D1D5DB] focus:border-[#111827] focus:outline-none text-[#111827]"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#374151] mb-1">
                Límite prod.
              </label>
              <input
                type="number"
                min={10}
                value={productLimit}
                onChange={(e) => setProductLimit(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-[#D1D5DB] focus:border-[#111827] focus:outline-none tabular-nums text-[#111827]"
              />
            </div>
          </div>

          {/* Private Seller Notes */}
          <div>
            <label className="block font-semibold text-[#374151] mb-1">
              Notas privadas internas del vendedor
            </label>
            <textarea
              rows={4}
              value={internalNotes}
              onChange={(e) => setInternalNotes(e.target.value)}
              placeholder="Ej. Acordado pago por transferencia, potencial upgrade a Premium, historial de soporte..."
              className="w-full px-3 py-2.5 rounded-xl border border-[#D1D5DB] focus:border-[#111827] focus:outline-none text-[#111827] resize-none leading-relaxed"
            />
            <p className="text-[11px] text-[#6B7280] mt-1">
              Estas notas nunca se muestran al comercio ni en la vidriera.
            </p>
          </div>

          <div className="pt-3 border-t border-[#E5E7EB] flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F9FAFB] font-semibold text-[#374151] cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="h-9 px-4 rounded-lg bg-[#111827] hover:bg-[#1F2937] text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>Guardar cambios</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
