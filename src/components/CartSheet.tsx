import { useEffect, useMemo, useState } from 'react';
import {
  CreditCard,
  Landmark,
  MapPin,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Store,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { CartItem, CheckoutForm, StoreConfig } from '../types';
import { formatARS, getDiscountedPrice } from '../utils/format';
import { ProductVisual } from './ProductVisual';

interface CartSheetProps {
  isOpen: boolean;
  store: StoreConfig;
  items: CartItem[];
  checkoutForm: CheckoutForm;
  onChangeForm: (patch: Partial<CheckoutForm>) => void;
  onUpdateQty: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onClearCart: () => void;
  onClose: () => void;
  onSubmitOrder: () => void;
}

export function CartSheet({
  isOpen,
  store,
  items,
  checkoutForm,
  onChangeForm,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onClose,
  onSubmitOrder,
}: CartSheetProps) {
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setValidationError(null);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const isCash = checkoutForm.paymentMethod === 'cash_transfer';
  const discountPct = store.transferDiscountPercent;

  const { listSubtotal, finalTotal, savings, totalCount } = useMemo(() => {
    const count = items.reduce((acc, item) => acc + item.quantity, 0);
    const listSub = items.reduce(
      (acc, item) => acc + item.unitListPrice * item.quantity,
      0
    );
    const cashTotal = items.reduce(
      (acc, item) =>
        acc +
        getDiscountedPrice(item.unitListPrice, discountPct) * item.quantity,
      0
    );
    const total = isCash && discountPct > 0 ? cashTotal : listSub;
    return {
      listSubtotal: listSub,
      finalTotal: total,
      savings: Math.max(0, listSub - total),
      totalCount: count,
    };
  }, [items, isCash, discountPct]);

  if (!isOpen) return null;

  const handleConfirm = () => {
    if (!checkoutForm.customerName.trim()) {
      setValidationError('Ingresá tu nombre para armar el pedido.');
      return;
    }
    if (
      checkoutForm.deliveryMethod === 'delivery' &&
      !checkoutForm.address.trim()
    ) {
      setValidationError('Ingresá la dirección de envío para coordinar la entrega.');
      return;
    }
    setValidationError(null);
    onSubmitOrder();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 backdrop-blur-[2px] animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Tu pedido"
    >
      <div
        className="w-full max-w-md bg-white rounded-t-3xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag Handle */}
        <div className="pt-2.5 pb-1 flex justify-center shrink-0">
          <div className="w-10 h-1 rounded-full bg-[#D1D5DB]" />
        </div>

        {/* Sheet Header */}
        <div className="px-4 py-3 border-b border-[#E5E7EB] flex items-center justify-between gap-2 shrink-0">
          <div>
            <h2 className="text-base font-bold text-[#111827] leading-tight">
              Tu pedido
            </h2>
            <p className="text-xs text-[#6B7280] mt-0.5 tabular-nums">
              {totalCount} {totalCount === 1 ? 'ítem' : 'ítems'} · {store.name}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            {items.length > 0 && (
              <button
                type="button"
                onClick={onClearCart}
                className="h-9 px-2.5 rounded-xl text-xs font-medium text-[#6B7280] hover:text-[#DC2626] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
              >
                Vaciar
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar carrito"
              className="w-10 h-10 rounded-xl border border-[#E5E7EB] bg-white hover:bg-[#F8F9FA] flex items-center justify-center text-[#111827] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {items.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <div className="w-12 h-12 rounded-2xl bg-[#F3F4F6] text-[#6B7280] flex items-center justify-center mx-auto mb-3">
              <ShoppingBag className="w-6 h-6" />
            </div>
            <p className="text-sm font-semibold text-[#111827]">
              Tu pedido está vacío
            </p>
            <p className="text-xs text-[#6B7280] mt-1">
              Sumá productos desde la vidriera y envialo por WhatsApp en segundos.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-5 h-11 px-5 rounded-xl text-sm font-semibold cursor-pointer"
              style={{
                backgroundColor: 'var(--brand-primary)',
                color: 'var(--brand-primary-fg)',
              }}
            >
              Seguir viendo productos
            </button>
          </div>
        ) : (
          <>
            {/* Scrollable Cart Body */}
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
              {/* Items List */}
              <div className="space-y-2.5">
                {items.map((item) => {
                  const unitPrice =
                    isCash && discountPct > 0
                      ? getDiscountedPrice(item.unitListPrice, discountPct)
                      : item.unitListPrice;
                  return (
                    <div
                      key={item.key}
                      className="flex items-start gap-3 p-2.5 rounded-2xl bg-[#F8F9FA] border border-[#E5E7EB]"
                    >
                      <ProductVisual
                        imageUrl={item.imageUrl}
                        visualPreset={item.visualPreset}
                        alt={item.title}
                        brandColor={store.primaryColor}
                        className="w-16 h-16 rounded-xl shrink-0"
                      />

                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h3 className="text-[13px] font-semibold text-[#111827] leading-snug line-clamp-2">
                              {item.title}
                            </h3>
                            {item.variantLabel && (
                              <p className="text-[11.5px] text-[#6B7280] mt-0.5">
                                {item.variantLabel}
                              </p>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(item.key)}
                            aria-label={`Eliminar ${item.title}`}
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#9CA3AF] hover:text-[#DC2626] hover:bg-white shrink-0 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="mt-2 flex items-center justify-between gap-2">
                          <div className="text-[13.5px] font-bold text-[#111827] tabular-nums">
                            {item.priceMode === 'from' ? 'Desde ' : ''}
                            {formatARS(unitPrice * item.quantity)}
                          </div>

                          <div className="flex items-center rounded-lg border border-[#E5E7EB] bg-white">
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item.key, -1)}
                              aria-label="Disminuir cantidad"
                              className="w-8 h-8 flex items-center justify-center text-[#4B5563] hover:text-[#111827] cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-7 text-center text-xs font-bold text-[#111827] tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item.key, 1)}
                              aria-label="Aumentar cantidad"
                              className="w-8 h-8 flex items-center justify-center text-[#4B5563] hover:text-[#111827] cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Payment Method Selector */}
              <section className="space-y-2">
                <h3 className="text-xs font-semibold text-[#111827]">
                  Forma de pago
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onChangeForm({ paymentMethod: 'cash_transfer' })
                    }
                    className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                      isCash
                        ? 'border-transparent'
                        : 'bg-white border-[#E5E7EB] text-[#374151] hover:border-[#D1D5DB]'
                    }`}
                    style={
                      isCash
                        ? {
                            backgroundColor: 'var(--brand-primary)',
                            color: 'var(--brand-primary-fg)',
                          }
                        : undefined
                    }
                  >
                    <div className="flex items-center justify-between gap-1">
                      <Landmark className="w-4 h-4 shrink-0" />
                      {discountPct > 0 && (
                        <span
                          className={`text-[10.5px] font-bold px-1.5 py-0.5 rounded-md tabular-nums ${
                            isCash
                              ? 'bg-white/20'
                              : 'bg-[#DCFCE7] text-[#15803D]'
                          }`}
                        >
                          -{discountPct}%
                        </span>
                      )}
                    </div>
                    <div className="mt-1.5 text-xs font-semibold leading-tight">
                      Efectivo / Transf.
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onChangeForm({ paymentMethod: 'list_card' })}
                    className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                      !isCash
                        ? 'border-transparent'
                        : 'bg-white border-[#E5E7EB] text-[#374151] hover:border-[#D1D5DB]'
                    }`}
                    style={
                      !isCash
                        ? {
                            backgroundColor: 'var(--brand-primary)',
                            color: 'var(--brand-primary-fg)',
                          }
                        : undefined
                    }
                  >
                    <CreditCard className="w-4 h-4" />
                    <div className="mt-1.5 text-xs font-semibold leading-tight">
                      Tarjeta / Lista
                    </div>
                  </button>
                </div>
              </section>

              {/* Delivery Mode Selector */}
              <section className="space-y-2.5">
                <h3 className="text-xs font-semibold text-[#111827]">
                  Modalidad de entrega
                </h3>
                <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#F3F4F6]">
                  <button
                    type="button"
                    onClick={() => onChangeForm({ deliveryMethod: 'pickup' })}
                    className={`h-10 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      checkoutForm.deliveryMethod === 'pickup'
                        ? 'bg-white text-[#111827] shadow-xs'
                        : 'text-[#6B7280] hover:text-[#111827]'
                    }`}
                  >
                    <Store className="w-3.5 h-3.5" />
                    Retiro en local
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeForm({ deliveryMethod: 'delivery' })}
                    className={`h-10 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      checkoutForm.deliveryMethod === 'delivery'
                        ? 'bg-white text-[#111827] shadow-xs'
                        : 'text-[#6B7280] hover:text-[#111827]'
                    }`}
                  >
                    <Truck className="w-3.5 h-3.5" />
                    Envío a domicilio
                  </button>
                </div>

                {checkoutForm.deliveryMethod === 'pickup' ? (
                  <div className="flex items-start gap-2 rounded-xl bg-[#F8F9FA] border border-[#E5E7EB] px-3 py-2.5 text-xs text-[#4B5563]">
                    <MapPin className="w-4 h-4 text-[#6B7280] shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold text-[#111827]">
                        Retirás por:
                      </span>{' '}
                      {store.address}
                    </div>
                  </div>
                ) : (
                  <div>
                    <label
                      htmlFor="checkout-address"
                      className="block text-xs font-medium text-[#374151] mb-1"
                    >
                      Dirección de entrega *
                    </label>
                    <input
                      id="checkout-address"
                      type="text"
                      value={checkoutForm.address}
                      onChange={(e) => {
                        onChangeForm({ address: e.target.value });
                        if (validationError) setValidationError(null);
                      }}
                      placeholder="Ej. Av. Cabildo 2450, Piso 4B, Belgrano"
                      className="w-full h-11 px-3.5 rounded-xl bg-white border border-[#D1D5DB] text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#111827]"
                    />
                  </div>
                )}
              </section>

              {/* Customer Info */}
              <section className="space-y-3">
                <div>
                  <label
                    htmlFor="checkout-name"
                    className="block text-xs font-medium text-[#374151] mb-1"
                  >
                    Tu nombre *
                  </label>
                  <input
                    id="checkout-name"
                    type="text"
                    value={checkoutForm.customerName}
                    onChange={(e) => {
                      onChangeForm({ customerName: e.target.value });
                      if (validationError) setValidationError(null);
                    }}
                    placeholder="Ej. Martín Gómez"
                    className="w-full h-11 px-3.5 rounded-xl bg-white border border-[#D1D5DB] text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#111827]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="checkout-notes"
                    className="block text-xs font-medium text-[#374151] mb-1"
                  >
                    Observaciones (opcional)
                  </label>
                  <textarea
                    id="checkout-notes"
                    rows={2}
                    value={checkoutForm.notes}
                    onChange={(e) => onChangeForm({ notes: e.target.value })}
                    placeholder="Ej. Paso después de las 17 hs, necesito factura A..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#D1D5DB] text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#111827] resize-none"
                  />
                </div>
              </section>

              {/* Live Summary */}
              <section className="rounded-2xl bg-[#F8F9FA] border border-[#E5E7EB] p-3.5 space-y-2">
                <div className="flex items-center justify-between text-xs text-[#6B7280]">
                  <span>Subtotal lista</span>
                  <span className="tabular-nums font-medium text-[#374151]">
                    {formatARS(listSubtotal)}
                  </span>
                </div>

                {savings > 0 && (
                  <div className="flex items-center justify-between text-xs text-[#15803D] font-medium">
                    <span>Ahorro Efectivo / Transf. ({discountPct}%)</span>
                    <span className="tabular-nums font-semibold">
                      -{formatARS(savings)}
                    </span>
                  </div>
                )}

                <div className="pt-2 border-t border-[#E5E7EB] flex items-baseline justify-between">
                  <span className="text-sm font-semibold text-[#111827]">
                    Total estimado
                  </span>
                  <span className="text-xl font-extrabold text-[#111827] tabular-nums">
                    {formatARS(finalTotal)}
                  </span>
                </div>
              </section>

              {validationError && (
                <div
                  role="alert"
                  className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] px-3.5 py-2.5 text-xs font-medium text-[#B91C1C]"
                >
                  {validationError}
                </div>
              )}
            </div>

            {/* Sticky WhatsApp CTA */}
            <div className="shrink-0 border-t border-[#E5E7EB] bg-white px-4 py-3.5">
              <button
                type="button"
                onClick={handleConfirm}
                className="w-full h-12 px-4 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors active:scale-[0.985]"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Enviar pedido por WhatsApp</span>
                <span className="opacity-75">·</span>
                <span className="tabular-nums font-bold">
                  {formatARS(finalTotal)}
                </span>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
