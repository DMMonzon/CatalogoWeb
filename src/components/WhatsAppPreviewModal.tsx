import { useEffect, useState } from 'react';
import { Check, Copy, ExternalLink, MessageCircle, X } from 'lucide-react';
import { WhatsAppPreviewData } from '../types';
import { formatPhoneDisplay } from '../utils/format';

interface WhatsAppPreviewModalProps {
  preview: WhatsAppPreviewData | null;
  onClose: () => void;
  onNotify: (message: string) => void;
}

function renderFormattedLine(line: string, lineIndex: number) {
  if (!line.trim()) {
    return <div key={lineIndex} className="h-2.5" />;
  }
  const parts = line.split(/(\*[^*]+\*)/g);
  return (
    <p key={lineIndex} className="leading-relaxed">
      {parts.map((part, idx) => {
        if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
          return (
            <strong key={idx} className="font-semibold text-[#111827]">
              {part.slice(1, -1)}
            </strong>
          );
        }
        return <span key={idx}>{part}</span>;
      })}
    </p>
  );
}

export function WhatsAppPreviewModal({
  preview,
  onClose,
  onNotify,
}: WhatsAppPreviewModalProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setCopied(false);
    if (!preview) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [preview, onClose]);

  if (!preview) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(preview.message);
      setCopied(true);
      onNotify('Mensaje copiado al portapapeles');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      onNotify('No se pudo copiar automáticamente');
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px] animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={preview.title}
    >
      <div
        className="w-full max-w-sm bg-white text-[#111827] rounded-3xl border border-[#E5E7EB] shadow-2xl overflow-hidden flex flex-col max-h-[88vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 py-3.5 border-b border-[#E5E7EB] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#DCFCE7] text-[#16A34A] flex items-center justify-center shrink-0">
              <MessageCircle className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-[#111827] truncate">
                {preview.title}
              </h3>
              <p className="text-[11.5px] text-[#6B7280] truncate tabular-nums">
                {formatPhoneDisplay(preview.phone)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar vista previa"
            className="w-9 h-9 rounded-xl border border-[#E5E7EB] flex items-center justify-center text-[#4B5563] hover:text-[#111827] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* WhatsApp Message Bubble Preview */}
        <div className="flex-1 overflow-y-auto p-4 bg-[#EFEAE2]">
          <p className="text-[11px] font-medium text-[#6B7280] text-center mb-3">
            {preview.subtitle}
          </p>
          <div className="rounded-2xl rounded-tr-sm bg-[#DCF8C6] border border-[#C6E9AE] px-3.5 py-3 text-[13px] text-[#1F2937] shadow-xs space-y-0.5 break-words">
            {preview.message
              .split('\n')
              .map((line, idx) => renderFormattedLine(line, idx))}
            <div className="pt-1.5 text-right text-[10px] text-[#4B5563]/80 tabular-nums">
              Listo para enviar ✓✓
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="p-4 bg-white border-t border-[#E5E7EB] space-y-2">
          <a
            href={preview.url}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full h-11 px-4 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Abrir en WhatsApp</span>
            <ExternalLink className="w-3.5 h-3.5 opacity-85" />
          </a>

          <button
            type="button"
            onClick={handleCopy}
            className="w-full h-11 px-4 rounded-xl bg-white hover:bg-[#F8F9FA] border border-[#D1D5DB] text-[#111827] text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-[#16A34A]" />
                <span>Texto copiado</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 text-[#4B5563]" />
                <span>Copiar mensaje</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
