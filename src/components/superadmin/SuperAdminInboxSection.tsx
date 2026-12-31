import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Crown,
  Inbox,
  LogIn,
  Send,
  Sparkles,
} from 'lucide-react';
import { getStoreSaas } from '../../data/superadmin';
import { InboxTag, InboxThread, StoreConfig } from '../../types';
import { StoreLogoMark } from '../StoreLogoMark';

interface SuperAdminInboxSectionProps {
  threads: InboxThread[];
  stores: StoreConfig[];
  onMarkThreadRead: (threadId: string) => void;
  onReplyThread: (threadId: string, text: string) => void;
  onToggleResolved: (threadId: string) => void;
  onApproveUpgrade: (storeId: string, threadId: string) => void;
  onImpersonateStore: (storeId: string) => void;
}

type InboxFilter = 'all' | 'unread' | InboxTag;

function formatTimeLabel(iso: string): string {
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return '';
  const diffMins = Math.max(0, Math.round((Date.now() - ts) / 60000));
  if (diffMins < 2) return 'Ahora';
  if (diffMins < 60) return `${diffMins}m`;
  const diffHours = Math.round(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h`;
  const d = new Date(ts);
  return `${String(d.getDate()).padStart(2, '0')}/${String(
    d.getMonth() + 1
  ).padStart(2, '0')}`;
}

function getTagAccent(tag: InboxTag): string {
  if (tag === 'Pedido de Upgrade a Premium') {
    return 'text-[#B45309] bg-[#FFFBEB] border-[#FDE68A]';
  }
  if (tag === 'Soporte') {
    return 'text-[#1D4ED8] bg-[#EFF6FF] border-[#BFDBFE]';
  }
  return 'text-[#374151] bg-[#F3F4F6] border-[#E5E7EB]';
}

export function SuperAdminInboxSection({
  threads,
  stores,
  onMarkThreadRead,
  onReplyThread,
  onToggleResolved,
  onApproveUpgrade,
  onImpersonateStore,
}: SuperAdminInboxSectionProps) {
  const [filter, setFilter] = useState<InboxFilter>('all');
  const [selectedId, setSelectedId] = useState<string>(threads[0]?.id ?? '');
  const [replyDraft, setReplyDraft] = useState('');

  const filteredThreads = useMemo(() => {
    return [...threads]
      .filter((t) => {
        if (filter === 'unread') return t.unread;
        if (filter !== 'all') return t.tag === filter;
        return true;
      })
      .sort(
        (a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt)
      );
  }, [threads, filter]);

  const activeThread = useMemo(
    () =>
      filteredThreads.find((t) => t.id === selectedId) ??
      filteredThreads[0] ??
      null,
    [filteredThreads, selectedId]
  );

  useEffect(() => {
    if (activeThread && activeThread.unread) {
      onMarkThreadRead(activeThread.id);
    }
  }, [activeThread, onMarkThreadRead]);

  const activeStore = useMemo(
    () =>
      activeThread
        ? stores.find((s) => s.id === activeThread.storeId) ?? null
        : null,
    [activeThread, stores]
  );

  const activeSaas = activeStore ? getStoreSaas(activeStore) : null;
  const canApproveUpgrade =
    activeThread &&
    activeStore &&
    activeSaas &&
    activeSaas.plan === 'base' &&
    activeThread.tag === 'Pedido de Upgrade a Premium';

  const handleSendReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThread || !replyDraft.trim()) return;
    onReplyThread(activeThread.id, replyDraft.trim());
    setReplyDraft('');
  };

  return (
    <div className="space-y-4">
      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center rounded-lg border border-[#E5E7EB] bg-white p-0.5">
          {(
            [
              { key: 'all', label: `Todos (${threads.length})` },
              {
                key: 'unread',
                label: `Sin leer (${threads.filter((t) => t.unread).length})`,
              },
              {
                key: 'Pedido de Upgrade a Premium',
                label: 'Upgrades a Premium',
              },
              { key: 'Soporte', label: 'Soporte' },
              { key: 'Sugerencia', label: 'Sugerencias' },
            ] as { key: InboxFilter; label: string }[]
          ).map((item) => {
            const active = filter === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setFilter(item.key)}
                className={`h-8 px-3 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                  active
                    ? 'bg-[#111827] text-white'
                    : 'text-[#6B7280] hover:text-[#111827]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <p className="text-xs text-[#6B7280]">
          Conectado en vivo con "Activar Plan Premium" y "Asistencia"
        </p>
      </div>

      {/* Split Inbox Container */}
      <div className="bg-white border border-[#E5E7EB] rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[540px]">
        {/* Left List */}
        <div className="lg:col-span-5 xl:col-span-4 border-b lg:border-b-0 lg:border-r border-[#E5E7EB] divide-y divide-[#E5E7EB] overflow-y-auto max-h-[540px]">
          {filteredThreads.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <Inbox className="w-6 h-6 text-[#9CA3AF] mx-auto" />
              <p className="text-xs font-semibold text-[#111827]">
                Sin mensajes en esta vista
              </p>
              <p className="text-[11px] text-[#6B7280]">
                Cuando un comercio pida soporte o solicite Plan Premium aparecerá
                aquí al instante.
              </p>
            </div>
          ) : (
            filteredThreads.map((thread) => {
              const isSelected = activeThread?.id === thread.id;
              const lastMsg = thread.messages[thread.messages.length - 1];
              return (
                <button
                  key={thread.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(thread.id);
                    if (thread.unread) onMarkThreadRead(thread.id);
                  }}
                  className={`w-full text-left p-4 transition-colors cursor-pointer block ${
                    isSelected ? 'bg-[#F3F4F6]' : 'hover:bg-[#F9FAFB]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      {thread.unread && (
                        <span
                          className="w-2 h-2 rounded-full bg-[#DC2626] shrink-0"
                          aria-label="Sin leer"
                        />
                      )}
                      <span className="text-xs font-bold text-[#111827] truncate">
                        {thread.storeName}
                      </span>
                    </div>
                    <span className="text-[11px] text-[#6B7280] tabular-nums shrink-0">
                      {formatTimeLabel(thread.updatedAt)}
                    </span>
                  </div>

                  <p className="mt-1 text-xs font-semibold text-[#374151] truncate">
                    {thread.subject}
                  </p>

                  {lastMsg && (
                    <p className="mt-1 text-[11.5px] text-[#6B7280] line-clamp-2 leading-relaxed">
                      {lastMsg.text}
                    </p>
                  )}

                  <div className="mt-2.5 flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[10px] font-semibold ${getTagAccent(
                        thread.tag
                      )}`}
                    >
                      {thread.tag}
                    </span>
                    {thread.resolved && (
                      <span className="text-[10.5px] font-semibold text-[#16A34A] inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" />
                        Resuelto
                      </span>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Right Thread Panel */}
        <div className="lg:col-span-7 xl:col-span-8 flex flex-col justify-between bg-[#F9FAFB]">
          {!activeThread ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-xs text-[#6B7280]">
              Seleccioná una conversación de la izquierda para ver el detalle.
            </div>
          ) : (
            <>
              {/* Thread Header */}
              <div className="px-5 py-4 bg-white border-b border-[#E5E7EB] flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {activeStore && (
                    <StoreLogoMark
                      name={activeStore.name}
                      monogram={activeStore.monogram}
                      logoUrl={activeStore.logoUrl}
                      primaryColor={activeStore.primaryColor}
                      useBrandVars={false}
                      size="sm"
                    />
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-sm font-bold text-[#111827] truncate">
                        {activeThread.storeName}
                      </h3>
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[10px] font-semibold ${getTagAccent(
                          activeThread.tag
                        )}`}
                      >
                        {activeThread.tag}
                      </span>
                    </div>
                    <p className="text-xs text-[#6B7280] truncate mt-0.5">
                      {activeThread.subject}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleResolved(activeThread.id)}
                    className={`h-8 px-2.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                      activeThread.resolved
                        ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]'
                        : 'border-[#E5E7EB] bg-white hover:bg-[#F9FAFB] text-[#374151]'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>
                      {activeThread.resolved ? 'Resuelto' : 'Marcar resuelto'}
                    </span>
                  </button>

                  {activeStore && (
                    <button
                      type="button"
                      onClick={() => onImpersonateStore(activeStore.id)}
                      className="h-8 px-2.5 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#111827] hover:text-white hover:border-[#111827] text-xs font-semibold text-[#111827] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <LogIn className="w-3.5 h-3.5" />
                      <span>Entrar al /admin</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Contextual 1-Click Upgrade Banner */}
              {canApproveUpgrade && activeStore && (
                <div className="px-5 py-3 bg-[#FFFBEB] border-b border-[#FDE68A] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 text-xs text-[#92400E]">
                    <Crown className="w-4 h-4 shrink-0 text-[#D97706]" />
                    <span>
                      <strong>{activeStore.name}</strong> está en Plan Base y
                      solicitó pasar a <strong>Plan Premium ($ 30.000/mes)</strong>.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onApproveUpgrade(activeStore.id, activeThread.id)
                    }
                    className="h-8 px-3.5 rounded-lg bg-[#111827] hover:bg-[#1F2937] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#FBBF24]" />
                    <span>Aprobar upgrade a Premium</span>
                  </button>
                </div>
              )}

              {/* Already Premium Confirmation Banner if Upgrade Thread was approved */}
              {activeThread.tag === 'Pedido de Upgrade a Premium' &&
                activeSaas?.plan === 'premium' && (
                  <div className="px-5 py-2.5 bg-[#F0FDF4] border-b border-[#BBF7D0] flex items-center gap-2 text-xs font-semibold text-[#15803D]">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>
                      Upgrade aprobado: {activeThread.storeName} ya tiene Plan
                      Premium activo en /admin.
                    </span>
                  </div>
                )}

              {/* Message Feed */}
              <div className="flex-1 p-5 space-y-3 overflow-y-auto max-h-[340px]">
                {activeThread.messages.map((msg) => {
                  const isSuperAdmin = msg.sender === 'superadmin';
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${
                        isSuperAdmin ? 'items-end' : 'items-start'
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-1 px-1 text-[11px] text-[#6B7280]">
                        <span className="font-semibold text-[#374151]">
                          {msg.senderName}
                        </span>
                        <span className="tabular-nums">
                          {formatTimeLabel(msg.timestamp)}
                        </span>
                      </div>
                      <div
                        className={`max-w-[85%] rounded-2xl px-4 py-3 text-xs leading-relaxed whitespace-pre-wrap ${
                          isSuperAdmin
                            ? 'bg-[#111827] text-white rounded-tr-sm'
                            : 'bg-white border border-[#E5E7EB] text-[#111827] rounded-tl-sm'
                        }`}
                      >
                        {msg.text}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Reply Input */}
              <form
                onSubmit={handleSendReply}
                className="p-4 bg-white border-t border-[#E5E7EB] flex items-center gap-2"
              >
                <input
                  type="text"
                  value={replyDraft}
                  onChange={(e) => setReplyDraft(e.target.value)}
                  placeholder={`Responder a ${activeThread.storeName}...`}
                  className="flex-1 h-10 px-3.5 rounded-xl border border-[#D1D5DB] focus:border-[#111827] focus:outline-none text-xs text-[#111827] placeholder:text-[#9CA3AF]"
                />
                <button
                  type="submit"
                  disabled={!replyDraft.trim()}
                  className="h-10 px-4 rounded-xl bg-[#111827] hover:bg-[#1F2937] disabled:opacity-40 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Responder</span>
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
