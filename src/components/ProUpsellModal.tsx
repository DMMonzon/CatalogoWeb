import { useEffect } from 'react';
import {
  BarChart3,
  Bell,
  CheckCircle2,
  Crown,
  FileDown,
  MessageCircle,
  Percent,
  QrCode,
  Sparkles,
  X,
} from 'lucide-react';
import { ProFeatureKey, StoreConfig } from '../types';

interface ProUpsellModalProps {
  feature: ProFeatureKey | null;
  store: StoreConfig;
  onClose: () => void;
  onSimulatePremium: () => void;
  onRequestUpgrade?: (featureTitle: string) => void;
}

interface ProFeatureCopy {
  title: string;
  description: string;
  highlight: string;
  icon: typeof Sparkles;
}

const FEATURE_COPY: Record<ProFeatureKey, ProFeatureCopy> = {
  bulk_price: {
    title: 'Ajuste masivo de precios % + redondeo',
    description:
      'Actualizá una categoría entera o todo el catálogo en segundos y redondeá automáticamente a múltiplos de $ 100, $ 500 o $ 1.000.',
    highlight: 'Ej: +10% en Interiores · Redondeo limpio a $ 500',
    icon: Percent,
  },
  pdf_list: {
    title: 'Lista de precios en PDF en 1 clic',
    description:
      'Descargá al instante un PDF prolijo con tu logo, categorías, precio en efectivo/transferencia y precio de lista para enviar o imprimir.',
    highlight: 'Formato A4 listo para WhatsApp o mostrador',
    icon: FileDown,
  },
  story_poster: {
    title: 'Placa Editorial 9:16 para Estados e Historias',
    description:
      'Generá imágenes verticales Full-Bleed con estilo Glassmorphism, tu logo, precio destacado y etiqueta comercial listas para subir.',
    highlight: '1080×1920 px con vidrio esmerilado y descarga directa',
    icon: Sparkles,
  },
  restock_alert: {
    title: 'Captura de demanda "Avisame cuando vuelva"',
    description:
      'Reemplaza el cartel de Sin stock por un botón directo a WhatsApp para que el cliente te pida aviso y sepas exactamente qué reponer.',
    highlight: 'Recuperá ventas perdidas por falta temporal de stock',
    icon: Bell,
  },
  monthly_metrics: {
    title: 'Reporte mensual de visitas y pedidos',
    description:
      'Medí cuántas personas vieron tu catálogo, cuántos pedidos salieron a WhatsApp y qué productos sin stock te pidieron cada mes.',
    highlight: 'Métricas claras listas para copiar y compartir',
    icon: BarChart3,
  },
  qr_poster: {
    title: 'Kit "Vidriera 24/7" con código QR',
    description:
      'Generá un cartel imprimible con QR para pegar en tu vidriera y que los clientes miren precios y stock incluso con el local cerrado.',
    highlight: 'Descarga en alta resolución lista para imprimir',
    icon: QrCode,
  },
};

export function ProUpsellModal({
  feature,
  store,
  onClose,
  onSimulatePremium,
  onRequestUpgrade,
}: ProUpsellModalProps) {
  useEffect(() => {
    if (!feature) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [feature, onClose]);

  if (!feature) return null;

  const meta = FEATURE_COPY[feature];
  const Icon = meta.icon;

  const waMessage = `¡Hola DM2 Labs! Quiero activar el Plan Premium para el catálogo de *${store.name}* (me interesa especialmente: ${meta.title}).`;
  const waHref = `https://wa.me/5491158429103?text=${encodeURIComponent(waMessage)}`;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-[2px] p-0 sm:p-4 animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={meta.title}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm bg-white text-[#111827] rounded-t-3xl sm:rounded-3xl border border-[#E5E7EB] shadow-2xl overflow-hidden animate-sheet-up"
      >
        <div className="pt-2.5 pb-1 flex justify-center sm:hidden">
          <div className="w-10 h-1 rounded-full bg-[#D1D5DB]" />
        </div>

        <div className="px-5 pt-4 pb-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div
                className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: 'var(--brand-primary-soft)',
                  color: 'var(--brand-primary)',
                }}
              >
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <span className="inline-flex items-center gap-1 rounded-md bg-[#FEF3C7] border border-[#FDE68A] px-2 py-0.5 text-[10px] font-extrabold tracking-wide text-[#92400E] uppercase">
                  <Crown className="w-3 h-3" />
                  Plan Premium
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar ventana"
              className="w-9 h-9 rounded-xl border border-[#E5E7EB] flex items-center justify-center text-[#6B7280] hover:text-[#111827] cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-2">
            <h3 className="text-[16px] font-extrabold text-[#111827] leading-snug">
              {meta.title}
            </h3>
            <p className="text-[13px] text-[#4B5563] leading-relaxed">
              {meta.description}
            </p>
          </div>

          <div className="rounded-xl bg-[#F8F9FA] border border-[#E5E7EB] px-3.5 py-2.5 flex items-center gap-2 text-xs font-medium text-[#374151]">
            <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
            <span>{meta.highlight}</span>
          </div>

          <div className="space-y-2 pt-1">
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                onRequestUpgrade?.(meta.title);
                onClose();
              }}
              className="w-full h-12 px-4 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <MessageCircle className="w-4 h-4 shrink-0" />
              Activar Plan Premium
            </a>

            <button
              type="button"
              onClick={() => {
                onSimulatePremium();
                onClose();
              }}
              className="w-full h-10 px-4 rounded-xl bg-[#F3F4F6] hover:bg-[#E5E7EB] text-xs font-semibold text-[#374151] cursor-pointer transition-colors"
            >
              Probar ahora (cambiar simulador a Premium)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
