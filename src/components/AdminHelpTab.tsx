import { useMemo, useState } from 'react';
import {
  Camera,
  ChevronDown,
  Clock,
  Crown,
  Layers,
  LifeBuoy,
  MessageCircle,
  PackagePlus,
  Palette,
  Search,
  ToggleRight,
  X,
} from 'lucide-react';

interface AdminHelpTabProps {
  onGoToProducts: () => void;
  onOpenNewProduct: () => void;
  onGoToBusiness: () => void;
  onGoToPro: () => void;
  onOpenSupport: () => void;
}

interface HelpTopic {
  id: string;
  title: string;
  subtitle: string;
  icon: typeof PackagePlus;
  keywords: string[];
  steps: string[];
  tip?: string;
  actionLabel?: string;
  actionType?: 'products' | 'new-product' | 'business' | 'pro';
}

const HELP_TOPICS: HelpTopic[] = [
  {
    id: 'publish-product',
    title: 'Cómo publicar un producto nuevo',
    subtitle: 'Cargá artículos con foto, precio y categoría en menos de un minuto.',
    icon: PackagePlus,
    keywords: ['publicar', 'crear', 'agregar', 'nuevo', 'producto', 'categoria'],
    steps: [
      'Entrá a la pestaña Productos y tocá el botón "+ Nuevo Producto".',
      'Subí una foto con la cámara o desde tu galería, escribí el nombre y elegí o creá una categoría.',
      'Indicá el precio de lista (la web calcula sola el descuento por transferencia) y tocá "Crear producto".',
    ],
    tip: 'Si escribís una categoría que no existía, se crea automáticamente en la barra superior de la vidriera.',
    actionLabel: 'Crear producto ahora',
    actionType: 'new-product',
  },
  {
    id: 'product-photo',
    title: 'Cómo sacar o subir la foto de un producto',
    subtitle: 'Usá la cámara del celular, la galería y habilitá permisos fácilmente.',
    icon: Camera,
    keywords: ['foto', 'imagen', 'camara', 'galeria', 'permiso', 'subir'],
    steps: [
      'Dentro del formulario de un producto, tocá "Cámara" para sacar una foto en el momento o "Galería" para elegir una que ya tenés guardada.',
      'La primera vez que uses la cámara, el navegador te va a pedir permiso: tocá "Permitir".',
      'Si denegaste el permiso por error, tocá el ícono del candado en la barra del navegador para activarlo o usá el botón alternativo de galería.',
    ],
    tip: 'Sacá la foto con buena luz natural y sobre un fondo claro o neutro; la app la recorta y optimiza sola para que cargue súper rápido.',
    actionLabel: 'Probar con un producto',
    actionType: 'new-product',
  },
  {
    id: 'stock-price-delete',
    title: 'Cómo pausar stock, cambiar precios o eliminar',
    subtitle: 'Actualizaciones diarias sin entrar a formularios largos.',
    icon: ToggleRight,
    keywords: ['stock', 'pausar', 'agotado', 'precio', 'editar', 'eliminar', 'borrar'],
    steps: [
      'Pausar stock: en la lista de Productos, tocá el switch verde de la derecha. En lugar de "Sin stock", el cliente verá "Avisame por WhatsApp cuando ingrese" para capturar la demanda.',
      'Cambiar precio rápido: tocá directamente sobre el importe en la lista, escribí el nuevo precio de lista y confirmá con Enter o el tilde.',
      'Eliminar un producto: tocá "Editar" en el producto que querés quitar y presioná el botón rojo del tacho abajo a la izquierda.',
    ],
    tip: 'Si un producto se quedó sin stock temporalmente, conviene pausarlo con el switch en lugar de eliminarlo para no volver a cargar sus fotos después.',
    actionLabel: 'Ir a Productos',
    actionType: 'products',
  },
  {
    id: 'variants-price-modes',
    title: 'Variantes y modos de precio (Fijo, Desde, A consultar)',
    subtitle: 'Adaptá el catálogo a talles, envases por litro o presupuestos.',
    icon: Layers,
    keywords: ['variantes', 'talles', 'litros', 'desde', 'consultar', 'presupuesto', 'precio'],
    steps: [
      'Modo Fijo: ideal cuando el precio es exacto (ej. indumentaria o repuestos estándar).',
      'Modo Desde $...: muestra "Desde" antes del importe cuando el valor final depende del modelo o medida.',
      'Modo A consultar: oculta el precio y reemplaza el botón de compra por "Consultar por WhatsApp" directo.',
      'En "Variantes libres", agregá opciones como S, M, L o 1L, 4L, 20L. Si dejás "$ propio" vacío usa el precio base; si ponés un monto, el precio cambia en vivo al tocar la opción.',
    ],
    actionLabel: 'Ver mis productos',
    actionType: 'products',
  },
  {
    id: 'opening-hours',
    title: 'Cómo configurar horarios de atención automáticos',
    subtitle: 'La vidriera muestra Abierto o Cerrado sola según el día y la hora.',
    icon: Clock,
    keywords: ['horarios', 'abierto', 'cerrado', 'dias', 'cortado', 'turno', 'atencion'],
    steps: [
      'Ingresá a la pestaña Mi Negocio y bajá hasta "Horarios de atención (automático)".',
      'Activá o desactivá cada día de la semana con su switch y elegí hora de apertura y cierre.',
      'Si trabajás horario cortado (mañana y tarde), tocá "+ Cortado" en ese día para cargar el segundo turno.',
      'Usá el botón "Lun a Vie" para copiar el horario del lunes al resto de los días hábiles en un solo toque.',
    ],
    tip: 'En el recuadro superior de horarios podés verificar en vivo cómo ven el estado tus clientes en este preciso momento.',
    actionLabel: 'Configurar horarios',
    actionType: 'business',
  },
  {
    id: 'brand-logo-whatsapp',
    title: 'Cómo cargar tu logo, color de marca y WhatsApp',
    subtitle: 'Personalizá la identidad marca blanca y el número que recibe pedidos.',
    icon: Palette,
    keywords: ['logo', 'marca', 'color', 'whatsapp', 'telefono', 'descuento', 'transferencia'],
    steps: [
      'En Mi Negocio, tocá "Subir logo" y elegí una imagen cuadrada 1:1 (ideal 512×512 px en PNG con fondo transparente, hasta 2 MB).',
      'Elegí tu color primario desde el selector o las muestras: se aplica solo en botones y pestañas activas con contraste automático.',
      'Cargá tu WhatsApp en formato internacional argentino: 549 + código de área sin 0 + número sin 15 (ej. 5491155554444).',
      'Definí el % de descuento por transferencia o efectivo (o ponelo en 0% si no ofrecés descuento diferencial).',
    ],
    actionLabel: 'Ir a Mi Negocio',
    actionType: 'business',
  },
  {
    id: 'customer-orders',
    title: 'Cómo hacen pedidos tus clientes por WhatsApp',
    subtitle: 'Recibí mensajes ordenados y sin idas y vueltas innecesarias.',
    icon: MessageCircle,
    keywords: ['pedidos', 'carrito', 'cliente', 'whatsapp', 'envio', 'retiro'],
    steps: [
      'Tu cliente navega la vidriera desde el celular, filtra por categoría o busca un artículo y suma productos a su pedido.',
      'En el carrito elige si paga por Efectivo/Transferencia o Tarjeta/Lista, y si retira por el local o pide envío con dirección.',
      'Al tocar "Enviar pedido por WhatsApp", se arma un mensaje completo con emojis, variantes, cantidades, ahorro y total listo para mandarte.',
    ],
  },
  {
    id: 'pro-tools',
    title: 'Herramientas Plan Pro: Placas 9:16, Ajuste %, QR y PDF',
    subtitle: 'Creá placas para estados, actualizá precios en bloque, imprimí tu QR y bajá tu PDF.',
    icon: Crown,
    keywords: ['pro', 'premium', 'placa', 'historia', 'estado', 'qr', 'vidriera', 'pdf', 'masivo', 'porcentaje', 'redondeo', 'visitas'],
    steps: [
      'Placa 9:16: tocá "Placa" en cualquier producto o entrá en la pestaña Pro para generar al instante una imagen vertical lista para WhatsApp Status o Instagram Stories.',
      'Ajuste masivo: elegí una categoría (o todo el catálogo), aplicá un % y redondeá automáticamente a múltiplos de $ 100, $ 500 o $ 1.000.',
      'Kit Vidriera 24/7: generá e imprimí tu cartel con código QR para pegar en la vidriera del local.',
      'Lista PDF y métricas: descargá la lista de precios en PDF en 1 clic y revisá el contador mensual de visitas y pedidos.',
    ],
    actionLabel: 'Abrir herramientas Pro',
    actionType: 'pro',
  },
];

export function AdminHelpTab({
  onGoToProducts,
  onOpenNewProduct,
  onGoToBusiness,
  onGoToPro,
  onOpenSupport,
}: AdminHelpTabProps) {
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState<string | null>(HELP_TOPICS[0].id);

  const filteredTopics = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return HELP_TOPICS;
    return HELP_TOPICS.filter(
      (topic) =>
        topic.title.toLowerCase().includes(q) ||
        topic.subtitle.toLowerCase().includes(q) ||
        topic.keywords.some((k) => k.includes(q)) ||
        topic.steps.some((s) => s.toLowerCase().includes(q))
    );
  }, [query]);

  const triggerAction = (
    type?: 'products' | 'new-product' | 'business' | 'pro'
  ) => {
    if (type === 'products') onGoToProducts();
    else if (type === 'new-product') onOpenNewProduct();
    else if (type === 'business') onGoToBusiness();
    else if (type === 'pro') onGoToPro();
  };

  return (
    <div className="space-y-4">
      {/* Intro & Search */}
      <div className="bg-white border border-[#E5E7EB] rounded-2xl p-4 space-y-3">
        <div>
          <h2 className="text-sm font-bold text-[#111827]">
            Guía rápida del Panel Admin
          </h2>
          <p className="text-xs text-[#6B7280] mt-0.5 leading-relaxed">
            Tocá cualquier tema para ver el paso a paso. También tenés íconos{' '}
            <strong className="text-[#374151]">?</strong> junto a cada sección
            para consultar mientras editás.
          </p>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar ayuda (ej. foto, eliminar, horarios)..."
            className="w-full h-10 pl-9 pr-8 rounded-xl bg-[#F3F4F6] border border-transparent focus:bg-white focus:border-[#D1D5DB] text-xs text-[#111827] placeholder:text-[#6B7280] focus:outline-none transition-colors"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Limpiar búsqueda de ayuda"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center text-[#6B7280] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Accordion Guides */}
      <div className="space-y-2.5">
        {filteredTopics.map((topic) => {
          const Icon = topic.icon;
          const isOpen = openId === topic.id || query.trim().length > 0;

          return (
            <div
              key={topic.id}
              className="bg-white border border-[#E5E7EB] rounded-2xl overflow-hidden"
            >
              <button
                type="button"
                onClick={() =>
                  setOpenId((prev) => (prev === topic.id ? null : topic.id))
                }
                aria-expanded={isOpen}
                className="w-full px-3.5 py-3.5 flex items-start gap-3 text-left cursor-pointer hover:bg-[#F8F9FA] transition-colors"
              >
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5"
                  style={{
                    backgroundColor: 'var(--brand-primary-soft)',
                    color: 'var(--brand-primary)',
                  }}
                >
                  <Icon className="w-4 h-4" />
                </div>

                <div className="flex-1 min-w-0">
                  <h3 className="text-[13px] font-bold text-[#111827] leading-snug">
                    {topic.title}
                  </h3>
                  <p className="text-[11.5px] text-[#6B7280] mt-0.5 leading-snug">
                    {topic.subtitle}
                  </p>
                </div>

                <ChevronDown
                  className={`w-4 h-4 text-[#6B7280] shrink-0 mt-1 transition-transform duration-150 ${
                    isOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {isOpen && (
                <div className="px-4 pb-4 pt-1 border-t border-[#F3F4F6] space-y-3">
                  <ol className="space-y-2 pt-2">
                    {topic.steps.map((step, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2.5 text-xs text-[#374151] leading-relaxed"
                      >
                        <span
                          className="w-5 h-5 rounded-full text-[10.5px] font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums"
                          style={{
                            backgroundColor: 'var(--brand-primary-soft)',
                            color: 'var(--brand-primary)',
                          }}
                        >
                          {idx + 1}
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>

                  {topic.tip && (
                    <div className="rounded-xl bg-[#F8F9FA] border border-[#E5E7EB] px-3 py-2 text-[11.5px] text-[#4B5563] leading-relaxed">
                      <strong className="text-[#111827]">Tip:</strong> {topic.tip}
                    </div>
                  )}

                  {topic.actionLabel && topic.actionType && (
                    <button
                      type="button"
                      onClick={() => triggerAction(topic.actionType)}
                      className="h-9 px-3.5 rounded-xl text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
                      style={{
                        backgroundColor: 'var(--brand-primary)',
                        color: 'var(--brand-primary-fg)',
                      }}
                    >
                      {topic.actionLabel}
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {filteredTopics.length === 0 && (
          <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6 text-center space-y-2">
            <p className="text-xs font-semibold text-[#111827]">
              No encontramos una guía para "{query}"
            </p>
            <p className="text-[11.5px] text-[#6B7280]">
              Probá con otra palabra o escribinos directamente desde Asistencia.
            </p>
          </div>
        )}
      </div>

      {/* Direct Support Escalation to DM2 Labs */}
      <div className="bg-white border border-[#E5E7EB] rounded-2xl p-4 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-xs font-bold text-[#111827]">
            ¿Necesitás una mano con algo más?
          </h3>
          <p className="text-[11.5px] text-[#6B7280] mt-0.5">
            Informale cualquier problema o duda al equipo de DM2 Labs.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenSupport}
          className="h-10 px-3.5 rounded-xl bg-[#111827] hover:bg-[#1F2937] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
        >
          <LifeBuoy className="w-3.5 h-3.5" />
          Asistencia
        </button>
      </div>
    </div>
  );
}
