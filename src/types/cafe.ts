export type UserRole = 'customer' | 'admin';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  phone?: string;
  defaultAddress?: string;
  role: UserRole;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Category {
  id: string;
  name: string;
  sortOrder: number;
  isActive: boolean;
  updatedAt?: unknown;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  category: string;
  priceInr: number;
  isVeg: boolean;
  isAvailable: boolean;
  isBestseller: boolean;
  isNew: boolean;
  isSampleDemo: boolean;
  imageUrl: string;
  prepMinutes?: number;
  updatedAt?: unknown;
}

export interface CartItem {
  productId: string;
  name: string;
  priceInr: number;
  quantity: number;
  isVeg: boolean;
  imageUrl: string;
}

export type OrderType = 'delivery' | 'pickup';
export type PaymentMethod = 'cod' | 'online';
export type PaymentStatus = 'pending_cod' | 'pending_verification' | 'verified' | 'failed';
export type OrderStatus = 'placed' | 'confirmed' | 'preparing' | 'ready' | 'delivered' | 'cancelled';

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  orderType: OrderType;
  deliveryAddress?: string;
  specialInstructions?: string;
  items: CartItem[];
  subtotalInr: number;
  discountInr: number;
  deliveryChargeInr: number;
  totalInr: number;
  couponCode?: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentOrderId?: string;
  paymentTransactionId?: string;
  orderStatus: OrderStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type BookingStatus = 'pending' | 'approved' | 'rejected' | 'cancelled';

export interface Booking {
  id: string;
  bookingCode: string;
  userId: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  bookingDate: string;
  bookingTime: string;
  slotKey: string;
  guestCount: number;
  specialRequests?: string;
  status: BookingStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BookingSlot {
  slotKey: string;
  bookingDate: string;
  bookingTime: string;
  reservedCount: number;
  updatedAt?: unknown;
}

export interface Coupon {
  code: string;
  title: string;
  description?: string;
  discountType: 'percent' | 'flat';
  discountValue: number;
  minOrderInr: number;
  maxDiscountInr: number;
  expiryDate: string;
  isActive: boolean;
  updatedAt?: unknown;
}

export type ReviewStatus = 'pending' | 'approved' | 'rejected';

export interface Review {
  id: string;
  userId: string;
  customerName: string;
  rating: number;
  comment: string;
  status: ReviewStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  status: 'new' | 'resolved';
  createdAt?: unknown;
}

export type GalleryCategory = 'Cafe Interior' | 'Coffee & Beverages' | 'Kitchen & Plates' | 'Desserts';

export interface GalleryItem {
  id: string;
  title: string;
  category: GalleryCategory;
  caption?: string;
  imageUrl: string;
  sortOrder: number;
  createdAt?: unknown;
}

export interface CafeSettings {
  businessName: string;
  tagline?: string;
  address: string;
  phone: string;
  email: string;
  whatsappNumber: string;
  openingHours: string;
  deliveryChargeInr: number;
  freeDeliveryThresholdInr: number;
  maxTablesPerSlot: number;
  promoBannerText?: string;
  promoBannerActive: boolean;
  updatedAt?: unknown;
}

export interface ServerCapabilities {
  razorpayConfigured: boolean;
  razorpayKeyId: string | null;
  emailConfigured: boolean;
  whatsappNumber: string;
}
