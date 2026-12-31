import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  ShoppingBag,
  Store,
  Zap,
} from 'lucide-react';
import {
  getStoreAccessUsername,
  getStoreSaas,
} from '../data/superadmin';
import { StoreConfig } from '../types';
import { StoreLogoMark } from './StoreLogoMark';

interface RoleLoginViewProps {
  stores: StoreConfig[];
  defaultStoreId: string;
  unreadSuperAdminCount: number;
  onEnterSuperAdmin: () => void;
  onEnterMerchant: (storeId: string) => void;
  onEnterStorefront: (storeId: string) => void;
}

export function RoleLoginView({
  stores,
  defaultStoreId,
  unreadSuperAdminCount,
  onEnterSuperAdmin,
  onEnterMerchant,
  onEnterStorefront,
}: RoleLoginViewProps) {
  const fallbackId = stores[0]?.id ?? '';
  const initialId = stores.some((s) => s.id === defaultStoreId)
    ? defaultStoreId
    : fallbackId;

  const [merchantStoreId, setMerchantStoreId] = useState<string>(initialId);
  const [customerStoreId, setCustomerStoreId] = useState<string>(initialId);

  // Keep selections valid if stores are added/deleted
  useEffect(() => {
    if (!stores.some((s) => s.id === merchantStoreId) && stores[0]) {
      setMerchantStoreId(stores[0].id);
    }
    if (!stores.some((s) => s.id === customerStoreId) && stores[0]) {
      setCustomerStoreId(stores[0].id);
    }
  }, [stores, merchantStoreId, customerStoreId]);

  const selectedMerchantStore = useMemo(
    () => stores.find((s) => s.id === merchantStoreId) ?? stores[0],
    [stores, merchantStoreId]
  );

  const selectedCustomerStore = useMemo(
    () => stores.find((s) => s.id === customerStoreId) ?? stores[0],
    [stores, customerStoreId]
  );

  const merchantSaas = selectedMerchantStore
    ? getStoreSaas(selectedMerchantStore)
    : null;
  const customerSaas = selectedCustomerStore
    ? getStoreSaas(selectedCustomerStore)
    : null;

  return (
    <div className="min-h-screen w-full bg-[#F8F9FA] text-[#111827] flex flex-col items-center justify-center px-4 py-8 sm:py-12">
      <div className="w-full max-w-xl bg-white border border-[#E5E7EB] rounded-3xl shadow-xs overflow-hidden">
        {/* Platform Brand Header */}
        <div className="px-6 sm:px-8 pt-7 pb-5 border-b border-[#E5E7EB] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#111827] text-white flex items-center justify-center shrink-0">
              <Zap className="w-5 h-5 text-[#FBBF24]" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">
                DM2 Labs · Catálogo Web
              </p>
              <h1 className="text-lg sm:text-xl font-bold tracking-tight text-[#111827] leading-tight">
                Acceso a la Plataforma
              </h1>
            </div>
          </div>

          <span className="text-xs font-semibold text-[#6B7280] tabular-nums shrink-0">
            {stores.length}{' '}
            {stores.length === 1 ? 'comercio' : 'comercios'}
          </span>
        </div>

        {/* 3 Role Access Cards */}
        <div className="p-5 sm:p-7 space-y-4">
          {/* Role 1: SuperAdmin */}
          <section className="rounded-2xl border border-[#E5E7EB] bg-[#F9FAFB] p-4 sm:p-5 space-y-3.5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#111827] text-white flex items-center justify-center shrink-0">
                  <Zap className="w-4 h-4 text-[#FBBF24]" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-sm font-bold text-[#111827]">
                      SuperAdmin
                    </h2>
                    <span className="text-[11px] font-medium text-[#6B7280]">
                      · Dueño de la plataforma
                    </span>
                  </div>
                  <p className="text-xs text-[#4B5563] mt-0.5 leading-relaxed">
                    Creá nuevos clientes en vivo, gestioná abonos, suspendé
                    cuentas y revisá métricas globales.
                  </p>
                </div>
              </div>

              {unreadSuperAdminCount > 0 && (
                <span className="px-2 py-0.5 rounded-md bg-[#DC2626] text-white text-[10.5px] font-bold tabular-nums shrink-0">
                  {unreadSuperAdminCount} sin leer
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={onEnterSuperAdmin}
              className="w-full h-11 px-4 rounded-xl bg-[#111827] hover:bg-[#1F2937] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <span>Ingresar al Panel /superadmin</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </section>

          {/* Role 2: Comerciante (/admin) */}
          <section className="rounded-2xl border border-[#E5E7EB] bg-white p-4 sm:p-5 space-y-3.5">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#F3F4F6] border border-[#E5E7EB] text-[#111827] flex items-center justify-center shrink-0">
                <Store className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-sm font-bold text-[#111827]">
                    Comerciante
                  </h2>
                  <span className="text-[11px] font-medium text-[#6B7280]">
                    · Panel /admin
                  </span>
                </div>
                <p className="text-xs text-[#4B5563] mt-0.5 leading-relaxed">
                  Cargá productos, precios, categorías, portada y placas 9:16
                  para tu local.
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              <div>
                <label
                  htmlFor="login-merchant-store"
                  className="block text-[11px] font-semibold text-[#374151] mb-1"
                >
                  Elegí el comercio con el que ingresás
                </label>
                <div className="flex items-center gap-2.5">
                  {selectedMerchantStore && (
                    <StoreLogoMark
                      name={selectedMerchantStore.name}
                      monogram={selectedMerchantStore.monogram}
                      logoUrl={selectedMerchantStore.logoUrl}
                      primaryColor={selectedMerchantStore.primaryColor}
                      useBrandVars={false}
                      size="xs"
                    />
                  )}
                  <select
                    id="login-merchant-store"
                    value={merchantStoreId}
                    onChange={(e) => setMerchantStoreId(e.target.value)}
                    className="flex-1 min-w-0 h-10 px-3 rounded-xl border border-[#D1D5DB] bg-white focus:border-[#111827] focus:outline-none text-xs font-semibold text-[#111827] cursor-pointer"
                  >
                    {stores.map((store) => {
                      const saas = getStoreSaas(store);
                      const username = getStoreAccessUsername(store);
                      const statusTag =
                        saas.status === 'suspended' ? ' · Pausado' : '';
                      return (
                        <option key={store.id} value={store.id}>
                          {store.name} (@{username}) —{' '}
                          {saas.plan === 'premium' ? 'Premium' : 'Base'}
                          {statusTag}
                        </option>
                      );
                    })}
                  </select>
                </div>
              </div>

              {merchantSaas?.status === 'suspended' && (
                <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] px-3 py-2 flex items-center gap-2 text-[11.5px] font-medium text-[#B91C1C]">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    Esta cuenta figura pausada · al ingresar verás el aviso de
                    abono pendiente.
                  </span>
                </div>
              )}

              <button
                type="button"
                disabled={!selectedMerchantStore}
                onClick={() =>
                  selectedMerchantStore &&
                  onEnterMerchant(selectedMerchantStore.id)
                }
                className="w-full h-11 px-4 rounded-xl border border-[#111827] bg-white hover:bg-[#111827] text-[#111827] hover:text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <span>Ingresar al Admin</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </section>

          {/* Role 3: Cliente / Comprador (Vidriera Pública) */}
          <section className="rounded-2xl border border-[#E5E7EB] bg-white p-4 sm:p-5 space-y-3.5">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] text-[#15803D] flex items-center justify-center shrink-0">
                <ShoppingBag className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-sm font-bold text-[#111827]">
                    Cliente / Comprador
                  </h2>
                  <span className="text-[11px] font-medium text-[#6B7280]">
                    · Vidriera Pública
                  </span>
                </div>
                <p className="text-xs text-[#4B5563] mt-0.5 leading-relaxed">
                  Explorá el catálogo mobile-first, mirá precios y enviá un
                  pedido directo por WhatsApp.
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              <div>
                <label
                  htmlFor="login-customer-store"
                  className="block text-[11px] font-semibold text-[#374151] mb-1"
                >
                  Elegí qué catálogo querés visitar
                </label>
                <div className="flex items-center gap-2.5">
                  {selectedCustomerStore && (
                    <StoreLogoMark
                      name={selectedCustomerStore.name}
                      monogram={selectedCustomerStore.monogram}
                      logoUrl={selectedCustomerStore.logoUrl}
                      primaryColor={selectedCustomerStore.primaryColor}
                      useBrandVars={false}
                      size="xs"
                    />
                  )}
                  <select
                    id="login-customer-store"
                    value={customerStoreId}
                    onChange={(e) => setCustomerStoreId(e.target.value)}
                    className="flex-1 min-w-0 h-10 px-3 rounded-xl border border-[#D1D5DB] bg-white focus:border-[#111827] focus:outline-none text-xs font-semibold text-[#111827] cursor-pointer"
                  >
                    {stores.map((store) => {
                      const saas = getStoreSaas(store);
                      const statusTag =
                        saas.status === 'suspended' ? ' · En mantenimiento' : '';
                      return (
                        <option key={store.id} value={store.id}>
                          {store.name} — {store.industry}
                          {statusTag}
                        </option>
                      );
                    })}
                  </select>
                </div>
              </div>

              {customerSaas?.status === 'suspended' && (
                <p className="text-[11px] text-[#6B7280]">
                  Este catálogo está temporalmente pausado · mostrará la
                  pantalla de mantenimiento.
                </p>
              )}

              <button
                type="button"
                disabled={!selectedCustomerStore}
                onClick={() =>
                  selectedCustomerStore &&
                  onEnterStorefront(selectedCustomerStore.id)
                }
                className="w-full h-11 px-4 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <span>Ver Catálogo</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </section>
        </div>

        {/* Prototype Footer Note */}
        <footer className="px-6 py-3.5 bg-[#F9FAFB] border-t border-[#E5E7EB] text-center">
          <p className="text-[11.5px] text-[#6B7280]">
            Modo Prototipo: acceso directo por rol (sin contraseña)
          </p>
        </footer>
      </div>
    </div>
  );
}
