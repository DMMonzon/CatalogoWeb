import { useMemo, useState } from 'react';
import {
  Clock,
  FileDown,
  LogIn,
  Package,
  Percent,
  QrCode,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { getStoreSaas } from '../../data/superadmin';
import { MonthlyStoreMetrics, StoreConfig } from '../../types';
import { StoreLogoMark } from '../StoreLogoMark';

interface SuperAdminMetricsSectionProps {
  stores: StoreConfig[];
  selectedStoreId: string;
  onSelectStoreId: (storeId: string) => void;
  metricsByKey: Record<string, MonthlyStoreMetrics>;
  currentMonthKey: string;
  onImpersonateStore: (storeId: string) => void;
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

export function SuperAdminMetricsSection({
  stores,
  selectedStoreId,
  onSelectStoreId,
  metricsByKey,
  currentMonthKey,
  onImpersonateStore,
}: SuperAdminMetricsSectionProps) {
  const store = useMemo(
    () => stores.find((s) => s.id === selectedStoreId) ?? stores[0],
    [stores, selectedStoreId]
  );
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (!store) return null;

  const saas = getStoreSaas(store);
  const liveMonth = metricsByKey[`${store.id}::${currentMonthKey}`];

  // Combine 14-day series with today's live clicks on the last bar
  const series = useMemo(() => {
    const base = saas.dailyStats;
    if (base.length === 0) return [];
    return base.map((point, idx) =>
      idx === base.length - 1
        ? {
            ...point,
            visits: point.visits + (liveMonth?.visits ?? 0),
            whatsappOrders:
              point.whatsappOrders + (liveMonth?.whatsappOrders ?? 0),
          }
        : point
    );
  }, [saas.dailyStats, liveMonth]);

  const totalVisits14d = series.reduce((sum, p) => sum + p.visits, 0);
  const totalOrders14d = series.reduce((sum, p) => sum + p.whatsappOrders, 0);
  const conversionRate =
    totalVisits14d > 0 ? (totalOrders14d / totalVisits14d) * 100 : 0;

  const maxVisits = Math.max(10, ...series.map((p) => p.visits));
  const activePoint =
    hoveredIdx !== null && series[hoveredIdx]
      ? series[hoveredIdx]
      : series[series.length - 1];

  const actionRows = [
    {
      label: 'Placas 9:16 generadas',
      count: saas.actionStats.storyPostersCreated,
      icon: Sparkles,
      note: 'Estados WhatsApp / Instagram',
    },
    {
      label: 'Listas de precios PDF',
      count: saas.actionStats.pdfDownloads,
      icon: FileDown,
      note: 'Descargas A4 en 1 clic',
    },
    {
      label: 'Carteles QR Vidriera 24/7',
      count: saas.actionStats.qrPostersShared,
      icon: QrCode,
      note: 'Impresos o compartidos',
    },
    {
      label: 'Ajustes masivos de precios %',
      count: saas.actionStats.bulkAdjustments,
      icon: Percent,
      note: 'Actualizaciones por categoría',
    },
  ].sort((a, b) => b.count - a.count);

  const maxActionCount = Math.max(1, ...actionRows.map((r) => r.count));
  const productPercent = Math.min(
    100,
    Math.round((store.products.length / Math.max(1, saas.productLimit)) * 100)
  );

  return (
    <div className="space-y-6">
      {/* Store Selector Bar */}
      <div className="bg-white border border-[#E5E7EB] rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <StoreLogoMark
            name={store.name}
            monogram={store.monogram}
            logoUrl={store.logoUrl}
            primaryColor={store.primaryColor}
            useBrandVars={false}
            size="sm"
          />
          <div className="min-w-0 flex-1">
            <label
              htmlFor="metrics-store-select"
              className="block text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]"
            >
              Analizando comercio
            </label>
            <select
              id="metrics-store-select"
              value={store.id}
              onChange={(e) => {
                onSelectStoreId(e.target.value);
                setHoveredIdx(null);
              }}
              className="mt-0.5 text-sm font-bold text-[#111827] bg-transparent focus:outline-none cursor-pointer pr-4 max-w-full"
            >
              {stores.map((s) => {
                const sMeta = getStoreSaas(s);
                return (
                  <option key={s.id} value={s.id}>
                    {s.name} ({sMeta.plan === 'premium' ? 'Premium' : 'Base'}
                    {sMeta.status === 'suspended' ? ' · Suspendido' : ''})
                  </option>
                );
              })}
            </select>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onImpersonateStore(store.id)}
          className="h-9 px-3.5 rounded-lg bg-[#111827] hover:bg-[#1F2937] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
        >
          <LogIn className="w-3.5 h-3.5" />
          <span>Entrar como cliente</span>
        </button>
      </div>

      {/* 4 Focused Metrics Tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E5E7EB] rounded-2xl p-4">
          <span className="text-xs font-semibold text-[#6B7280]">
            Visitas (últimos 14 días)
          </span>
          <p className="mt-2 text-2xl font-bold text-[#111827] tabular-nums">
            {totalVisits14d.toLocaleString('es-AR')}
          </p>
          <p className="mt-1 text-[11px] text-[#6B7280] tabular-nums">
            Prom. {Math.round(totalVisits14d / 14)} visitas / día
          </p>
        </div>

        <div className="bg-white border border-[#E5E7EB] rounded-2xl p-4">
          <span className="text-xs font-semibold text-[#6B7280]">
            Clics en WhatsApp (14 días)
          </span>
          <p className="mt-2 text-2xl font-bold text-[#16A34A] tabular-nums">
            {totalOrders14d.toLocaleString('es-AR')}
          </p>
          <p className="mt-1 text-[11px] text-[#6B7280] tabular-nums">
            Pedidos e iniciaciones directas
          </p>
        </div>

        <div className="bg-white border border-[#E5E7EB] rounded-2xl p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#6B7280]">
              Tasa de conversión estimada
            </span>
            <TrendingUp className="w-3.5 h-3.5 text-[#16A34A]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#111827] tabular-nums">
            {conversionRate.toFixed(1)}%
          </p>
          <p className="mt-1 text-[11px] text-[#6B7280]">
            Visitas que inician pedido por WhatsApp
          </p>
        </div>

        <div className="bg-white border border-[#E5E7EB] rounded-2xl p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#6B7280]">
              Último acceso al /admin
            </span>
            <Clock className="w-3.5 h-3.5 text-[#9CA3AF]" />
          </div>
          <p className="mt-2 text-xl font-bold text-[#111827]">
            {formatRelativeAccess(saas.lastAdminAccess)}
          </p>
          <p className="mt-1 text-[11px] text-[#6B7280] tabular-nums">
            {store.products.length} / {saas.productLimit} productos cargados
          </p>
        </div>
      </div>

      {/* Main Chart + Secondary Column */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* 14-Day Daily Bar Chart */}
        <section className="xl:col-span-8 bg-white border border-[#E5E7EB] rounded-2xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-[#111827]">
                Visitas vs. Pedidos a WhatsApp (14 días)
              </h2>
              <p className="text-xs text-[#6B7280] mt-0.5">
                Pasá el cursor o tocá una barra para inspeccionar el día
              </p>
            </div>

            <div className="flex items-center gap-4 text-xs">
              <span className="inline-flex items-center gap-1.5 text-[#4B5563] font-medium">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#CBD5E1]" />
                Visitas
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#111827] font-medium">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#16A34A]" />
                Clics WhatsApp
              </span>
            </div>
          </div>

          {/* Active Day Readout Strip */}
          {activePoint && (
            <div className="rounded-xl bg-[#F9FAFB] border border-[#E5E7EB] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs tabular-nums">
              <span className="font-semibold text-[#111827]">
                Día {activePoint.label}
                {hoveredIdx === null ? ' (Hoy)' : ''}
              </span>
              <div className="flex items-center gap-4">
                <span className="text-[#4B5563]">
                  Visitas:{' '}
                  <strong className="text-[#111827]">
                    {activePoint.visits}
                  </strong>
                </span>
                <span className="text-[#4B5563]">
                  Pedidos WA:{' '}
                  <strong className="text-[#16A34A]">
                    {activePoint.whatsappOrders}
                  </strong>
                </span>
                <span className="text-[#4B5563]">
                  Conv.:{' '}
                  <strong className="text-[#111827]">
                    {activePoint.visits > 0
                      ? `${((activePoint.whatsappOrders / activePoint.visits) * 100).toFixed(1)}%`
                      : '0%'}
                  </strong>
                </span>
              </div>
            </div>
          )}

          {/* Responsive SVG Chart */}
          <div className="w-full overflow-x-auto pt-2">
            <div className="min-w-[520px]">
              <svg
                viewBox="0 0 700 230"
                className="w-full h-56 overflow-visible"
                role="img"
                aria-label="Gráfico de visitas y pedidos a WhatsApp de los últimos 14 días"
              >
                {/* Horizontal grid lines */}
                {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
                  const y = 190 - ratio * 165;
                  const tickVal = Math.round(maxVisits * ratio);
                  return (
                    <g key={ratio}>
                      <line
                        x1={36}
                        x2={690}
                        y1={y}
                        y2={y}
                        stroke="#E5E7EB"
                        strokeDasharray={ratio === 0 ? undefined : '3 3'}
                      />
                      <text
                        x={28}
                        y={y + 4}
                        textAnchor="end"
                        className="fill-[#9CA3AF] text-[10px]"
                        style={{ fontVariantNumeric: 'tabular-nums' }}
                      >
                        {tickVal}
                      </text>
                    </g>
                  );
                })}

                {/* Grouped Bars */}
                {series.map((point, idx) => {
                  const colWidth = 650 / series.length;
                  const xCenter = 40 + idx * colWidth + colWidth / 2;
                  const visitsH = Math.max(
                    point.visits > 0 ? 3 : 0,
                    (point.visits / maxVisits) * 165
                  );
                  const ordersH = Math.max(
                    point.whatsappOrders > 0 ? 4 : 0,
                    (point.whatsappOrders / maxVisits) * 165
                  );
                  const isActive = hoveredIdx === idx;

                  return (
                    <g
                      key={point.dateKey}
                      onMouseEnter={() => setHoveredIdx(idx)}
                      onMouseLeave={() => setHoveredIdx(null)}
                      onClick={() => setHoveredIdx(idx)}
                      className="cursor-pointer"
                    >
                      {/* Hover column highlight */}
                      <rect
                        x={xCenter - colWidth / 2 + 2}
                        y={16}
                        width={colWidth - 4}
                        height={176}
                        rx={6}
                        fill={isActive ? '#F3F4F6' : 'transparent'}
                      />
                      {/* Visits bar */}
                      <rect
                        x={xCenter - 12}
                        y={190 - visitsH}
                        width={11}
                        height={visitsH}
                        rx={3}
                        fill={isActive ? '#64748B' : '#CBD5E1'}
                      />
                      {/* WhatsApp Orders bar */}
                      <rect
                        x={xCenter + 1}
                        y={190 - ordersH}
                        width={11}
                        height={ordersH}
                        rx={3}
                        fill="#16A34A"
                      />
                      {/* Date label */}
                      <text
                        x={xCenter}
                        y={212}
                        textAnchor="middle"
                        className={`text-[10px] ${
                          isActive
                            ? 'fill-[#111827] font-semibold'
                            : 'fill-[#6B7280]'
                        }`}
                        style={{ fontVariantNumeric: 'tabular-nums' }}
                      >
                        {point.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>
        </section>

        {/* Right Column: Catalog Capacity & Most Used Tools */}
        <div className="xl:col-span-4 space-y-6">
          {/* Products Capacity */}
          <section className="bg-white border border-[#E5E7EB] rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Package className="w-4 h-4 text-[#4B5563]" />
                <h3 className="text-sm font-bold text-[#111827]">
                  Catálogo cargado
                </h3>
              </div>
              <span className="text-xs font-bold text-[#111827] tabular-nums">
                {store.products.length} / {saas.productLimit}
              </span>
            </div>

            <div className="h-2 w-full rounded-full bg-[#F3F4F6] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#111827] transition-all"
                style={{ width: `${Math.max(4, productPercent)}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-[11px] text-[#6B7280] tabular-nums">
              <span>{store.categories.length} categorías activas</span>
              <span>
                {store.products.filter((p) => p.inStock).length} con stock
              </span>
            </div>
          </section>

          {/* Most Used Actions */}
          <section className="bg-white border border-[#E5E7EB] rounded-2xl p-5 space-y-4">
            <div>
              <h3 className="text-sm font-bold text-[#111827]">
                Acciones más usadas en /admin
              </h3>
              <p className="text-xs text-[#6B7280] mt-0.5">
                Adopción de herramientas de venta y gestión
              </p>
            </div>

            <div className="space-y-3.5">
              {actionRows.map((row) => {
                const Icon = row.icon;
                const pct = Math.round((row.count / maxActionCount) * 100);
                return (
                  <div key={row.label} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <Icon className="w-3.5 h-3.5 text-[#4B5563] shrink-0" />
                        <span className="font-semibold text-[#111827] truncate">
                          {row.label}
                        </span>
                      </div>
                      <span className="font-bold text-[#111827] tabular-nums shrink-0">
                        {row.count}
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[#F3F4F6] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#111827]"
                        style={{ width: `${row.count > 0 ? Math.max(6, pct) : 0}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-[#6B7280]">{row.note}</p>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
