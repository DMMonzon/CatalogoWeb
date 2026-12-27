export type PriceMode = 'fixed' | 'from' | 'consult';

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
  visualPreset?: VisualPreset;
  priceMode: PriceMode;
  listPrice: number;
  unit?: string;
  inStock: boolean;
  badge?: string;
  variants: ProductVariant[];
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

export interface StoreConfig {
  id: string;
  demoLabel: string;
  industry: string;
  name: string;
  monogram: string;
  logoUrl?: string;
  tagline: string;
  primaryColor: string;
  transferDiscountPercent: number;
  whatsappPhone: string;
  isOpen: boolean;
  weeklySchedule: WeeklySchedule;
  address: string;
  scheduleHint: string;
  categories: string[];
  products: Product[];
}

export interface CartItem {
  key: string;
  productId: string;
  variantId?: string;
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
