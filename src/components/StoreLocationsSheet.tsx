import { useEffect, useState } from 'react';
import { Clock, ExternalLink, MapPin, Navigation, X } from 'lucide-react';
import { StoreBranch, StoreConfig } from '../types';

interface StoreLocationsSheetProps {
  isOpen: boolean;
  store: StoreConfig;
  scheduleSummary: string;
  onClose: () => void;
}

export function StoreLocationsSheet({
  isOpen,
  store,
  scheduleSummary,
  onClose,
}: StoreLocationsSheetProps) {
  const branches: StoreBranch[] =
    store.branches && store.branches.length > 0
      ? store.branches
      : [
          {
            id: 'default-branch',
            name: store.name,
            address: store.address,
            scheduleNote: scheduleSummary,
          },
        ];

  const [activeBranchId, setActiveBranchId] = useState<string>(branches[0].id);

  useEffect(() => {
    if (!isOpen) return;
    setActiveBranchId(branches[0]?.id ?? 'default-branch');
  }, [isOpen, store.id, branches.length]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const activeBranch =
    branches.find((b) => b.id === activeBranchId) ?? branches[0];

  const embedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(
    activeBranch.address
  )}&t=&z=15&ie=UTF8&iwloc=&output=embed`;

  const directionsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    activeBranch.address
  )}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-[2px] animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Ubicación de ${store.name}`}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-t-3xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl animate-sheet-up border-t"
        style={{
          backgroundColor: 'var(--app-surface)',
          borderColor: 'var(--app-border)',
          color: 'var(--app-ink)',
        }}
      >
        {/* Drag Handle */}
        <div className="pt-2.5 pb-1 flex justify-center shrink-0">
          <div
            className="w-10 h-1 rounded-full"
            style={{ backgroundColor: 'var(--app-border-strong)' }}
          />
        </div>

        {/* Sheet Header */}
        <div
          className="px-4 py-3 border-b flex items-center justify-between gap-2 shrink-0"
          style={{ borderColor: 'var(--app-border)' }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
              style={{
                backgroundColor: 'var(--brand-primary-soft)',
                color: 'var(--brand-primary)',
              }}
            >
              <MapPin className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2
                className="text-sm font-bold truncate"
                style={{ color: 'var(--app-ink)' }}
              >
                {branches.length > 1
                  ? `Nuestras sucursales (${branches.length})`
                  : 'Dónde estamos'}
              </h2>
              <p
                className="text-[11.5px] truncate"
                style={{ color: 'var(--app-ink-muted)' }}
              >
                {store.name}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar mapa"
            className="w-9 h-9 rounded-xl border flex items-center justify-center cursor-pointer shrink-0"
            style={{
              backgroundColor: 'var(--app-surface)',
              borderColor: 'var(--app-border)',
              color: 'var(--app-ink)',
            }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3.5">
          {/* Multi-Branch Selector Tabs */}
          {branches.length > 1 && (
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
              {branches.map((branch) => {
                const isSelected = branch.id === activeBranch.id;
                return (
                  <button
                    key={branch.id}
                    type="button"
                    onClick={() => setActiveBranchId(branch.id)}
                    className="h-9 px-3.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors cursor-pointer"
                    style={
                      isSelected
                        ? {
                            backgroundColor: 'var(--brand-primary)',
                            color: 'var(--brand-primary-fg)',
                            borderColor: 'transparent',
                          }
                        : {
                            backgroundColor: 'var(--app-canvas)',
                            color: 'var(--app-ink-secondary)',
                            borderColor: 'var(--app-border)',
                          }
                    }
                  >
                    {branch.name}
                  </button>
                );
              })}
            </div>
          )}

          {/* Embedded Google Maps Iframe (Zero API Key) */}
          <div
            className="w-full aspect-[16/11] rounded-2xl overflow-hidden border relative"
            style={{
              backgroundColor: 'var(--app-surface-subtle)',
              borderColor: 'var(--app-border)',
            }}
          >
            <iframe
              key={activeBranch.id + activeBranch.address}
              title={`Mapa de ${activeBranch.name}`}
              src={embedUrl}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="w-full h-full border-0"
            />
          </div>

          {/* Branch Details Card */}
          <div
            className="rounded-2xl border p-3.5 space-y-2"
            style={{
              backgroundColor: 'var(--app-canvas)',
              borderColor: 'var(--app-border)',
            }}
          >
            <div className="flex items-start gap-2.5">
              <MapPin
                className="w-4 h-4 shrink-0 mt-0.5"
                style={{ color: 'var(--brand-primary)' }}
              />
              <div className="min-w-0">
                <p
                  className="text-xs font-bold"
                  style={{ color: 'var(--app-ink)' }}
                >
                  {activeBranch.name}
                </p>
                <p
                  className="text-xs mt-0.5 leading-snug"
                  style={{ color: 'var(--app-ink-secondary)' }}
                >
                  {activeBranch.address}
                </p>
              </div>
            </div>

            <div
              className="pt-2 border-t flex items-start gap-2.5 text-[11.5px]"
              style={{
                borderColor: 'var(--app-border)',
                color: 'var(--app-ink-muted)',
              }}
            >
              <Clock className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>{activeBranch.scheduleNote || scheduleSummary}</span>
            </div>
          </div>
        </div>

        {/* Sticky Directions CTA */}
        <div
          className="shrink-0 border-t px-4 py-3.5"
          style={{
            backgroundColor: 'var(--app-surface)',
            borderColor: 'var(--app-border)',
          }}
        >
          <a
            href={directionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full h-12 px-4 rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-transform active:scale-[0.985]"
            style={{
              backgroundColor: 'var(--brand-primary)',
              color: 'var(--brand-primary-fg)',
            }}
          >
            <Navigation className="w-4 h-4 shrink-0" />
            <span>Abrir en Google Maps / Cómo llegar</span>
            <ExternalLink className="w-3.5 h-3.5 opacity-80 shrink-0" />
          </a>
        </div>
      </div>
    </div>
  );
}
