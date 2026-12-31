import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, LogOut, Store } from 'lucide-react';
import { StoreConfig } from '../types';
import { ATMOSPHERE_THEMES } from '../utils/color';
import { StoreLogoMark } from './StoreLogoMark';

interface DemoSwitcherProps {
  stores: StoreConfig[];
  activeStoreId: string;
  roleLabel: string;
  onSelectStore: (storeId: string) => void;
  onSwitchRole: () => void;
}

export function DemoSwitcher({
  stores,
  activeStoreId,
  roleLabel,
  onSelectStore,
  onSwitchRole,
}: DemoSwitcherProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const activeStore = stores.find((s) => s.id === activeStoreId) ?? stores[0];

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  return (
    <div
      ref={containerRef}
      className="relative z-40 border-b px-3 py-1.5 flex items-center justify-between gap-2 transition-colors"
      style={{
        backgroundColor: 'var(--app-surface-subtle)',
        borderColor: 'var(--app-border)',
      }}
    >
      <div
        className="flex items-center gap-1.5 min-w-0 text-[11px] font-medium"
        style={{ color: 'var(--app-ink-muted)' }}
      >
        <Store className="w-3.5 h-3.5 shrink-0" />
        <span className="truncate">{roleLabel}</span>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            aria-expanded={open}
            className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
            style={{
              backgroundColor: 'var(--app-surface)',
              borderColor: 'var(--app-border-strong)',
              color: 'var(--app-ink)',
            }}
          >
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: activeStore.primaryColor }}
            />
            <span>Catálogos</span>
            <ChevronDown
              className={`w-3 h-3 transition-transform duration-150 ${
                open ? 'rotate-180' : ''
              }`}
              style={{ color: 'var(--app-ink-muted)' }}
            />
          </button>

          {open && (
            <div
              role="menu"
              className="absolute right-0 mt-1.5 w-72 rounded-2xl border shadow-xl p-1.5 animate-fade-in"
              style={{
                backgroundColor: 'var(--app-surface)',
                borderColor: 'var(--app-border)',
              }}
            >
              <div
                className="px-2.5 py-1.5 text-[11px] font-medium"
                style={{ color: 'var(--app-ink-muted)' }}
              >
                Cambiar rápidamente de comercio
              </div>
              <div className="space-y-0.5 max-h-72 overflow-y-auto">
                {stores.map((store) => {
                  const isSelected = store.id === activeStoreId;
                  const isSuspended = store.saas?.status === 'suspended';
                  const atm =
                    ATMOSPHERE_THEMES[store.atmosphere ?? 'minimal'];
                  return (
                    <button
                      key={store.id}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        onSelectStore(store.id);
                        setOpen(false);
                      }}
                      className="w-full flex items-center justify-between gap-2.5 px-2.5 py-2.5 rounded-xl text-left transition-colors cursor-pointer"
                      style={{
                        backgroundColor: isSelected
                          ? 'var(--app-surface-subtle)'
                          : 'transparent',
                      }}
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
                          <div className="flex items-center gap-1.5">
                            <span
                              className="text-xs font-semibold truncate"
                              style={{ color: 'var(--app-ink)' }}
                            >
                              {store.name}
                            </span>
                            {isSuspended && (
                              <span className="text-[10px] font-bold text-[#DC2626] shrink-0">
                                · Pausado
                              </span>
                            )}
                          </div>
                          <div
                            className="text-[11px] truncate"
                            style={{ color: 'var(--app-ink-muted)' }}
                          >
                            {store.industry} · {atm.label}
                          </div>
                        </div>
                      </div>
                      {isSelected && (
                        <Check
                          className="w-4 h-4 shrink-0"
                          style={{ color: 'var(--app-ink)' }}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onSwitchRole}
          title="Volver a la pantalla de acceso por roles"
          className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
          style={{
            backgroundColor: 'var(--app-surface)',
            borderColor: 'var(--app-border-strong)',
            color: 'var(--app-ink)',
          }}
        >
          <LogOut className="w-3 h-3 shrink-0" />
          <span>Cambiar rol</span>
        </button>
      </div>
    </div>
  );
}
