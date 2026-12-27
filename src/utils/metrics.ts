import { MonthlyStoreMetrics, StoreConfig } from '../types';

export function getCurrentMonthKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function formatMonthLabel(monthKey: string): string {
  const [yearStr, monthStr] = monthKey.split('-');
  const year = parseInt(yearStr, 10);
  const monthIndex = parseInt(monthStr, 10) - 1;
  if (Number.isNaN(year) || Number.isNaN(monthIndex)) return monthKey;
  const date = new Date(year, monthIndex, 1);
  const formatted = date.toLocaleDateString('es-AR', {
    month: 'long',
    year: 'numeric',
  });
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export function createEmptyMetrics(monthKey: string): MonthlyStoreMetrics {
  return {
    monthKey,
    visits: 0,
    whatsappOrders: 0,
    restockRequests: 0,
  };
}

export function buildMonthlyClientReport(
  store: StoreConfig,
  metrics: MonthlyStoreMetrics
): string {
  const monthLabel = formatMonthLabel(metrics.monthKey);
  const conversion =
    metrics.visits > 0
      ? Math.round((metrics.whatsappOrders / metrics.visits) * 100)
      : 0;

  return [
    `📊 *Resumen mensual del catálogo — ${store.name}*`,
    `🗓️ Período: ${monthLabel}`,
    ``,
    `• 👀 Visitas al catálogo: *${metrics.visits}*`,
    `• 💬 Pedidos enviados a WhatsApp: *${metrics.whatsappOrders}*`,
    `• 🔔 Consultas de reposición ("Avisame"): *${metrics.restockRequests}*`,
    `• 📈 Tasa de conversión a pedido: *${conversion}%*`,
    ``,
    `Reporte generado desde tu catálogo web · DM2 Labs`,
  ].join('\n');
}
