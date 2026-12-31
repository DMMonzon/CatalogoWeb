import {
  DailyMetricPoint,
  InboxThread,
  SimulatedPlan,
  StoreConfig,
  StoreSaasMeta,
} from '../types';
import { DEFAULT_WEEKLY_SCHEDULE } from '../utils/schedule';
import { INITIAL_DEMO_STORES } from './demos';

export const DM2_WHATSAPP_PHONE = '5491158429103';

export const PLAN_PRICES: Record<SimulatedPlan, number> = {
  base: 18000,
  premium: 30000,
};

export const PLAN_PRODUCT_LIMITS: Record<SimulatedPlan, number> = {
  base: 80,
  premium: 500,
};

function isoDateDaysOffset(daysOffset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function isoHoursAgo(hoursAgo: number): string {
  return new Date(Date.now() - hoursAgo * 3600 * 1000).toISOString();
}

export function build14DaySeries(
  visitsPattern: number[],
  ordersPattern: number[]
): DailyMetricPoint[] {
  const today = new Date();
  return Array.from({ length: 14 }, (_, idx) => {
    const offset = idx - 13;
    const d = new Date(today);
    d.setDate(today.getDate() + offset);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return {
      dateKey: `${y}-${m}-${day}`,
      label: `${day}/${m}`,
      visits: visitsPattern[idx] ?? 0,
      whatsappOrders: ordersPattern[idx] ?? 0,
    };
  });
}

export const DEFAULT_SAAS_BY_STORE_ID: Record<string, StoreSaasMeta> = {
  'norte-indumentaria': {
    plan: 'premium',
    status: 'active',
    paymentStatus: 'up_to_date',
    monthlyPrice: PLAN_PRICES.premium,
    billingDay: 5,
    dueDate: isoDateDaysOffset(14),
    ownerName: 'Martín Salgado',
    ownerEmail: 'martin@norteindumentaria.com.ar',
    accessUsername: 'norte',
    subdomain: 'norte.dm2catalogo.com.ar',
    customDomain: 'catalogo.norteindumentaria.com.ar',
    productLimit: 500,
    internalNotes:
      'Cliente referente en Palermo. Usa mucho las placas 9:16 cada viernes para lanzamientos.',
    createdAt: isoDateDaysOffset(-140),
    lastAdminAccess: isoHoursAgo(2),
    monthlyVisitsBaseline: 1284,
    monthlyOrdersBaseline: 146,
    dailyStats: build14DaySeries(
      [74, 88, 92, 65, 118, 142, 106, 81, 95, 104, 89, 127, 151, 112],
      [8, 11, 10, 7, 15, 19, 13, 9, 11, 13, 10, 16, 21, 14]
    ),
    actionStats: {
      storyPostersCreated: 38,
      pdfDownloads: 6,
      bulkAdjustments: 4,
      qrPostersShared: 9,
    },
  },
  'pintureria-arco': {
    plan: 'base',
    status: 'active',
    paymentStatus: 'due_soon',
    monthlyPrice: PLAN_PRICES.base,
    billingDay: 10,
    dueDate: isoDateDaysOffset(3),
    ownerName: 'Laura Benítez',
    ownerEmail: 'ventas@pintureriaarco.com.ar',
    accessUsername: 'pintureriaarco',
    subdomain: 'arco.dm2catalogo.com.ar',
    customDomain: '',
    productLimit: 80,
    internalNotes:
      'Pidió demo del ajuste masivo por inflación. Muy probable upgrade a Premium esta semana.',
    createdAt: isoDateDaysOffset(-92),
    lastAdminAccess: isoHoursAgo(6),
    monthlyVisitsBaseline: 862,
    monthlyOrdersBaseline: 94,
    dailyStats: build14DaySeries(
      [58, 64, 71, 68, 79, 44, 21, 62, 70, 75, 66, 84, 52, 48],
      [6, 7, 9, 8, 10, 5, 2, 7, 8, 9, 7, 11, 6, 5]
    ),
    actionStats: {
      storyPostersCreated: 4,
      pdfDownloads: 2,
      bulkAdjustments: 0,
      qrPostersShared: 3,
    },
  },
  'taller-sur': {
    plan: 'premium',
    status: 'active',
    paymentStatus: 'up_to_date',
    monthlyPrice: PLAN_PRICES.premium,
    billingDay: 15,
    dueDate: isoDateDaysOffset(19),
    ownerName: 'Diego Ferreyra',
    ownerEmail: 'diego@tallersur.com.ar',
    accessUsername: 'tallersur',
    subdomain: 'tallersur.dm2catalogo.com.ar',
    customDomain: 'precios.tallersur.com.ar',
    productLimit: 500,
    internalNotes:
      'Tiene el QR pegado en recepción. Descarga el PDF todas las semanas para los mecánicos.',
    createdAt: isoDateDaysOffset(-115),
    lastAdminAccess: isoHoursAgo(18),
    monthlyVisitsBaseline: 690,
    monthlyOrdersBaseline: 88,
    dailyStats: build14DaySeries(
      [48, 52, 57, 49, 63, 38, 14, 51, 59, 61, 54, 68, 41, 35],
      [6, 7, 8, 6, 9, 5, 1, 7, 8, 9, 7, 10, 5, 4]
    ),
    actionStats: {
      storyPostersCreated: 12,
      pdfDownloads: 24,
      bulkAdjustments: 7,
      qrPostersShared: 15,
    },
  },
};

export const EXTRA_SUPERADMIN_STORES: StoreConfig[] = [
  {
    id: 'vivero-botanica',
    demoLabel: 'Vivero & Deco',
    industry: 'Vivero & decoración',
    name: 'Vivero & Deco Botánica',
    monogram: 'B',
    atmosphere: 'warm',
    defaultViewMode: 'editorial',
    tagline: 'Plantas de interior, macetas de cerámica y sustratos',
    primaryColor: '#059669',
    transferDiscountPercent: 10,
    whatsappPhone: '5491138449920',
    isOpen: true,
    weeklySchedule: DEFAULT_WEEKLY_SCHEDULE,
    address: 'Av. Maipú 1580, Vicente López, Buenos Aires',
    branches: [
      {
        id: 'botanica-b1',
        name: 'Vivero Vicente López',
        address: 'Av. Maipú 1580, Vicente López, Buenos Aires',
        scheduleNote: 'Lun a Sáb · 9 a 19 hs',
      },
    ],
    restockAlertEnabled: true,
    scheduleHint: 'Lun a Sáb · 9 a 19 hs',
    categories: ['Interior', 'Macetas', 'Sustratos'],
    products: [
      {
        id: 'bot-1',
        title: 'Monstera Deliciosa N° 18',
        description:
          'Planta de interior de hojas caladas lista para maceta decorativa. Luz indirecta brillante.',
        category: 'Interior',
        visualPreset: 'generic',
        priceMode: 'fixed',
        listPrice: 28500,
        unit: 'x unidad',
        inStock: true,
        badge: 'Nuevo',
        variantGroupName: 'Tamaño',
        variants: [
          { id: 'v-n15', label: 'Maceta N° 15', priceOverride: 21000 },
          { id: 'v-n18', label: 'Maceta N° 18', priceOverride: 28500 },
        ],
      },
      {
        id: 'bot-2',
        title: 'Maceta Cerámica Esmaltada Arena',
        description:
          'Terminación mate artesanal con plato de drenaje incorporado. Ideal para living o escritorio.',
        category: 'Macetas',
        visualPreset: 'bucket',
        priceMode: 'fixed',
        listPrice: 19400,
        unit: 'x unidad',
        inStock: true,
        variants: [],
      },
      {
        id: 'bot-3',
        title: 'Sustrato Premium Aireado 10L',
        description:
          'Mezcla profesional con perlita, turba y humus de lombriz para plantas tropicales.',
        category: 'Sustratos',
        visualPreset: 'putty',
        priceMode: 'fixed',
        listPrice: 11200,
        unit: 'x bolsa',
        inStock: false,
        variants: [],
      },
    ],
    saas: {
      plan: 'base',
      status: 'active',
      paymentStatus: 'overdue',
      monthlyPrice: PLAN_PRICES.base,
      billingDay: 2,
      dueDate: isoDateDaysOffset(-6),
      ownerName: 'Camila Roldán',
      ownerEmail: 'hola@viverobotanica.com.ar',
      accessUsername: 'botanica',
      subdomain: 'botanica.dm2catalogo.com.ar',
      customDomain: '',
      productLimit: 80,
      internalNotes:
        'Abono vencido hace 6 días. Quedó en transferir el lunes por la tarde, enviar recordatorio amable.',
      createdAt: isoDateDaysOffset(-64),
      lastAdminAccess: isoHoursAgo(52),
      monthlyVisitsBaseline: 412,
      monthlyOrdersBaseline: 39,
      dailyStats: build14DaySeries(
        [24, 29, 33, 27, 38, 46, 31, 22, 28, 34, 25, 36, 40, 29],
        [2, 3, 3, 2, 4, 5, 3, 2, 3, 3, 2, 4, 4, 2]
      ),
      actionStats: {
        storyPostersCreated: 2,
        pdfDownloads: 1,
        bulkAdjustments: 0,
        qrPostersShared: 2,
      },
    },
  },
  {
    id: 'bazar-litoral',
    demoLabel: 'Bazar (Suspendido)',
    industry: 'Bazar & hogar',
    name: 'Bazar & Hogar Litoral',
    monogram: 'L',
    atmosphere: 'minimal',
    defaultViewMode: 'list',
    tagline: 'Termos, mates de acero, vajilla y organización',
    primaryColor: '#0D9488',
    transferDiscountPercent: 15,
    whatsappPhone: '5493415227710',
    isOpen: false,
    weeklySchedule: DEFAULT_WEEKLY_SCHEDULE,
    address: 'Córdoba 1840, Rosario, Santa Fe',
    branches: [
      {
        id: 'litoral-b1',
        name: 'Local Centro Rosario',
        address: 'Córdoba 1840, Rosario, Santa Fe',
        scheduleNote: 'Lun a Sáb · 9:30 a 19:30 hs',
      },
    ],
    restockAlertEnabled: true,
    scheduleHint: 'Lun a Sáb · 9:30 a 19:30 hs',
    categories: ['Mates y Termos', 'Cocina', 'Organización'],
    products: [
      {
        id: 'lit-1',
        title: 'Termo Acero Inoxidable 1L Doble Pared',
        description:
          'Mantiene temperatura hasta 24 horas con tapón cebador de precisión.',
        category: 'Mates y Termos',
        visualPreset: 'generic',
        priceMode: 'fixed',
        listPrice: 44500,
        unit: 'x unidad',
        inStock: true,
        variants: [],
      },
      {
        id: 'lit-2',
        title: 'Set 6 Frascos Herméticos Vidrio Tapa Bambú',
        description:
          'Ideal para alacena y especias. Sello de silicona hermético.',
        category: 'Organización',
        visualPreset: 'generic',
        priceMode: 'fixed',
        listPrice: 32000,
        unit: 'x set',
        inStock: true,
        variants: [],
      },
    ],
    saas: {
      plan: 'base',
      status: 'suspended',
      paymentStatus: 'overdue',
      monthlyPrice: PLAN_PRICES.base,
      billingDay: 1,
      dueDate: isoDateDaysOffset(-21),
      ownerName: 'Federico Quiroga',
      ownerEmail: 'admin@bazarlitoral.com.ar',
      accessUsername: 'bazarlitoral',
      subdomain: 'bazarlitoral.dm2catalogo.com.ar',
      customDomain: 'bazarlitoral.com.ar',
      productLimit: 80,
      internalNotes:
        'Cuenta pausada automáticamente tras 20 días de mora. Mantener catálogo respaldado para reactivar apenas regularice.',
      createdAt: isoDateDaysOffset(-105),
      lastAdminAccess: isoHoursAgo(340),
      monthlyVisitsBaseline: 128,
      monthlyOrdersBaseline: 11,
      dailyStats: build14DaySeries(
        [18, 22, 19, 14, 16, 12, 9, 6, 4, 3, 2, 2, 1, 0],
        [2, 2, 2, 1, 2, 1, 1, 0, 0, 0, 0, 0, 0, 0]
      ),
      actionStats: {
        storyPostersCreated: 1,
        pdfDownloads: 3,
        bulkAdjustments: 1,
        qrPostersShared: 1,
      },
    },
  },
];

export function buildFallbackSaasMeta(store: StoreConfig): StoreSaasMeta {
  const slug = store.id.replace(/[^a-z0-9-]/gi, '').toLowerCase() || 'local';
  return {
    plan: 'base',
    status: 'active',
    paymentStatus: 'up_to_date',
    monthlyPrice: PLAN_PRICES.base,
    billingDay: 10,
    dueDate: isoDateDaysOffset(20),
    ownerName: `Titular ${store.name}`,
    ownerEmail: `contacto@${slug}.com.ar`,
    accessUsername: slug,
    subdomain: `${slug}.dm2catalogo.com.ar`,
    customDomain: '',
    productLimit: PLAN_PRODUCT_LIMITS.base,
    internalNotes: '',
    createdAt: isoDateDaysOffset(-10),
    lastAdminAccess: isoHoursAgo(4),
    monthlyVisitsBaseline: 0,
    monthlyOrdersBaseline: 0,
    dailyStats: build14DaySeries(
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
    ),
    actionStats: {
      storyPostersCreated: 0,
      pdfDownloads: 0,
      bulkAdjustments: 0,
      qrPostersShared: 0,
    },
  };
}

export function getStoreSaas(store: StoreConfig): StoreSaasMeta {
  return (
    store.saas ??
    DEFAULT_SAAS_BY_STORE_ID[store.id] ??
    buildFallbackSaasMeta(store)
  );
}

export function getStoreAccessUsername(store: StoreConfig): string {
  const saas = getStoreSaas(store);
  if (saas.accessUsername && saas.accessUsername.trim()) {
    return saas.accessUsername.trim();
  }
  const fromSubdomain = saas.subdomain.split('.')[0]?.trim();
  return fromSubdomain || store.id;
}

export const INITIAL_PLATFORM_STORES: StoreConfig[] = [
  ...INITIAL_DEMO_STORES.map((store) => ({
    ...store,
    saas: store.saas ?? DEFAULT_SAAS_BY_STORE_ID[store.id] ?? buildFallbackSaasMeta(store),
  })),
  ...EXTRA_SUPERADMIN_STORES,
];

export const INITIAL_INBOX_THREADS: InboxThread[] = [
  {
    id: 'thread-arco-upgrade',
    storeId: 'pintureria-arco',
    storeName: 'Pinturería Arco',
    tag: 'Pedido de Upgrade a Premium',
    subject: 'Activar Plan Premium — Ajuste masivo % y PDF',
    unread: true,
    updatedAt: isoHoursAgo(1.5),
    messages: [
      {
        id: 'm-1',
        sender: 'merchant',
        senderName: 'Laura Benítez (Pinturería Arco)',
        text: 'Hola equipo de DM2 Labs! Esta semana nos aumentaron todas las listas de látex y sintéticos. Queremos pasar al Plan Premium para usar el Ajuste masivo por porcentaje y descargar el PDF para el mostrador.',
        timestamp: isoHoursAgo(1.5),
      },
    ],
  },
  {
    id: 'thread-botanica-soporte',
    storeId: 'vivero-botanica',
    storeName: 'Vivero & Deco Botánica',
    tag: 'Soporte',
    subject: 'Consulta sobre recargo y dominio propio',
    unread: true,
    updatedAt: isoHoursAgo(5),
    messages: [
      {
        id: 'm-2',
        sender: 'merchant',
        senderName: 'Camila Roldán (Vivero & Deco Botánica)',
        text: 'Buen día! Hoy a la tarde les transfiero el abono del mes. Además quería consultar cuánto demora conectar nuestro dominio viverobotanica.com.ar al catálogo.',
        timestamp: isoHoursAgo(5),
      },
    ],
  },
  {
    id: 'thread-norte-sugerencia',
    storeId: 'norte-indumentaria',
    storeName: 'Norte Indumentaria',
    tag: 'Sugerencia',
    subject: 'Idea para las Placas 9:16',
    unread: false,
    updatedAt: isoHoursAgo(26),
    messages: [
      {
        id: 'm-3',
        sender: 'merchant',
        senderName: 'Martín Salgado (Norte Indumentaria)',
        text: 'Las placas nuevas full-bleed con efecto vidrio quedaron tremendas para las historias de Instagram. Estaría buenísimo poder sumar una etiqueta "2x1" en la próxima actualización.',
        timestamp: isoHoursAgo(28),
      },
      {
        id: 'm-4',
        sender: 'superadmin',
        senderName: 'DM2 Labs',
        text: '¡Gracias Martín! Ya lo dejamos anotado en el roadmap de la próxima versión del generador de placas.',
        timestamp: isoHoursAgo(26),
      },
    ],
  },
  {
    id: 'thread-sur-soporte',
    storeId: 'taller-sur',
    storeName: 'Taller & Repuestos Sur',
    tag: 'Soporte',
    subject: 'Cartel QR impreso en recepción',
    unread: false,
    resolved: true,
    updatedAt: isoHoursAgo(72),
    messages: [
      {
        id: 'm-5',
        sender: 'merchant',
        senderName: 'Diego Ferreyra (Taller & Repuestos Sur)',
        text: 'Ya pegamos el QR de Vidriera 24/7 en el vidrio del taller y funciona bárbaro. ¿Se actualiza solo cuando cambio los precios de los combos?',
        timestamp: isoHoursAgo(75),
      },
      {
        id: 'm-6',
        sender: 'superadmin',
        senderName: 'DM2 Labs',
        text: 'Exacto Diego, el QR apunta siempre a tu catálogo en vivo. Cada precio o stock que cambiás en /admin se refleja al instante sin reimprimir nada.',
        timestamp: isoHoursAgo(72),
      },
    ],
  },
];
