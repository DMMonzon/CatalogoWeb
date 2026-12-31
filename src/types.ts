export type PriceMode = 'fixed' | 'from' | 'consult';

export type StoreAtmosphere = 'minimal' | 'dark' | 'warm';

export type CatalogViewMode = 'editorial' | 'list';

export type VisualPreset =
  | 'tee'
  | 'pants'
  | 'cap'
  | 'jacket'
  | 'bucket'
  | 'roller'
  | 'putty'
  | 'varnish'
  | 'diagnostic'
  | 'wheel'
  | 'engine'
  | 'battery'
  | 'generic';

export interface ProductVariant {
  id: string;
  label: string;
  priceOverride?: number;
}

export interface Product {
  id: string;
  title: string;
  description: string;
  category: string;
  imageUrl?: string;
  images?: string[];
  visualPreset?: VisualPreset;
  priceMode: PriceMode;
  listPrice: number;
  unit?: string;
  inStock: boolean;
  badge?: string;
  variantGroupName?: string;
  variants: ProductVariant[];
}

export interface StoryHighlight {
  id: string;
  label: string;
  tag: string;
  productId: string;
  accentNote?: string;
}

export type DayKey = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface DaySchedule {
  enabled: boolean;
  open: string;
  close: string;
  secondShift?: boolean;
  open2?: string;
  close2?: string;
}

export type WeeklySchedule = Record<DayKey, DaySchedule>;

export type SimulatedPlan = 'base' | 'premium';

export type ProFeatureKey =
  | 'bulk_price'
  | 'pdf_list'
  | 'story_poster'
  | 'restock_alert'
  | 'monthly_metrics'
  | 'qr_poster';

export interface StoreBranch {
  id: string;
  name: string;
  address: string;
  scheduleNote?: string;
}

export type AccountStatus = 'active' | 'suspended';

export type PaymentStatus = 'up_to_date' | 'due_soon' | 'overdue';

export interface DailyMetricPoint {
  dateKey: string; // YYYY-MM-DD
  label: string; // e.g. "12/03"
  visits: number;
  whatsappOrders: number;
}

export interface StoreActionStats {
  storyPostersCreated: number;
  pdfDownloads: number;
  bulkAdjustments: number;
  qrPostersShared: number;
}

export interface StoreSaasMeta {
  plan: SimulatedPlan;
  status: AccountStatus;
  paymentStatus: PaymentStatus;
  monthlyPrice: number;
  billingDay: number;
  dueDate: string; // YYYY-MM-DD
  ownerName: string;
  ownerEmail: string;
  accessUsername?: string;
  subdomain: string;
  customDomain?: string;
  productLimit: number;
  internalNotes: string;
  createdAt: string; // ISO date
  lastAdminAccess: string; // ISO timestamp
  monthlyVisitsBaseline: number;
  monthlyOrdersBaseline: number;
  dailyStats: DailyMetricPoint[];
  actionStats: StoreActionStats;
}

export type InboxTag =
  | 'Soporte'
  | 'Pedido de Upgrade a Premium'
  | 'Sugerencia';

export interface InboxMessage {
  id: string;
  sender: 'merchant' | 'superadmin';
  senderName: string;
  text: string;
  timestamp: string; // ISO string
}

export interface InboxThread {
  id: string;
  storeId: string;
  storeName: string;
  tag: InboxTag;
  subject: string;
  unread: boolean;
  resolved?: boolean;
  updatedAt: string;
  messages: InboxMessage[];
}

export interface StoreConfig {
  id: string;
  demoLabel: string;
  industry: string;
  name: string;
  monogram: string;
  logoUrl?: string;
  heroCoverUrl?: string;
  atmosphere: StoreAtmosphere;
  defaultViewMode: CatalogViewMode;
  tagline: string;
  primaryColor: string;
  transferDiscountPercent: number;
  whatsappPhone: string;
  isOpen: boolean;
  weeklySchedule: WeeklySchedule;
  address: string;
  branches: StoreBranch[];
  restockAlertEnabled?: boolean;
  scheduleHint: string;
  categories: string[];
  products: Product[];
  saas?: StoreSaasMeta;
}

export interface CartItem {
  key: string;
  productId: string;
  variantId?: string;
  variantGroupName?: string;
  variantLabel?: string;
  title: string;
  imageUrl?: string;
  visualPreset?: VisualPreset;
  unit?: string;
  priceMode: PriceMode;
  unitListPrice: number;
  quantity: number;
}

export type PaymentMethod = 'cash_transfer' | 'list_card';
export type DeliveryMethod = 'pickup' | 'delivery';

export interface CheckoutForm {
  paymentMethod: PaymentMethod;
  deliveryMethod: DeliveryMethod;
  customerName: string;
  address: string;
  notes: string;
}

export interface WhatsAppPreviewData {
  title: string;
  subtitle: string;
  message: string;
  phone: string;
  url: string;
}

export interface MonthlyStoreMetrics {
  monthKey: string; // YYYY-MM
  visits: number;
  whatsappOrders: number;
  restockRequests: number;
}
