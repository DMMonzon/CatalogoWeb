import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Layers } from 'lucide-react';
import { StoreConfig } from '../types';
import { StoreLogoMark } from './StoreLogoMark';

interface DemoSwitcherProps {
  stores: StoreConfig[];
  activeStoreId: string;
  onSelectStore: (storeId: string) => void;
}

export function DemoSwitcher({
  stores,
  activeStoreId,
  onSelectStore,
}: DemoSwitcherProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const activeStore = stores.find((s) => s.id === activeStoreId) ?? stores[0];

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  return (
    <div
      ref={containerRef}
      className="relative z-40 bg-[#F1F3F5] border-b border-[#E5E7EB] px-3.5 py-1.5 flex items-center justify-between gap-2"
    >
      <div className="flex items-center gap-1.5 min-w-0 text-[11px] font-medium text-[#6B7280]">
        <Layers className="w-3.5 h-3.5 shrink-0 text-[#6B7280]" />
        <span className="truncate">Marca blanca · Demo multi-rubro</span>
      </div>

      <div className="relative shrink-0">
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          className="inline-flex items-center gap-1.5 rounded-full bg-white border border-[#D1D5DB] px-2.5 py-1 text-[11px] font-semibold text-[#111827] hover:border-[#9CA3AF] transition-colors cursor-pointer whitespace-nowrap"
        >
          <span
            className="w-2 h-2 rounded-full shrink-0"
            style={{ backgroundColor: activeStore.primaryColor }}
          />
          <span>Cambiar Demo</span>
          <ChevronDown
            className={`w-3 h-3 text-[#6B7280] transition-transform duration-150 ${
              open ? 'rotate-180' : ''
            }`}
          />
        </button>

        {open && (
          <div
            role="menu"
            className="absolute right-0 mt-1.5 w-64 rounded-2xl bg-white border border-[#E5E7EB] shadow-xl p-1.5 animate-fade-in"
          >
            <div className="px-2.5 py-1.5 text-[11px] font-medium text-[#6B7280]">
              Probá otro rubro al instante
            </div>
            <div className="space-y-0.5">
              {stores.map((store) => {
                const isSelected = store.id === activeStoreId;
                return (
                  <button
                    key={store.id}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onSelectStore(store.id);
                      setOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-2.5 rounded-xl text-left transition-colors cursor-pointer ${
                      isSelected ? 'bg-[#F3F4F6]' : 'hover:bg-[#F8F9FA]'
                    }`}
                  >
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
                        <div className="text-xs font-semibold text-[#111827] truncate">
                          {store.name}
                        </div>
                        <div className="text-[11px] text-[#6B7280] truncate">
                          {store.industry}
                        </div>
                      </div>
                    </div>
                    {isSelected && (
                      <Check className="w-4 h-4 shrink-0 text-[#111827]" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
