import { useEffect, useState } from 'react';
import { HelpCircle, Lightbulb, X } from 'lucide-react';

interface HelpHintProps {
  title: string;
  summary: string;
  steps?: string[];
  tip?: string;
  ariaLabel?: string;
}

export function HelpHint({
  title,
  summary,
  steps,
  tip,
  ariaLabel,
}: HelpHintProps) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen(true);
        }}
        aria-label={ariaLabel ?? `Ayuda sobre ${title}`}
        title={`Ayuda: ${title}`}
        className="w-7 h-7 -my-1 rounded-full inline-flex items-center justify-center text-[#9CA3AF] hover:text-[#111827] hover:bg-[#F3F4F6] transition-colors cursor-pointer shrink-0"
      >
        <HelpCircle className="w-4 h-4" />
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[75] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/45 backdrop-blur-[2px] animate-fade-in"
          onClick={(e) => {
            e.stopPropagation();
            setOpen(false);
          }}
          role="dialog"
          aria-modal="true"
          aria-label={title}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-3xl border border-[#E5E7EB] shadow-2xl overflow-hidden animate-sheet-up"
          >
            <div className="pt-2.5 pb-1 flex justify-center sm:hidden">
              <div className="w-10 h-1 rounded-full bg-[#D1D5DB]" />
            </div>

            <div className="px-5 py-3.5 border-b border-[#E5E7EB] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <div
                  className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: 'var(--brand-primary-soft)',
                    color: 'var(--brand-primary)',
                  }}
                >
                  <HelpCircle className="w-4 h-4" />
                </div>
                <h4 className="text-sm font-bold text-[#111827] truncate">
                  {title}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Cerrar ayuda"
                className="w-9 h-9 rounded-xl border border-[#E5E7EB] flex items-center justify-center text-[#4B5563] hover:text-[#111827] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-5 py-4 space-y-3.5 max-h-[70vh] overflow-y-auto">
              <p className="text-[13px] text-[#374151] leading-relaxed">
                {summary}
              </p>

              {steps && steps.length > 0 && (
                <ol className="space-y-2">
                  {steps.map((step, index) => (
                    <li
                      key={index}
                      className="flex items-start gap-2.5 text-[12.5px] text-[#374151] leading-relaxed"
                    >
                      <span
                        className="w-5 h-5 rounded-full text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums"
                        style={{
                          backgroundColor: 'var(--brand-primary-soft)',
                          color: 'var(--brand-primary)',
                        }}
                      >
                        {index + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              )}

              {tip && (
                <div className="rounded-xl bg-[#F8F9FA] border border-[#E5E7EB] px-3.5 py-2.5 flex items-start gap-2 text-[12px] text-[#4B5563] leading-relaxed">
                  <Lightbulb className="w-4 h-4 text-[#6B7280] shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-[#111827]">Consejo:</strong> {tip}
                  </span>
                </div>
              )}
            </div>

            <div className="px-5 py-3.5 border-t border-[#E5E7EB] bg-white">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="w-full h-11 rounded-xl text-xs font-semibold cursor-pointer"
                style={{
                  backgroundColor: 'var(--brand-primary)',
                  color: 'var(--brand-primary-fg)',
                }}
              >
                Entendido
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
