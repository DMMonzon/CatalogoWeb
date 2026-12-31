import {
  AlertTriangle,
  ArrowLeft,
  MessageCircle,
  ShieldAlert,
  Wrench,
} from 'lucide-react';
import { DM2_WHATSAPP_PHONE, getStoreSaas } from '../data/superadmin';
import { StoreConfig } from '../types';
import { formatARS } from '../utils/format';
import { StoreLogoMark } from './StoreLogoMark';

interface SuspendedStorefrontViewProps {
  store: StoreConfig;
  onOpenAdmin: () => void;
}

export function SuspendedStorefrontView({
  store,
  onOpenAdmin,
}: SuspendedStorefrontViewProps) {
  const cleanPhone = store.whatsappPhone.replace(/[^\d]/g, '');
  const waHref = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(
    `¡Hola ${store.name}! Quería hacer una consulta sobre sus productos y precios.`
  )}`;

  return (
    <div className="flex-1 flex flex-col justify-between px-6 py-12 bg-[#F8F9FA] text-[#111827]">
      <div className="flex-1 flex flex-col items-center justify-center text-center max-w-xs mx-auto space-y-5">
        <div className="relative">
          <StoreLogoMark
            name={store.name}
            monogram={store.monogram}
            logoUrl={store.logoUrl}
            primaryColor={store.primaryColor}
            useBrandVars={false}
            size="lg"
          />
          <div className="w-7 h-7 rounded-full bg-white border border-[#E5E7EB] shadow-xs flex items-center justify-center absolute -bottom-1.5 -right-1.5 text-[#4B5563]">
            <Wrench className="w-3.5 h-3.5" />
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
            {store.name}
          </p>
          <h1 className="text-xl font-bold tracking-tight text-[#111827] leading-snug">
            Catálogo temporalmente en mantenimiento
          </h1>
          <p className="text-sm text-[#4B5563] leading-relaxed">
            Estamos actualizando nuestra vidriera online. Contactá directamente
            con el local para consultar precios, stock o hacer tu pedido.
          </p>
        </div>

        <div className="w-full pt-2 space-y-2.5">
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full h-12 px-5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <MessageCircle className="w-4 h-4 shrink-0" />
            <span>Escribir al local por WhatsApp</span>
          </a>

          {store.address && (
            <p className="text-xs text-[#6B7280] pt-1">{store.address}</p>
          )}
        </div>
      </div>

      <footer className="pt-8 border-t border-[#E5E7EB] flex items-center justify-between text-[11px] text-[#6B7280]">
        <span>Plataforma por DM2 Labs</span>
        <button
          type="button"
          onClick={onOpenAdmin}
          className="font-semibold text-[#374151] hover:text-[#111827] underline underline-offset-2 cursor-pointer"
        >
          Acceso comerciante
        </button>
      </footer>
    </div>
  );
}

interface SuspendedAdminViewProps {
  store: StoreConfig;
  isImpersonating?: boolean;
  onBackToStorefront: () => void;
  onSwitchRole?: () => void;
  onEnterAnywayAsSuperAdmin?: () => void;
}

export function SuspendedAdminView({
  store,
  isImpersonating = false,
  onBackToStorefront,
  onSwitchRole,
  onEnterAnywayAsSuperAdmin,
}: SuspendedAdminViewProps) {
  const saas = getStoreSaas(store);
  const waMessage = `¡Hola DM2 Labs! Mi cuenta de *${store.name}* (${saas.subdomain}) figura pausada por abono pendiente y quiero regularizar el pago para reactivar el catálogo.`;
  const waHref = `https://wa.me/${DM2_WHATSAPP_PHONE}?text=${encodeURIComponent(
    waMessage
  )}`;

  return (
    <div className="flex-1 flex flex-col justify-between px-5 py-8 bg-[#F8F9FA] text-[#111827]">
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onBackToStorefront}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4B5563] hover:text-[#111827] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Ver vidriera pública</span>
          </button>

          {onSwitchRole && (
            <button
              type="button"
              onClick={onSwitchRole}
              className="text-xs font-semibold text-[#374151] hover:text-[#111827] underline underline-offset-2 cursor-pointer"
            >
              Cambiar rol
            </button>
          )}
        </div>

        <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6 space-y-5">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626] flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#DC2626]">
                Acceso pausado · /admin
              </p>
              <h1 className="text-[17px] font-bold text-[#111827] leading-snug mt-0.5">
                Tu cuenta se encuentra pausada por abono pendiente
              </h1>
            </div>
          </div>

          <p className="text-[13px] text-[#4B5563] leading-relaxed">
            Tus productos, fotos y configuraciones de{' '}
            <strong className="text-[#111827]">{store.name}</strong> están
            resguardados. Apenas regularices el abono mensual, reactivamos tu
            vidriera y panel de edición al instante.
          </p>

          <div className="rounded-xl bg-[#F8F9FA] border border-[#E5E7EB] divide-y divide-[#E5E7EB] text-xs">
            <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
              <span className="text-[#6B7280]">Plan contratado</span>
              <span className="font-semibold text-[#111827]">
                {saas.plan === 'premium' ? 'Plan Premium' : 'Plan Base'}
              </span>
            </div>
            <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
              <span className="text-[#6B7280]">Abono mensual</span>
              <span className="font-bold text-[#111827] tabular-nums">
                {formatARS(saas.monthlyPrice)}
              </span>
            </div>
            <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
              <span className="text-[#6B7280]">Vencimiento registrado</span>
              <span className="font-semibold text-[#DC2626] tabular-nums">
                {saas.dueDate.split('-').reverse().join('/')}
              </span>
            </div>
          </div>

          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full h-12 px-4 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <MessageCircle className="w-4 h-4 shrink-0" />
            <span>Regularizar por WhatsApp con DM2 Labs</span>
          </a>

          {isImpersonating && onEnterAnywayAsSuperAdmin && (
            <div className="pt-2 border-t border-[#E5E7EB] space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#92400E]">
                <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                <span>Estás viendo la pantalla que recibe el comerciante.</span>
              </div>
              <button
                type="button"
                onClick={onEnterAnywayAsSuperAdmin}
                className="w-full h-10 px-3.5 rounded-xl border border-[#D1D5DB] bg-white hover:bg-[#F3F4F6] text-xs font-semibold text-[#111827] cursor-pointer transition-colors"
              >
                Ingresar igual al /admin (modo SuperAdmin)
              </button>
            </div>
          )}
        </div>
      </div>

      <p className="text-center text-[11px] text-[#6B7280] pt-6">
        Soporte de cobranzas · DM2 Labs
      </p>
    </div>
  );
}
