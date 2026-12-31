import { useState } from 'react';
import {
  BarChart3,
  Building2,
  Inbox,
  LayoutDashboard,
  LogOut,
  Plus,
  Zap,
} from 'lucide-react';
import {
  AccountStatus,
  InboxThread,
  MonthlyStoreMetrics,
  StoreConfig,
  StoreSaasMeta,
} from '../../types';
import { SuperAdminDashboard } from './SuperAdminDashboard';
import { SuperAdminInboxSection } from './SuperAdminInboxSection';
import { SuperAdminMetricsSection } from './SuperAdminMetricsSection';
import { SuperAdminStoresSection } from './SuperAdminStoresSection';

export type SuperAdminSection = 'dashboard' | 'stores' | 'metrics' | 'inbox';

interface SuperAdminViewProps {
  stores: StoreConfig[];
  metricsByKey: Record<string, MonthlyStoreMetrics>;
  currentMonthKey: string;
  threads: InboxThread[];
  onExitToStorefront: () => void;
  onCreateStore: (newStore: StoreConfig) => void;
  onUpdateStoreSaas: (storeId: string, patch: Partial<StoreSaasMeta>) => void;
  onToggleStoreStatus: (storeId: string, nextStatus: AccountStatus) => void;
  onDeleteStore: (storeId: string) => void;
  onImpersonateStore: (storeId: string) => void;
  onMarkThreadRead: (threadId: string) => void;
  onReplyThread: (threadId: string, text: string) => void;
  onToggleResolved: (threadId: string) => void;
  onApproveUpgrade: (storeId: string, threadId: string) => void;
}

const SECTION_META: Record<
  SuperAdminSection,
  { title: string; breadcrumb: string; subtitle: string }
> = {
  dashboard: {
    title: 'Resumen Global',
    breadcrumb: 'Resumen Global',
    subtitle: 'Ingresos recurrentes, estado de suscripciones y alertas de cobro',
  },
  stores: {
    title: 'Gestión de Comercios',
    breadcrumb: 'Comercios',
    subtitle: 'Altas, planes, dominios personalizados y acceso directo como cliente',
  },
  metrics: {
    title: 'Estadísticas por Comercio',
    breadcrumb: 'Métricas',
    subtitle: 'Visitas al catálogo, clics en WhatsApp y uso real de herramientas',
  },
  inbox: {
    title: 'Centro de Mensajes y Feedback',
    breadcrumb: 'Mensajes',
    subtitle: 'Consultas de soporte, sugerencias y solicitudes de Plan Premium',
  },
};

export function SuperAdminView({
  stores,
  metricsByKey,
  currentMonthKey,
  threads,
  onExitToStorefront,
  onCreateStore,
  onUpdateStoreSaas,
  onToggleStoreStatus,
  onDeleteStore,
  onImpersonateStore,
  onMarkThreadRead,
  onReplyThread,
  onToggleResolved,
  onApproveUpgrade,
}: SuperAdminViewProps) {
  const [section, setSection] = useState<SuperAdminSection>('dashboard');
  const [metricsStoreId, setMetricsStoreId] = useState<string>(
    stores[0]?.id ?? ''
  );
  const [newStoreSignal, setNewStoreSignal] = useState(0);

  const unreadCount = threads.filter((t) => t.unread).length;
  const meta = SECTION_META[section];

  const handleOpenStoreMetrics = (storeId: string) => {
    setMetricsStoreId(storeId);
    setSection('metrics');
  };

  const handleTriggerNewStore = () => {
    setSection('stores');
    setNewStoreSignal((n) => n + 1);
  };

  const navItems: {
    key: SuperAdminSection;
    label: string;
    icon: typeof LayoutDashboard;
    badge?: number;
  }[] = [
    { key: 'dashboard', label: 'Resumen Global', icon: LayoutDashboard },
    { key: 'stores', label: 'Comercios', icon: Building2 },
    { key: 'metrics', label: 'Métricas', icon: BarChart3 },
    {
      key: 'inbox',
      label: 'Mensajes',
      icon: Inbox,
      badge: unreadCount > 0 ? unreadCount : undefined,
    },
  ];

  return (
    <div className="min-h-screen w-full bg-[#F8F9FA] text-[#111827] flex flex-col lg:flex-row">
      {/* Desktop Fixed Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-white border-r border-[#E5E7EB] sticky top-0 h-screen justify-between">
        <div>
          <div className="h-16 px-5 border-b border-[#E5E7EB] flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#111827] text-white flex items-center justify-center shrink-0">
              <Zap className="w-4 h-4 text-[#FBBF24]" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-[#111827] leading-tight truncate">
                DM2 Labs
              </p>
              <p className="text-[11px] font-medium text-[#6B7280] leading-tight">
                Panel SuperAdmin
              </p>
            </div>
          </div>

          <nav className="p-3 space-y-1" aria-label="Navegación SuperAdmin">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = section === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setSection(item.key)}
                  className={`w-full h-10 px-3 rounded-lg text-xs font-semibold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#111827] text-white'
                      : 'text-[#4B5563] hover:bg-[#F3F4F6] hover:text-[#111827]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5 truncate">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge !== undefined && (
                    <span
                      className={`px-1.5 py-0.5 rounded-md text-[10.5px] font-bold tabular-nums leading-none ${
                        active
                          ? 'bg-[#DC2626] text-white'
                          : 'bg-[#DC2626] text-white'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-3 border-t border-[#E5E7EB]">
          <button
            type="button"
            onClick={onExitToStorefront}
            className="w-full h-9 px-3 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F9FAFB] text-xs font-semibold text-[#374151] inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Cambiar rol / Salir</span>
          </button>
        </div>
      </aside>

      {/* Mobile Top Header & Horizontal Nav */}
      <div className="lg:hidden sticky top-0 z-30 bg-white border-b border-[#E5E7EB]">
        <div className="px-4 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-[#111827] text-white flex items-center justify-center shrink-0">
              <Zap className="w-3.5 h-3.5 text-[#FBBF24]" />
            </div>
            <span className="text-sm font-bold text-[#111827] truncate">
              DM2 Labs · SuperAdmin
            </span>
          </div>
          <button
            type="button"
            onClick={onExitToStorefront}
            className="h-8 px-2.5 rounded-lg border border-[#E5E7EB] text-xs font-semibold text-[#374151] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Cambiar rol</span>
          </button>
        </div>

        <div className="px-4 pb-2.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = section === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setSection(item.key)}
                className={`h-8 px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#111827] text-white'
                    : 'bg-[#F3F4F6] text-[#4B5563]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
                {item.badge !== undefined && (
                  <span className="px-1.5 py-0.5 rounded bg-[#DC2626] text-white text-[10px] font-bold leading-none tabular-nums">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Desktop Top Bar with Breadcrumbs + 1 Primary Action */}
        <header className="hidden lg:flex h-16 px-8 bg-white border-b border-[#E5E7EB] items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-2 text-xs text-[#6B7280] min-w-0">
            <span className="font-medium">DM2 Labs</span>
            <span>/</span>
            <span className="font-medium">SuperAdmin</span>
            <span>/</span>
            <span className="font-semibold text-[#111827] truncate">
              {meta.breadcrumb}
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {section !== 'stores' && (
              <button
                type="button"
                onClick={handleTriggerNewStore}
                className="h-9 px-3.5 rounded-lg bg-[#111827] hover:bg-[#1F2937] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Nuevo Comercio</span>
              </button>
            )}
            <button
              type="button"
              onClick={onExitToStorefront}
              className="h-9 px-3 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F9FAFB] text-xs font-semibold text-[#374151] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Cambiar rol</span>
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1440px] w-full mx-auto space-y-6">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-[#111827]">
              {meta.title}
            </h1>
            <p className="text-xs text-[#6B7280] mt-1">{meta.subtitle}</p>
          </div>

          {section === 'dashboard' && (
            <SuperAdminDashboard
              stores={stores}
              metricsByKey={metricsByKey}
              currentMonthKey={currentMonthKey}
              threads={threads}
              onGoToStores={() => setSection('stores')}
              onOpenNewStore={handleTriggerNewStore}
              onGoToInbox={() => setSection('inbox')}
              onOpenStoreMetrics={handleOpenStoreMetrics}
              onImpersonateStore={onImpersonateStore}
            />
          )}

          {section === 'stores' && (
            <SuperAdminStoresSection
              stores={stores}
              metricsByKey={metricsByKey}
              currentMonthKey={currentMonthKey}
              openNewModalSignal={newStoreSignal}
              onCreateStore={onCreateStore}
              onUpdateStoreSaas={onUpdateStoreSaas}
              onToggleStoreStatus={onToggleStoreStatus}
              onDeleteStore={onDeleteStore}
              onImpersonateStore={onImpersonateStore}
              onOpenStoreMetrics={handleOpenStoreMetrics}
            />
          )}

          {section === 'metrics' && (
            <SuperAdminMetricsSection
              stores={stores}
              selectedStoreId={metricsStoreId}
              onSelectStoreId={setMetricsStoreId}
              metricsByKey={metricsByKey}
              currentMonthKey={currentMonthKey}
              onImpersonateStore={onImpersonateStore}
            />
          )}

          {section === 'inbox' && (
            <SuperAdminInboxSection
              threads={threads}
              stores={stores}
              onMarkThreadRead={onMarkThreadRead}
              onReplyThread={onReplyThread}
              onToggleResolved={onToggleResolved}
              onApproveUpgrade={onApproveUpgrade}
              onImpersonateStore={onImpersonateStore}
            />
          )}
        </main>
      </div>
    </div>
  );
}
