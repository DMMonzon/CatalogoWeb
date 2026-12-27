import { useState } from 'react';
import {
  BarChart3,
  Bell,
  Check,
  ChevronRight,
  Copy,
  Crown,
  Eye,
  FileDown,
  MessageCircle,
  Percent,
  QrCode,
  Sparkles,
} from 'lucide-react';
import { MonthlyStoreMetrics, StoreConfig } from '../types';
import {
  buildMonthlyClientReport,
  formatMonthLabel,
} from '../utils/metrics';
import { HelpHint } from './HelpHint';

interface AdminProTabProps {
  store: StoreConfig;
  metrics: MonthlyStoreMetrics;
  onOpenStoryGenerator: () => void;
  onOpenBulkPrice: () => void;
  onOpenQrPoster: () => void;
  onDownloadPdf: () => void;
  onNotify: (message: string) => void;
}

export function AdminProTab({
  store,
  metrics,
  onOpenStoryGenerator,
  onOpenBulkPrice,
  onOpenQrPoster,
  onDownloadPdf,
  onNotify,
}: AdminProTabProps) {
  const [copiedReport, setCopiedReport] = useState(false);

  const monthLabel = formatMonthLabel(metrics.monthKey);
  const outOfStockCount = store.products.filter((p) => !p.inStock).length;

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

  return (
    <div className="space-y-4">
      {/* Pro Plan Prototype Context */}
      <div className="bg-white border border-[#E5E7EB] rounded-2xl p-3.5 flex items-center gap-3">
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
          style={{
            backgroundColor: 'var(--brand-primary-soft)',
            color: 'var(--brand-primary)',
          }}
        >
          <Crown className="w-5 h-5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <h2 className="text-sm font-bold text-[#111827]">
              Herramientas Plan Pro
            </h2>
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-[#F3F4F6] text-[#374151]">
              Demo activa
            </span>
          </div>
          <p className="text-[11.5px] text-[#6B7280] mt-0.5 leading-snug">
            Funciones premium diseñadas para vender más y ahorrar horas cada semana.
          </p>
        </div>
      </div>

      {/* Internal Monthly Activity Counter (For DM2 Labs Client Reporting) */}
      <section className="bg-white border border-[#E5E7EB] rounded-2xl p-4 space-y-3.5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5">
              <BarChart3 className="w-4 h-4 text-[#4B5563]" />
              <h3 className="text-xs font-bold text-[#111827]">
                Actividad del mes
              </h3>
              <HelpHint
                title="Contador interno de rendimiento"
                summary="Registra automáticamente cada visita a la vidriera, cada pedido enviado a WhatsApp y cada cliente que tocó 'Avisame cuando ingrese' durante el mes actual."
                tip="Usá el botón 'Copiar reporte mensual' para compartirle al comercio el retorno real de su catálogo."
              />
            </div>
            <p className="text-[11px] text-[#6B7280] mt-0.5">{monthLabel}</p>
          </div>

          <button
            type="button"
            onClick={handleCopyReport}
            className="h-8 px-2.5 rounded-lg border border-[#E5E7EB] bg-[#F8F9FA] hover:bg-white text-[11px] font-semibold text-[#111827] inline-flex items-center gap-1 cursor-pointer shrink-0"
          >
            {copiedReport ? (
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
            <div className="mt-1 text-xl font-extrabold text-[#111827] tabular-nums">
              {metrics.visits}
            </div>
          </div>

          <div className="rounded-xl bg-[#F8F9FA] border border-[#E5E7EB] p-2.5">
            <div className="flex items-center gap-1 text-[10.5px] font-medium text-[#6B7280]">
              <MessageCircle className="w-3 h-3 shrink-0 text-[#16A34A]" />
              <span className="truncate">Pedidos WA</span>
            </div>
            <div className="mt-1 text-xl font-extrabold text-[#111827] tabular-nums">
              {metrics.whatsappOrders}
            </div>
          </div>

          <div className="rounded-xl bg-[#F8F9FA] border border-[#E5E7EB] p-2.5">
            <div className="flex items-center gap-1 text-[10.5px] font-medium text-[#6B7280]">
              <Bell className="w-3 h-3 shrink-0" />
              <span className="truncate">Avisos</span>
            </div>
            <div className="mt-1 text-xl font-extrabold text-[#111827] tabular-nums">
              {metrics.restockRequests}
            </div>
          </div>
        </div>
      </section>

      {/* Premium Action Tools */}
      <section className="space-y-2.5">
        <button
          type="button"
          onClick={onOpenStoryGenerator}
          className="w-full bg-white border border-[#E5E7EB] hover:border-[#D1D5DB] rounded-2xl p-3.5 flex items-center gap-3 text-left cursor-pointer transition-colors"
        >
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
            style={{
              backgroundColor: 'var(--brand-primary-soft)',
              color: 'var(--brand-primary)',
            }}
          >
            <Sparkles className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-[13px] font-bold text-[#111827]">
              Crear Placa para Estado / Historia
            </div>
            <p className="text-[11.5px] text-[#6B7280] mt-0.5 leading-snug">
              Generá imágenes 9:16 con foto, precio, logo y etiqueta (Oferta, Nuevo, Últimos).
            </p>
          </div>
          <ChevronRight className="w-4 h-4 text-[#9CA3AF] shrink-0" />
        </button>

        <button
          type="button"
          onClick={onOpenBulkPrice}
          className="w-full bg-white border border-[#E5E7EB] hover:border-[#D1D5DB] rounded-2xl p-3.5 flex items-center gap-3 text-left cursor-pointer transition-colors"
        >
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
            style={{
              backgroundColor: 'var(--brand-primary-soft)',
              color: 'var(--brand-primary)',
            }}
          >
            <Percent className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-[13px] font-bold text-[#111827]">
              Ajuste masivo de precios + redondeo
            </div>
            <p className="text-[11.5px] text-[#6B7280] mt-0.5 leading-snug">
              Aplicá un % por categoría y redondeá automáticamente a $ 100, $ 500 o $ 1.000.
            </p>
          </div>
          <ChevronRight className="w-4 h-4 text-[#9CA3AF] shrink-0" />
        </button>

        <button
          type="button"
          onClick={onOpenQrPoster}
          className="w-full bg-white border border-[#E5E7EB] hover:border-[#D1D5DB] rounded-2xl p-3.5 flex items-center gap-3 text-left cursor-pointer transition-colors"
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
            <div className="text-[13px] font-bold text-[#111827]">
              Kit "Vidriera 24/7" (QR imprimible)
            </div>
            <p className="text-[11.5px] text-[#6B7280] mt-0.5 leading-snug">
              Cartel listo para imprimir y pegar en tu vidriera con tu código QR.
            </p>
          </div>
          <ChevronRight className="w-4 h-4 text-[#9CA3AF] shrink-0" />
        </button>

        <button
          type="button"
          onClick={onDownloadPdf}
          className="w-full bg-white border border-[#E5E7EB] hover:border-[#D1D5DB] rounded-2xl p-3.5 flex items-center gap-3 text-left cursor-pointer transition-colors"
        >
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
            style={{
              backgroundColor: 'var(--brand-primary-soft)',
              color: 'var(--brand-primary)',
            }}
          >
            <FileDown className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-[13px] font-bold text-[#111827]">
              Descargar Lista de Precios en PDF
            </div>
            <p className="text-[11.5px] text-[#6B7280] mt-0.5 leading-snug">
              Generá en 1 clic un PDF prolijo con tu logo, categorías y precios actualizados.
            </p>
          </div>
          <ChevronRight className="w-4 h-4 text-[#9CA3AF] shrink-0" />
        </button>
      </section>

      {/* Demand Capture Info Card */}
      <div className="rounded-2xl bg-[#F0FDF4] border border-[#BBF7D0] p-3.5 flex items-start gap-2.5">
        <Bell className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" />
        <div className="text-[11.5px] text-[#166534] leading-relaxed">
          <strong className="font-bold">Captura de demanda activa:</strong>{' '}
          {outOfStockCount > 0
            ? `Tenés ${outOfStockCount} ${
                outOfStockCount === 1 ? 'producto' : 'productos'
              } en reposición mostrando el botón "Avisame por WhatsApp cuando ingrese" en lugar de "Sin stock".`
            : 'Cuando pauses el stock de un artículo, tus clientes verán "Avisame por WhatsApp cuando ingrese" para no perder ventas.'}
        </div>
      </div>
    </div>
  );
}
