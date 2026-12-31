import {
  AlertCircle,
  ArrowUpRight,
  BarChart3,
  Building2,
  CreditCard,
  Inbox,
  LogIn,
  MessageCircle,
  Plus,
} from 'lucide-react';
import { getStoreSaas } from '../../data/superadmin';
import { InboxThread, MonthlyStoreMetrics, StoreConfig } from '../../types';
import { formatARS } from '../../utils/format';
import { StoreLogoMark } from '../StoreLogoMark';

interface SuperAdminDashboardProps {
  stores: StoreConfig[];
  metricsByKey: Record<string, MonthlyStoreMetrics>;
  currentMonthKey: string;
  threads: InboxThread[];
  onGoToStores: () => void;
  onOpenNewStore: () => void;
  onGoToInbox: () => void;
  onOpenStoreMetrics: (storeId: string) => void;
  onImpersonateStore: (storeId: string) => void;
}

function getLiveMonthTotals(
  store: StoreConfig,
  metricsByKey: Record<string, MonthlyStoreMetrics>,
  currentMonthKey: string
) {
  const saas = getStoreSaas(store);
  const live = metricsByKey[`${store.id}::${currentMonthKey}`];
  return {
    visits: saas.monthlyVisitsBaseline + (live?.visits ?? 0),
    orders: saas.monthlyOrdersBaseline + (live?.whatsappOrders ?? 0),
  };
}

function formatDueDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-');
  if (!y || !m || !d) return isoDate;
  return `${d}/${m}/${y}`;
}

export function SuperAdminDashboard({
  stores,
  metricsByKey,
  currentMonthKey,
  threads,
  onGoToStores,
  onOpenNewStore,
  onGoToInbox,
  onOpenStoreMetrics,
  onImpersonateStore,
}: SuperAdminDashboardProps) {
  const activeStores = stores.filter((s) => getStoreSaas(s).status === 'active');
  const suspendedStores = stores.filter(
    (s) => getStoreSaas(s).status === 'suspended'
  );

  const mrr = activeStores.reduce(
    (sum, s) => sum + getStoreSaas(s).monthlyPrice,
    0
  );
  const activePremiumCount = activeStores.filter(
    (s) => getStoreSaas(s).plan === 'premium'
  ).length;
  const activeBaseCount = activeStores.length - activePremiumCount;

  const totalMonthOrders = stores.reduce(
    (sum, s) =>
      sum + getLiveMonthTotals(s, metricsByKey, currentMonthKey).orders,
    0
  );
  const totalMonthVisits = stores.reduce(
    (sum, s) =>
      sum + getLiveMonthTotals(s, metricsByKey, currentMonthKey).visits,
    0
  );

  const unreadCount = threads.filter((t) => t.unread).length;
  const pendingUpgrades = threads.filter(
    (t) => t.tag === 'Pedido de Upgrade a Premium' && !t.resolved
  ).length;

  const billingAlerts = stores
    .filter((s) => {
      const p = getStoreSaas(s).paymentStatus;
      return p === 'overdue' || p === 'due_soon';
    })
    .sort((a, b) => {
      const pa = getStoreSaas(a).paymentStatus === 'overdue' ? 0 : 1;
      const pb = getStoreSaas(b).paymentStatus === 'overdue' ? 0 : 1;
      return pa - pb;
    });

  const rankedStores = [...stores].sort((a, b) => {
    const oa = getLiveMonthTotals(a, metricsByKey, currentMonthKey).orders;
    const ob = getLiveMonthTotals(b, metricsByKey, currentMonthKey).orders;
    return ob - oa;
  });

  return (
    <div className="space-y-6">
      {/* KPI Row — 4 Primary Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* KPI 1: MRR */}
        <div className="bg-white border border-[#E5E7EB] rounded-2xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#6B7280]">
              Ingresos Mensuales Fijos (MRR)
            </span>
            <CreditCard className="w-4 h-4 text-[#9CA3AF] shrink-0" />
          </div>
          <div className="mt-3">
            <p className="text-[28px] font-bold tracking-tight text-[#111827] tabular-nums leading-none">
              {formatARS(mrr)}
            </p>
            <p className="mt-2 text-xs text-[#6B7280] tabular-nums">
              {activePremiumCount} Premium · {activeBaseCount} Base activos
            </p>
          </div>
        </div>

        {/* KPI 2: Active vs Suspended */}
        <button
          type="button"
          onClick={onGoToStores}
          className="bg-white border border-[#E5E7EB] hover:border-[#D1D5DB] rounded-2xl p-5 flex flex-col justify-between text-left transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2 w-full">
            <span className="text-xs font-semibold text-[#6B7280]">
              Comercios Activos / Suspendidos
            </span>
            <Building2 className="w-4 h-4 text-[#9CA3AF] shrink-0" />
          </div>
          <div className="mt-3">
            <div className="flex items-baseline gap-2">
              <span className="text-[28px] font-bold tracking-tight text-[#111827] tabular-nums leading-none">
                {activeStores.length}
              </span>
              <span className="text-sm font-medium text-[#6B7280]">
                activos
              </span>
              <span className="text-[#D1D5DB]">/</span>
              <span
                className={`text-lg font-bold tabular-nums leading-none ${
                  suspendedStores.length > 0
                    ? 'text-[#DC2626]'
                    : 'text-[#6B7280]'
                }`}
              >
                {suspendedStores.length}
              </span>
              <span className="text-xs text-[#6B7280]">pausados</span>
            </div>
            <p className="mt-2 text-xs text-[#6B7280] tabular-nums">
              {stores.length} comercios totales registrados
            </p>
          </div>
        </button>

        {/* KPI 3: Monthly WhatsApp Orders */}
        <div className="bg-white border border-[#E5E7EB] rounded-2xl p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#6B7280]">
              Pedidos a WhatsApp del mes
            </span>
            <MessageCircle className="w-4 h-4 text-[#16A34A] shrink-0" />
          </div>
          <div className="mt-3">
            <p className="text-[28px] font-bold tracking-tight text-[#111827] tabular-nums leading-none">
              {totalMonthOrders.toLocaleString('es-AR')}
            </p>
            <p className="mt-2 text-xs text-[#6B7280] tabular-nums">
              {totalMonthVisits.toLocaleString('es-AR')} visitas totales ·{' '}
              {totalMonthVisits > 0
                ? `${((totalMonthOrders / totalMonthVisits) * 100).toFixed(1)}% conv.`
                : '0% conv.'}
            </p>
          </div>
        </div>

        {/* KPI 4: Pending Messages / Requests */}
        <button
          type="button"
          onClick={onGoToInbox}
          className="bg-white border border-[#E5E7EB] hover:border-[#D1D5DB] rounded-2xl p-5 flex flex-col justify-between text-left transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2 w-full">
            <span className="text-xs font-semibold text-[#6B7280]">
              Mensajes y Solicitudes
            </span>
            <Inbox className="w-4 h-4 text-[#9CA3AF] shrink-0" />
          </div>
          <div className="mt-3">
            <div className="flex items-center gap-2.5">
              <span className="text-[28px] font-bold tracking-tight text-[#111827] tabular-nums leading-none">
                {unreadCount}
              </span>
              {unreadCount > 0 && (
                <span className="px-2 py-0.5 rounded-md bg-[#DC2626] text-white text-[11px] font-semibold leading-tight">
                  Sin leer
                </span>
              )}
            </div>
            <p className="mt-2 text-xs text-[#6B7280] tabular-nums">
              {pendingUpgrades > 0
                ? `${pendingUpgrades} solicitud${pendingUpgrades > 1 ? 'es' : ''} de upgrade a Premium`
                : `${threads.length} conversaciones en bandeja`}
            </p>
          </div>
        </button>
      </div>

      {/* Main 2-Column Grid: Billing Alerts + Performance Snapshot */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Alertas de Cobranza */}
        <section className="xl:col-span-5 bg-white border border-[#E5E7EB] rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E5E7EB] flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-[#111827]">
                Alertas de Cobranza
              </h2>
              <p className="text-xs text-[#6B7280] mt-0.5">
                Abonos vencidos o próximos a vencer
              </p>
            </div>
            <span className="text-xs font-semibold tabular-nums text-[#6B7280]">
              {billingAlerts.length}{' '}
              {billingAlerts.length === 1 ? 'alerta' : 'alertas'}
            </span>
          </div>

          {billingAlerts.length === 0 ? (
            <div className="px-5 py-10 text-center space-y-1">
              <p className="text-sm font-semibold text-[#111827]">
                Todos los abonos al día
              </p>
              <p className="text-xs text-[#6B7280]">
                No hay comercios con pagos vencidos o próximos a vencer.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#E5E7EB]">
              {billingAlerts.map((store) => {
                const saas = getStoreSaas(store);
                const isOverdue = saas.paymentStatus === 'overdue';
                const cleanPhone = store.whatsappPhone.replace(/[^\d]/g, '');
                const reminderMsg = isOverdue
                  ? `Hola ${saas.ownerName || store.name}! Te escribimos de DM2 Labs para recordarte que el abono mensual de *${store.name}* (${formatARS(saas.monthlyPrice)}) venció el ${formatDueDate(saas.dueDate)}. Avisanos cuando transfieras así lo dejamos registrado.`
                  : `Hola ${saas.ownerName || store.name}! Te avisamos desde DM2 Labs que el abono mensual de *${store.name}* (${formatARS(saas.monthlyPrice)}) vence el ${formatDueDate(saas.dueDate)}. ¡Cualquier consulta estamos a disposición!`;
                const waHref = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(
                  reminderMsg
                )}`;

                return (
                  <div
                    key={store.id}
                    className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F9FAFB] transition-colors"
                  >
                    <div className="flex items-start gap-3 min-w-0">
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
                          <span className="text-sm font-semibold text-[#111827] truncate">
                            {store.name}
                          </span>
                          {saas.status === 'suspended' && (
                            <span className="text-[11px] font-semibold text-[#DC2626]">
                              · Suspendido
                            </span>
                          )}
                        </div>
                        <div className="mt-1 flex items-center gap-2 text-xs flex-wrap">
                          <span
                            className={`inline-flex items-center gap-1 font-semibold ${
                              isOverdue ? 'text-[#DC2626]' : 'text-[#D97706]'
                            }`}
                          >
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                            {isOverdue ? 'Vencido' : 'Por vencer'}
                          </span>
                          <span className="text-[#D1D5DB]">·</span>
                          <span className="text-[#4B5563] tabular-nums">
                            {formatDueDate(saas.dueDate)}
                          </span>
                          <span className="text-[#D1D5DB]">·</span>
                          <span className="font-semibold text-[#111827] tabular-nums">
                            {formatARS(saas.monthlyPrice)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <a
                      href={waHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="h-9 px-3 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F0FDF4] hover:border-[#86EFAC] hover:text-[#15803D] text-xs font-semibold text-[#111827] inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                    >
                      <MessageCircle className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />
                      <span>Recordatorio WhatsApp</span>
                    </a>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Rendimiento Mensual por Comercio */}
        <section className="xl:col-span-7 bg-white border border-[#E5E7EB] rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E5E7EB] flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-[#111827]">
                Rendimiento por Comercio (Mes Actual)
              </h2>
              <p className="text-xs text-[#6B7280] mt-0.5">
                Visitas, pedidos enviados a WhatsApp y acceso directo
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onOpenNewStore}
                className="h-8 px-3 rounded-lg bg-[#111827] hover:bg-[#1F2937] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Nuevo Comercio</span>
              </button>
              <button
                type="button"
                onClick={onGoToStores}
                className="h-8 px-2.5 rounded-lg border border-[#E5E7EB] hover:bg-[#F9FAFB] text-xs font-semibold text-[#374151] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>Ver todos</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Mobile Vertical Cards (< md) */}
          <div className="md:hidden divide-y divide-[#E5E7EB]">
            {rankedStores.map((store) => {
              const saas = getStoreSaas(store);
              const totals = getLiveMonthTotals(
                store,
                metricsByKey,
                currentMonthKey
              );
              return (
                <div key={store.id} className="p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2.5">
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
                        <p className="text-xs font-bold text-[#111827] truncate">
                          {store.name}
                        </p>
                        <p className="text-[11px] text-[#6B7280] truncate">
                          {saas.plan === 'premium' ? 'Premium' : 'Base'}
                          {saas.status === 'suspended' ? ' · Pausado' : ''} ·{' '}
                          {totals.visits.toLocaleString('es-AR')} visitas ·{' '}
                          <strong className="text-[#16A34A]">
                            {totals.orders.toLocaleString('es-AR')} WA
                          </strong>
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenStoreMetrics(store.id)}
                      className="h-8 px-2.5 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F3F4F6] text-[11px] font-semibold text-[#374151] inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <BarChart3 className="w-3.5 h-3.5" />
                      <span>Métricas</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onImpersonateStore(store.id)}
                      className="h-8 px-2.5 rounded-lg bg-[#111827] hover:bg-[#1F2937] text-white text-[11px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <LogIn className="w-3.5 h-3.5" />
                      <span>Entrar</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Compact Table (md+) */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E5E7EB] bg-[#F9FAFB] text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
                  <th className="py-2.5 pl-5 pr-3">Comercio</th>
                  <th className="py-2.5 px-3">Plan</th>
                  <th className="py-2.5 px-3 text-right">Visitas</th>
                  <th className="py-2.5 px-3 text-right">Pedidos WA</th>
                  <th className="py-2.5 pl-3 pr-5 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB] text-xs">
                {rankedStores.map((store) => {
                  const saas = getStoreSaas(store);
                  const totals = getLiveMonthTotals(
                    store,
                    metricsByKey,
                    currentMonthKey
                  );
                  return (
                    <tr
                      key={store.id}
                      className="hover:bg-[#F9FAFB] transition-colors"
                    >
                      <td className="py-3 pl-5 pr-3">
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
                            <p className="font-semibold text-[#111827] truncate">
                              {store.name}
                            </p>
                            <p className="text-[11px] text-[#6B7280] truncate">
                              {saas.customDomain || saas.subdomain}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`font-semibold ${
                            saas.plan === 'premium'
                              ? 'text-[#111827]'
                              : 'text-[#6B7280]'
                          }`}
                        >
                          {saas.plan === 'premium' ? 'Premium' : 'Base'}
                        </span>
                        {saas.status === 'suspended' && (
                          <span className="ml-1.5 text-[11px] font-semibold text-[#DC2626]">
                            (Pausado)
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right font-medium text-[#374151] tabular-nums whitespace-nowrap">
                        {totals.visits.toLocaleString('es-AR')}
                      </td>
                      <td className="py-3 px-3 text-right font-bold text-[#111827] tabular-nums whitespace-nowrap">
                        {totals.orders.toLocaleString('es-AR')}
                      </td>
                      <td className="py-3 pl-3 pr-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onOpenStoreMetrics(store.id)}
                            title="Ver métricas detalladas"
                            className="h-7 px-2 rounded-md border border-[#E5E7EB] bg-white hover:bg-[#F3F4F6] text-[11px] font-semibold text-[#374151] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <BarChart3 className="w-3 h-3" />
                            <span>Métricas</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onImpersonateStore(store.id)}
                            title="Entrar al /admin como cliente"
                            className="h-7 px-2 rounded-md border border-[#E5E7EB] bg-white hover:bg-[#111827] hover:text-white hover:border-[#111827] text-[11px] font-semibold text-[#111827] inline-flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <LogIn className="w-3 h-3" />
                            <span>Entrar</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
