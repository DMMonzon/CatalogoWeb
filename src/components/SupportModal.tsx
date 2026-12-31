import { useEffect, useState } from 'react';
import { Check, Copy, LifeBuoy, Mail, Send, X } from 'lucide-react';
import { InboxTag, StoreConfig } from '../types';

interface SupportModalProps {
  isOpen: boolean;
  store: StoreConfig;
  currentView: 'storefront' | 'admin';
  onClose: () => void;
  onNotify: (message: string) => void;
  onSubmitToInbox?: (payload: {
    tag: InboxTag;
    subject: string;
    text: string;
    contact?: string;
  }) => void;
}

const ISSUE_TYPES = [
  'Problema técnico en la web',
  'Error con un producto o pedido',
  'Duda sobre el Panel Admin',
  'Sugerencia de mejora',
];

const SUPPORT_EMAIL = 'soporte@dm2labs.com';

export function SupportModal({
  isOpen,
  store,
  currentView,
  onClose,
  onNotify,
  onSubmitToInbox,
}: SupportModalProps) {
  const [issueType, setIssueType] = useState(ISSUE_TYPES[0]);
  const [description, setDescription] = useState('');
  const [contact, setContact] = useState('');
  const [copied, setCopied] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setError(null);
      setCopied(false);
      setSubmitted(false);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const buildReportText = () => {
    const lines = [
      `Reporte de asistencia · DM2 Labs`,
      `────────────────────────`,
      `Comercio: ${store.name}`,
      `Sección: ${currentView === 'admin' ? 'Panel Admin (/admin)' : 'Vidriera'}`,
      `Tipo: ${issueType}`,
      contact.trim() ? `Contacto: ${contact.trim()}` : null,
      ``,
      `Detalle:`,
      description.trim() || '(Sin descripción adicional)',
    ].filter((line): line is string => line !== null);
    return lines.join('\n');
  };

  const mailtoHref = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
    `[DM2 Labs Asistencia] ${issueType} — ${store.name}`
  )}&body=${encodeURIComponent(buildReportText())}`;

  const handleCopyReport = async () => {
    try {
      await navigator.clipboard.writeText(buildReportText());
      setCopied(true);
      onNotify('Reporte copiado para enviar a DM2 Labs');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      onNotify('No pudimos copiar automáticamente');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim()) {
      setError('Contanos brevemente qué pasó así podemos ayudarte más rápido.');
      return;
    }
    setError(null);
    setSubmitted(true);
    const tag: InboxTag =
      issueType === 'Sugerencia de mejora' ? 'Sugerencia' : 'Soporte';
    const messageBody = contact.trim()
      ? `${description.trim()}\n\nContacto: ${contact.trim()} (desde ${
          currentView === 'admin' ? '/admin' : 'Vidriera'
        })`
      : `${description.trim()} (enviado desde ${
          currentView === 'admin' ? '/admin' : 'Vidriera'
        })`;
    onSubmitToInbox?.({
      tag,
      subject: issueType,
      text: messageBody,
      contact: contact.trim() || undefined,
    });
    onNotify('Mensaje enviado al panel de soporte DM2 Labs');
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px] animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Asistencia técnica DM2 Labs"
    >
      <div
        className="w-full max-w-sm bg-white text-[#111827] rounded-3xl border border-[#E5E7EB] shadow-2xl overflow-hidden flex flex-col max-h-[88vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3.5 border-b border-[#E5E7EB] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#F3F4F6] text-[#111827] flex items-center justify-center shrink-0">
              <LifeBuoy className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-[#111827] truncate">
                Asistencia · DM2 Labs
              </h3>
              <p className="text-[11.5px] text-[#6B7280] truncate">
                Informanos cualquier problema con la web
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar asistencia"
            className="w-9 h-9 rounded-xl border border-[#E5E7EB] flex items-center justify-center text-[#4B5563] hover:text-[#111827] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {submitted ? (
          <div className="p-5 space-y-4">
            <div className="rounded-2xl bg-[#F0FDF4] border border-[#BBF7D0] p-4 text-center space-y-1.5">
              <div className="w-10 h-10 rounded-full bg-[#16A34A] text-white flex items-center justify-center mx-auto">
                <Check className="w-5 h-5" />
              </div>
              <p className="text-sm font-bold text-[#111827]">
                ¡Reporte listo para enviar!
              </p>
              <p className="text-xs text-[#4B5563] leading-relaxed">
                Elegí cómo querés enviárselo al equipo de DM2 Labs:
              </p>
            </div>

            <div className="rounded-xl bg-[#F8F9FA] border border-[#E5E7EB] p-3 text-[11.5px] text-[#374151] whitespace-pre-wrap leading-relaxed max-h-36 overflow-y-auto">
              {buildReportText()}
            </div>

            <div className="space-y-2">
              <a
                href={mailtoHref}
                className="w-full h-11 px-4 rounded-xl bg-[#111827] hover:bg-[#1F2937] text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <Mail className="w-4 h-4" />
                Enviar por correo a DM2 Labs
              </a>

              <button
                type="button"
                onClick={handleCopyReport}
                className="w-full h-11 px-4 rounded-xl bg-white hover:bg-[#F8F9FA] border border-[#D1D5DB] text-[#111827] text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 text-[#16A34A]" />
                    Reporte copiado
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 text-[#4B5563]" />
                    Copiar detalle del reporte
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setDescription('');
                  setSubmitted(false);
                  onClose();
                }}
                className="w-full h-9 text-xs font-medium text-[#6B7280] hover:text-[#111827] cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-4 space-y-3.5 overflow-y-auto">
            <div>
              <label className="block text-xs font-semibold text-[#374151] mb-1.5">
                ¿Qué tipo de inconveniente encontraste?
              </label>
              <div className="flex flex-wrap gap-1.5">
                {ISSUE_TYPES.map((type) => {
                  const active = issueType === type;
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setIssueType(type)}
                      className={`px-2.5 py-1.5 rounded-lg border text-[11.5px] font-medium transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#111827] text-white border-[#111827]'
                          : 'bg-white text-[#4B5563] border-[#E5E7EB] hover:border-[#D1D5DB]'
                      }`}
                    >
                      {type}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label
                htmlFor="support-description"
                className="block text-xs font-semibold text-[#374151] mb-1"
              >
                Contanos qué sucedió *
              </label>
              <textarea
                id="support-description"
                rows={3}
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Ej. Al agregar un producto desde el celular no se cargó el botón..."
                className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#D1D5DB] text-xs text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#111827] resize-none"
              />
            </div>

            <div>
              <label
                htmlFor="support-contact"
                className="block text-xs font-semibold text-[#374151] mb-1"
              >
                Tu WhatsApp o email (opcional)
              </label>
              <input
                id="support-contact"
                type="text"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder="Para responderte cuando lo resolvamos"
                className="w-full h-10 px-3 rounded-xl bg-white border border-[#D1D5DB] text-xs text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#111827]"
              />
            </div>

            {error && (
              <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] px-3 py-2 text-[11.5px] font-medium text-[#B91C1C]">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="w-full h-11 px-4 rounded-xl bg-[#111827] hover:bg-[#1F2937] text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
              Armar reporte para DM2 Labs
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
