import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Percent, X } from 'lucide-react';
import { StoreConfig } from '../types';
import { formatARS, getCardDisplayPrice } from '../utils/format';

export type RoundingStep = 1 | 100 | 500 | 1000;

export function applyPercentAndRounding(
  price: number,
  percent: number,
  roundTo: RoundingStep
): number {
  const adjusted = price * (1 + percent / 100);
  if (adjusted <= 0) return 0;
  if (roundTo === 1) return Math.round(adjusted);
  return Math.max(roundTo, Math.round(adjusted / roundTo) * roundTo);
}

interface BulkPriceSheetProps {
  isOpen: boolean;
  store: StoreConfig;
  onClose: () => void;
  onApply: (
    category: string,
    percent: number,
    roundTo: RoundingStep
  ) => void;
}

const PERCENT_PRESETS = [5, 10, 15, 20, -10];
const ROUNDING_OPTIONS: { value: RoundingStep; label: string }[] = [
  { value: 1, label: 'Exacto' },
  { value: 100, label: '$ 100' },
  { value: 500, label: '$ 500' },
  { value: 1000, label: '$ 1.000' },
];

export function BulkPriceSheet({
  isOpen,
  store,
  onClose,
  onApply,
}: BulkPriceSheetProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('Todas');
  const [percentStr, setPercentStr] = useState<string>('10');
  const [roundTo, setRoundTo] = useState<RoundingStep>(500);

  useEffect(() => {
    if (!isOpen) return;
    setSelectedCategory('Todas');
    setPercentStr('10');
    setRoundTo(500);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const categories = useMemo(() => {
    const merged = Array.from(
      new Set([...store.categories, ...store.products.map((p) => p.category)])
    );
    return ['Todas', ...merged];
  }, [store.categories, store.products]);

  const parsedPercent = useMemo(() => {
    const num = parseFloat(percentStr.replace(',', '.'));
    if (Number.isNaN(num)) return 0;
    return Math.min(200, Math.max(-80, num));
  }, [percentStr]);

  const affectedProducts = useMemo(() => {
    return store.products.filter((p) => {
      if (p.priceMode === 'consult') return false;
      if (selectedCategory !== 'Todas' && p.category !== selectedCategory) {
        return false;
      }
      return true;
    });
  }, [store.products, selectedCategory]);

  if (!isOpen) return null;

  const canApply = affectedProducts.length > 0 && parsedPercent !== 0;

  return (
    <div
      className="fixed inset-0 z-[65] flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-[2px] animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Ajuste masivo de precios"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white text-[#111827] rounded-t-3xl sm:rounded-3xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl animate-sheet-up"
      >
        <div className="pt-2.5 pb-1 flex justify-center shrink-0 sm:hidden">
          <div className="w-10 h-1 rounded-full bg-[#D1D5DB]" />
        </div>

        <div className="px-4 py-3 border-b border-[#E5E7EB] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div
              className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
              style={{
                backgroundColor: 'var(--brand-primary-soft)',
                color: 'var(--brand-primary)',
              }}
            >
              <Percent className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-[#111827] truncate">
                Ajuste masivo de precios
              </h3>
              <p className="text-[11px] text-[#6B7280]">
                Porcentaje + redondeo automático · Plan Pro
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ajuste masivo"
            className="w-9 h-9 rounded-xl border border-[#E5E7EB] flex items-center justify-center text-[#4B5563] hover:text-[#111827] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
          {/* Category Scope */}
          <div>
            <label className="block text-xs font-semibold text-[#374151] mb-1">
              ¿A qué categoría aplicar el ajuste?
            </label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-white border border-[#D1D5DB] text-xs font-semibold text-[#111827] focus:outline-none focus:border-[#111827]"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'Todas' ? 'Todo el catálogo' : `Categoría: ${cat}`}
                </option>
              ))}
            </select>
          </div>

          {/* Percentage Selector */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-[#374151]">
              Porcentaje de ajuste (aumento o rebaja)
            </label>
            <div className="flex items-center gap-2">
              <div className="relative w-24 shrink-0">
                <input
                  type="number"
                  step="1"
                  min={-80}
                  max={200}
                  value={percentStr}
                  onChange={(e) => setPercentStr(e.target.value)}
                  className="w-full h-10 pl-3 pr-7 rounded-xl bg-white border border-[#D1D5DB] text-sm font-bold tabular-nums text-[#111827] focus:outline-none focus:border-[#111827]"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-[#6B7280]">
                  %
                </span>
              </div>
              <div className="flex items-center gap-1 flex-1 overflow-x-auto no-scrollbar">
                {PERCENT_PRESETS.map((preset) => {
                  const active = parsedPercent === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setPercentStr(String(preset))}
                      className={`h-10 px-2.5 rounded-xl border text-xs font-semibold tabular-nums cursor-pointer shrink-0 transition-colors ${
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
                      {preset > 0 ? `+${preset}%` : `${preset}%`}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Rounding Rule */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#374151]">
              Redondeo automático a múltiplos de
            </label>
            <div className="grid grid-cols-4 gap-1.5 p-1 rounded-xl bg-[#F3F4F6]">
              {ROUNDING_OPTIONS.map((opt) => {
                const active = roundTo === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setRoundTo(opt.value)}
                    className={`h-9 rounded-lg text-[11.5px] font-semibold tabular-nums cursor-pointer transition-colors ${
                      active
                        ? 'bg-white text-[#111827] shadow-xs'
                        : 'text-[#6B7280] hover:text-[#111827]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live Preview */}
          <div className="rounded-2xl bg-[#F8F9FA] border border-[#E5E7EB] p-3.5 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#111827]">
                Vista previa en vivo
              </span>
              <span className="text-[11px] text-[#6B7280] tabular-nums">
                {affectedProducts.length}{' '}
                {affectedProducts.length === 1 ? 'producto' : 'productos'}
              </span>
            </div>

            {affectedProducts.length > 0 ? (
              <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                {affectedProducts.map((product) => {
                  const { listPrice } = getCardDisplayPrice(product);
                  const nextPrice = applyPercentAndRounding(
                    listPrice,
                    parsedPercent,
                    roundTo
                  );
                  return (
                    <div
                      key={product.id}
                      className="flex items-center justify-between gap-2 text-xs py-1.5 border-b border-[#E5E7EB]/70 last:border-b-0"
                    >
                      <span className="text-[#374151] font-medium truncate">
                        {product.title}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0 tabular-nums">
                        <span className="text-[#6B7280] line-through text-[11px]">
                          {formatARS(listPrice)}
                        </span>
                        <ArrowRight className="w-3 h-3 text-[#9CA3AF]" />
                        <span className="font-bold text-[#111827]">
                          {formatARS(nextPrice)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-[#6B7280]">
                No hay productos con precio numérico en esta categoría (los artículos "A consultar" no se modifican).
              </p>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="shrink-0 border-t border-[#E5E7EB] bg-white px-4 py-3.5">
          <button
            type="button"
            disabled={!canApply}
            onClick={() => {
              onApply(selectedCategory, parsedPercent, roundTo);
              onClose();
            }}
            className="w-full h-12 px-4 rounded-xl text-sm font-semibold cursor-pointer disabled:opacity-45"
            style={{
              backgroundColor: 'var(--brand-primary)',
              color: 'var(--brand-primary-fg)',
            }}
          >
            Aplicar {parsedPercent > 0 ? `+${parsedPercent}%` : `${parsedPercent}%`} a{' '}
            {affectedProducts.length}{' '}
            {affectedProducts.length === 1 ? 'producto' : 'productos'}
          </button>
        </div>
      </div>
    </div>
  );
}
