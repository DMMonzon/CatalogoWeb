import { useEffect, useMemo, useState } from 'react';
import { Check, Pencil, Plus, Tag, Trash2, X } from 'lucide-react';
import { StoreConfig } from '../types';

interface CategoryManagerModalProps {
  isOpen: boolean;
  store: StoreConfig;
  onClose: () => void;
  onAddCategory: (name: string) => void;
  onRenameCategory: (oldName: string, newName: string) => void;
  onDeleteCategory: (name: string) => void;
}

export function CategoryManagerModal({
  isOpen,
  store,
  onClose,
  onAddCategory,
  onRenameCategory,
  onDeleteCategory,
}: CategoryManagerModalProps) {
  const [newCategoryName, setNewCategoryName] = useState('');
  const [editingCat, setEditingCat] = useState<string | null>(null);
  const [editingDraft, setEditingDraft] = useState('');
  const [confirmDeleteCat, setConfirmDeleteCat] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setNewCategoryName('');
      setEditingCat(null);
      setEditingDraft('');
      setConfirmDeleteCat(null);
      setError(null);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const categories = useMemo(() => {
    const productCats = store.products.map((p) => p.category);
    return Array.from(new Set([...store.categories, ...productCats])).filter(
      Boolean
    );
  }, [store.categories, store.products]);

  const countByCategory = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const p of store.products) {
      counts[p.category] = (counts[p.category] ?? 0) + 1;
    }
    return counts;
  }, [store.products]);

  if (!isOpen) return null;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newCategoryName.trim();
    if (!clean) {
      setError('Escribí un nombre para la nueva categoría.');
      return;
    }
    if (categories.some((c) => c.toLowerCase() === clean.toLowerCase())) {
      setError(`La categoría "${clean}" ya existe.`);
      return;
    }
    onAddCategory(clean);
    setNewCategoryName('');
    setError(null);
  };

  const handleCommitRename = (oldName: string) => {
    const clean = editingDraft.trim();
    if (!clean) {
      setError('El nombre de la categoría no puede quedar vacío.');
      return;
    }
    if (clean.toLowerCase() === oldName.toLowerCase()) {
      setEditingCat(null);
      setError(null);
      return;
    }
    if (
      categories.some(
        (c) =>
          c.toLowerCase() !== oldName.toLowerCase() &&
          c.toLowerCase() === clean.toLowerCase()
      )
    ) {
      setError(`Ya existe otra categoría llamada "${clean}".`);
      return;
    }
    onRenameCategory(oldName, clean);
    setEditingCat(null);
    setError(null);
  };

  const getFallbackCategory = (catToDelete: string) => {
    return (
      categories.find((c) => c !== catToDelete) ?? 'General'
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-[2px] animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Gestionar categorías"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white text-[#111827] rounded-t-3xl max-h-[86vh] flex flex-col overflow-hidden shadow-2xl animate-sheet-up"
      >
        <div className="pt-2.5 pb-1 flex justify-center shrink-0">
          <div className="w-10 h-1 rounded-full bg-[#D1D5DB]" />
        </div>

        {/* Header */}
        <div className="px-4 py-3 border-b border-[#E5E7EB] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div
              className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
              style={{
                backgroundColor: 'var(--brand-primary-soft)',
                color: 'var(--brand-primary)',
              }}
            >
              <Tag className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-[15px] font-bold text-[#111827] leading-tight">
                Categorías del catálogo
              </h3>
              <p className="text-[11px] text-[#6B7280] truncate">
                Se sincronizan al instante en tu vidriera
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar gestor de categorías"
            className="w-9 h-9 rounded-xl border border-[#E5E7EB] flex items-center justify-center text-[#4B5563] hover:text-[#111827] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Quick Add Form */}
        <form
          onSubmit={handleCreate}
          className="px-4 pt-3.5 pb-3 border-b border-[#F3F4F6] space-y-2 shrink-0 bg-[#F8F9FA]"
        >
          <label className="block text-[11.5px] font-semibold text-[#374151]">
            Crear nueva categoría
          </label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={newCategoryName}
              onChange={(e) => {
                setNewCategoryName(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Ej. Camperas, Combos, Ofertas..."
              className="flex-1 h-10 px-3 rounded-xl bg-white border border-[#D1D5DB] text-xs font-medium text-[#111827] focus:outline-none focus:border-[#111827]"
            />
            <button
              type="submit"
              className="h-10 px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0 whitespace-nowrap"
              style={{
                backgroundColor: 'var(--brand-primary)',
                color: 'var(--brand-primary-fg)',
              }}
            >
              <Plus className="w-3.5 h-3.5" />
              Agregar
            </button>
          </div>
          {error && (
            <p className="text-[11px] font-medium text-[#DC2626]">{error}</p>
          )}
        </form>

        {/* Categories List */}
        <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-2">
          {categories.map((cat) => {
            const count = countByCategory[cat] ?? 0;
            const isEditing = editingCat === cat;
            const isConfirmingDelete = confirmDeleteCat === cat;

            return (
              <div
                key={cat}
                className="rounded-xl border border-[#E5E7EB] bg-white p-2.5 space-y-2"
              >
                {isEditing ? (
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      autoFocus
                      value={editingDraft}
                      onChange={(e) => {
                        setEditingDraft(e.target.value);
                        if (error) setError(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleCommitRename(cat);
                        } else if (e.key === 'Escape') {
                          setEditingCat(null);
                        }
                      }}
                      className="flex-1 h-9 px-2.5 rounded-lg border border-[#111827] bg-white text-xs font-semibold text-[#111827] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => handleCommitRename(cat)}
                      aria-label="Guardar nombre"
                      className="w-9 h-9 rounded-lg bg-[#111827] text-white flex items-center justify-center cursor-pointer shrink-0"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCat(null);
                        setError(null);
                      }}
                      aria-label="Cancelar edición"
                      className="w-9 h-9 rounded-lg border border-[#E5E7EB] text-[#6B7280] flex items-center justify-center cursor-pointer shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#111827] truncate">
                        {cat}
                      </div>
                      <div className="text-[11px] text-[#6B7280] tabular-nums">
                        {count === 0
                          ? 'Sin productos todavía'
                          : count === 1
                            ? '1 producto'
                            : `${count} productos`}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCat(cat);
                          setEditingDraft(cat);
                          setConfirmDeleteCat(null);
                          setError(null);
                        }}
                        aria-label={`Renombrar ${cat}`}
                        className="w-8 h-8 rounded-lg border border-[#E5E7EB] bg-[#F8F9FA] hover:bg-white text-[#374151] flex items-center justify-center cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>

                      {categories.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            if (count === 0) {
                              onDeleteCategory(cat);
                              setConfirmDeleteCat(null);
                            } else {
                              setConfirmDeleteCat(
                                isConfirmingDelete ? null : cat
                              );
                            }
                          }}
                          aria-label={`Eliminar ${cat}`}
                          className="w-8 h-8 rounded-lg border border-[#E5E7EB] bg-[#F8F9FA] hover:bg-[#FEF2F2] hover:border-[#FECACA] hover:text-[#DC2626] text-[#6B7280] flex items-center justify-center cursor-pointer transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {isConfirmingDelete && !isEditing && (
                  <div className="rounded-lg bg-[#FEF2F2] border border-[#FECACA] p-2.5 flex items-center justify-between gap-2">
                    <p className="text-[11px] text-[#991B1B] leading-snug">
                      Los {count}{' '}
                      {count === 1 ? 'producto pasará' : 'productos pasarán'} a{' '}
                      <strong>"{getFallbackCategory(cat)}"</strong>.
                    </p>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteCat(null)}
                        className="h-7 px-2 rounded-md bg-white border border-[#E5E7EB] text-[10.5px] font-semibold text-[#4B5563] cursor-pointer"
                      >
                        No
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteCategory(cat);
                          setConfirmDeleteCat(null);
                        }}
                        className="h-7 px-2.5 rounded-md bg-[#DC2626] text-white text-[10.5px] font-semibold cursor-pointer"
                      >
                        Eliminar
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="px-4 py-3 border-t border-[#E5E7EB] bg-white shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-full h-11 rounded-xl border border-[#E5E7EB] bg-[#F8F9FA] hover:bg-white text-xs font-semibold text-[#111827] cursor-pointer"
          >
            Listo
          </button>
        </div>
      </div>
    </div>
  );
}
