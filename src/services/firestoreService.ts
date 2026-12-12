import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { db, handleFirestoreError, OperationType, storage } from '../firebase';
import {
  DEFAULT_CAFE_SETTINGS,
  SAMPLE_CATEGORIES,
  SAMPLE_COUPONS,
  SAMPLE_GALLERY,
  SAMPLE_PRODUCTS,
} from '../data/sampleCatalog';
import {
  Booking,
  BookingStatus,
  CafeSettings,
  Category,
  ContactMessage,
  Coupon,
  GalleryItem,
  Order,
  OrderStatus,
  PaymentStatus,
  Product,
  Review,
  ReviewStatus,
  UserProfile,
} from '../types/cafe';

export function makeSafeId(prefix: string): string {
  const random = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now()}-${random}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function makeSlotKey(dateStr: string, timeStr: string): string {
  return `${dateStr}_${timeStr}`.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 40);
}

// --- Settings ---
export async function fetchCafeSettings(): Promise<CafeSettings> {
  const path = 'settings/main';
  try {
    const snap = await getDoc(doc(db, 'settings', 'main'));
    if (snap.exists()) {
      return snap.data() as CafeSettings;
    }
    return DEFAULT_CAFE_SETTINGS;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function saveCafeSettings(settings: CafeSettings): Promise<void> {
  const path = 'settings/main';
  try {
    await setDoc(doc(db, 'settings', 'main'), {
      businessName: settings.businessName.slice(0, 80),
      tagline: (settings.tagline || '').slice(0, 160),
      address: settings.address.slice(0, 240),
      phone: settings.phone.slice(0, 24),
      email: settings.email.slice(0, 160),
      whatsappNumber: settings.whatsappNumber.slice(0, 24),
      openingHours: settings.openingHours.slice(0, 240),
      deliveryChargeInr: Math.max(0, Math.min(1000, Number(settings.deliveryChargeInr) || 0)),
      freeDeliveryThresholdInr: Math.max(0, Math.min(20000, Number(settings.freeDeliveryThresholdInr) || 0)),
      maxTablesPerSlot: Math.max(1, Math.min(100, Number(settings.maxTablesPerSlot) || 6)),
      promoBannerText: (settings.promoBannerText || '').slice(0, 160),
      promoBannerActive: Boolean(settings.promoBannerActive),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

// --- Categories & Products ---
export async function fetchCategories(): Promise<Category[]> {
  const path = 'categories';
  try {
    const q = query(collection(db, path), orderBy('sortOrder', 'asc'), limit(40));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Category);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function upsertCategory(category: Omit<Category, 'updatedAt'>): Promise<void> {
  const id = category.id.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 64);
  const path = `categories/${id}`;
  try {
    await setDoc(doc(db, 'categories', id), {
      id,
      name: category.name.trim().slice(0, 60),
      sortOrder: Math.max(0, Math.min(1000, Number(category.sortOrder) || 1)),
      isActive: Boolean(category.isActive),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function fetchProducts(): Promise<Product[]> {
  const path = 'products';
  try {
    const q = query(collection(db, path), limit(150));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Product);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function upsertProduct(product: Omit<Product, 'updatedAt'>): Promise<void> {
  const id = product.id.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 64);
  const path = `products/${id}`;
  try {
    await setDoc(doc(db, 'products', id), {
      id,
      name: product.name.trim().slice(0, 100),
      description: product.description.trim().slice(0, 400),
      category: product.category.trim().slice(0, 60),
      priceInr: Math.max(1, Math.min(100000, Number(product.priceInr) || 1)),
      isVeg: Boolean(product.isVeg),
      isAvailable: Boolean(product.isAvailable),
      isBestseller: Boolean(product.isBestseller),
      isNew: Boolean(product.isNew),
      isSampleDemo: Boolean(product.isSampleDemo),
      imageUrl: product.imageUrl.trim().slice(0, 1200),
      prepMinutes: Math.max(1, Math.min(240, Number(product.prepMinutes) || 12)),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteProduct(productId: string): Promise<void> {
  const path = `products/${productId}`;
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// Explicit admin-triggered sample catalog initialization (never runs automatically on mount)
export async function seedSampleCatalogToFirestore(): Promise<void> {
  const batch = writeBatch(db);
  try {
    for (const cat of SAMPLE_CATEGORIES) {
      batch.set(doc(db, 'categories', cat.id), {
        ...cat,
        updatedAt: serverTimestamp(),
      });
    }
    for (const prod of SAMPLE_PRODUCTS) {
      batch.set(doc(db, 'products', prod.id), {
        ...prod,
        updatedAt: serverTimestamp(),
      });
    }
    for (const coupon of SAMPLE_COUPONS) {
      batch.set(doc(db, 'coupons', coupon.code), {
        ...coupon,
        updatedAt: serverTimestamp(),
      });
    }
    for (const item of SAMPLE_GALLERY) {
      batch.set(doc(db, 'gallery', item.id), {
        ...item,
        createdAt: serverTimestamp(),
      });
    }
    batch.set(doc(db, 'settings', 'main'), {
      ...DEFAULT_CAFE_SETTINGS,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'batch-seed');
  }
}

// --- Storage Upload ---
export async function uploadImageToStorage(file: File, folder: 'products' | 'gallery' | 'banners'): Promise<string> {
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 60);
  const storageRef = ref(storage, `${folder}/${Date.now()}-${safeName}`);
  await uploadBytes(storageRef, file);
  return getDownloadURL(storageRef);
}

// --- Coupons ---
export async function fetchCoupons(): Promise<Coupon[]> {
  const path = 'coupons';
  try {
    const q = query(collection(db, path), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Coupon);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function upsertCoupon(coupon: Omit<Coupon, 'updatedAt'>): Promise<void> {
  const code = coupon.code.toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 32);
  const path = `coupons/${code}`;
  try {
    await setDoc(doc(db, 'coupons', code), {
      code,
      title: coupon.title.trim().slice(0, 80),
      description: (coupon.description || '').trim().slice(0, 240),
      discountType: coupon.discountType,
      discountValue: Math.max(1, Math.min(10000, Number(coupon.discountValue) || 1)),
      minOrderInr: Math.max(0, Math.min(100000, Number(coupon.minOrderInr) || 0)),
      maxDiscountInr: Math.max(0, Math.min(100000, Number(coupon.maxDiscountInr) || 0)),
      expiryDate: coupon.expiryDate.slice(0, 10),
      isActive: Boolean(coupon.isActive),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteCoupon(code: string): Promise<void> {
  const path = `coupons/${code}`;
  try {
    await deleteDoc(doc(db, 'coupons', code));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export function evaluateCouponDiscount(coupon: Coupon, subtotalInr: number): { valid: boolean; discountInr: number; reason?: string } {
  const today = new Date().toISOString().slice(0, 10);
  if (!coupon.isActive) {
    return { valid: false, discountInr: 0, reason: 'This coupon is currently inactive.' };
  }
  if (coupon.expiryDate < today) {
    return { valid: false, discountInr: 0, reason: 'This coupon has expired.' };
  }
  if (subtotalInr < coupon.minOrderInr) {
    return { valid: false, discountInr: 0, reason: `Minimum order of ₹${coupon.minOrderInr} required.` };
  }
  const raw = coupon.discountType === 'percent' ? Math.round((subtotalInr * coupon.discountValue) / 100) : coupon.discountValue;
  const capped = coupon.maxDiscountInr > 0 ? Math.min(raw, coupon.maxDiscountInr) : raw;
  return { valid: true, discountInr: Math.min(capped, subtotalInr) };
}

// --- Orders ---
export async function createOrderRecord(
  input: Omit<Order, 'id' | 'orderNumber' | 'orderStatus' | 'createdAt' | 'updatedAt'>
): Promise<Order> {
  const id = makeSafeId('ord');
  const orderNumber = `ABC-${Math.floor(100000 + Math.random() * 900000)}`;
  const path = `orders/${id}`;
  const payload: Record<string, unknown> = {
    id,
    orderNumber,
    userId: input.userId,
    customerName: input.customerName.trim().slice(0, 100),
    customerPhone: input.customerPhone.trim().slice(0, 20),
    orderType: input.orderType,
    items: input.items.slice(0, 50),
    subtotalInr: Math.max(1, Number(input.subtotalInr)),
    discountInr: Math.max(0, Number(input.discountInr)),
    deliveryChargeInr: Math.max(0, Number(input.deliveryChargeInr)),
    totalInr: Math.max(0, Number(input.totalInr)),
    paymentMethod: input.paymentMethod,
    paymentStatus: input.paymentStatus,
    orderStatus: 'placed',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (input.customerEmail) payload.customerEmail = input.customerEmail.trim().slice(0, 160);
  if (input.deliveryAddress) payload.deliveryAddress = input.deliveryAddress.trim().slice(0, 400);
  if (input.specialInstructions) payload.specialInstructions = input.specialInstructions.trim().slice(0, 300);
  if (input.couponCode) payload.couponCode = input.couponCode.trim().toUpperCase().slice(0, 32);
  if (input.paymentOrderId) payload.paymentOrderId = input.paymentOrderId.slice(0, 120);
  if (input.paymentTransactionId) payload.paymentTransactionId = input.paymentTransactionId.slice(0, 120);

  try {
    await setDoc(doc(db, 'orders', id), payload);
    return {
      ...input,
      id,
      orderNumber,
      orderStatus: 'placed',
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function fetchUserOrders(uid: string): Promise<Order[]> {
  const path = 'orders';
  try {
    const q = query(collection(db, path), where('userId', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Order);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchAllOrdersAdmin(): Promise<Order[]> {
  const path = 'orders';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(150));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Order);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function updateOrderAdmin(
  orderId: string,
  updates: { orderStatus?: OrderStatus; paymentStatus?: PaymentStatus }
): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function cancelOrderCustomer(orderId: string): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      orderStatus: 'cancelled',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// --- Bookings & Slot Conflict Prevention ---
export async function checkBookingSlotAvailability(
  bookingDate: string,
  bookingTime: string,
  maxTablesPerSlot: number
): Promise<{ available: boolean; reservedCount: number; remaining: number }> {
  const slotKey = makeSlotKey(bookingDate, bookingTime);
  const path = `bookingSlots/${slotKey}`;
  try {
    const snap = await getDoc(doc(db, 'bookingSlots', slotKey));
    const reservedCount = snap.exists() ? Number((snap.data() as { reservedCount?: number }).reservedCount || 0) : 0;
    const remaining = Math.max(0, maxTablesPerSlot - reservedCount);
    return {
      available: remaining > 0,
      reservedCount,
      remaining,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function createTableBookingTransactional(
  input: Omit<Booking, 'id' | 'bookingCode' | 'slotKey' | 'status' | 'createdAt' | 'updatedAt'>,
  maxTablesPerSlot: number
): Promise<Booking> {
  const id = makeSafeId('bkg');
  const bookingCode = `TBL-${Math.floor(10000 + Math.random() * 90000)}`;
  const slotKey = makeSlotKey(input.bookingDate, input.bookingTime);
  const path = `bookings/${id}`;

  try {
    await runTransaction(db, async (tx) => {
      const slotRef = doc(db, 'bookingSlots', slotKey);
      const slotSnap = await tx.get(slotRef);
      const currentCount = slotSnap.exists()
        ? Number((slotSnap.data() as { reservedCount?: number }).reservedCount || 0)
        : 0;

      if (currentCount >= maxTablesPerSlot) {
        throw new Error('Selected date and time slot is fully booked. Please choose another time.');
      }

      if (slotSnap.exists()) {
        tx.update(slotRef, {
          reservedCount: currentCount + 1,
          updatedAt: serverTimestamp(),
        });
      } else {
        tx.set(slotRef, {
          slotKey,
          bookingDate: input.bookingDate,
          bookingTime: input.bookingTime,
          reservedCount: 1,
          updatedAt: serverTimestamp(),
        });
      }

      const bookingPayload: Record<string, unknown> = {
        id,
        bookingCode,
        userId: input.userId,
        customerName: input.customerName.trim().slice(0, 100),
        customerPhone: input.customerPhone.trim().slice(0, 20),
        customerEmail: input.customerEmail.trim().slice(0, 160),
        bookingDate: input.bookingDate,
        bookingTime: input.bookingTime,
        slotKey,
        guestCount: Math.max(1, Math.min(20, Number(input.guestCount) || 2)),
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (input.specialRequests) {
        bookingPayload.specialRequests = input.specialRequests.trim().slice(0, 300);
      }

      tx.set(doc(db, 'bookings', id), bookingPayload);
    });

    return {
      ...input,
      id,
      bookingCode,
      slotKey,
      status: 'pending',
    };
  } catch (err) {
    if (err instanceof Error && err.message.includes('fully booked')) {
      throw err;
    }
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function fetchUserBookings(uid: string): Promise<Booking[]> {
  const path = 'bookings';
  try {
    const q = query(collection(db, path), where('userId', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Booking);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchAllBookingsAdmin(): Promise<Booking[]> {
  const path = 'bookings';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(150));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Booking);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function updateBookingStatusAdmin(bookingId: string, status: BookingStatus): Promise<void> {
  const path = `bookings/${bookingId}`;
  try {
    await updateDoc(doc(db, 'bookings', bookingId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// --- Reviews ---
export async function fetchApprovedReviews(): Promise<Review[]> {
  const path = 'reviews';
  try {
    const q = query(collection(db, path), where('status', '==', 'approved'), limit(40));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Review);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchAllReviewsAdmin(): Promise<Review[]> {
  const path = 'reviews';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Review);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function submitReview(input: {
  userId: string;
  customerName: string;
  rating: number;
  comment: string;
}): Promise<void> {
  const id = makeSafeId('rev');
  const path = `reviews/${id}`;
  try {
    await setDoc(doc(db, 'reviews', id), {
      id,
      userId: input.userId,
      customerName: input.customerName.trim().slice(0, 80),
      rating: Math.max(1, Math.min(5, Number(input.rating) || 5)),
      comment: input.comment.trim().slice(0, 600),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function moderateReviewAdmin(reviewId: string, status: ReviewStatus): Promise<void> {
  const path = `reviews/${reviewId}`;
  try {
    await updateDoc(doc(db, 'reviews', reviewId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// --- Contact Messages ---
export async function submitContactMessage(input: {
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
}): Promise<void> {
  const id = makeSafeId('msg');
  const path = `contactMessages/${id}`;
  const payload: Record<string, unknown> = {
    id,
    name: input.name.trim().slice(0, 100),
    email: input.email.trim().slice(0, 160),
    subject: input.subject.trim().slice(0, 120),
    message: input.message.trim().slice(0, 1200),
    status: 'new',
    createdAt: serverTimestamp(),
  };
  if (input.phone) payload.phone = input.phone.trim().slice(0, 20);
  try {
    await setDoc(doc(db, 'contactMessages', id), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function fetchContactMessagesAdmin(): Promise<ContactMessage[]> {
  const path = 'contactMessages';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as ContactMessage);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function resolveContactMessageAdmin(messageId: string, status: 'new' | 'resolved'): Promise<void> {
  const path = `contactMessages/${messageId}`;
  try {
    await updateDoc(doc(db, 'contactMessages', messageId), { status });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// --- Gallery ---
export async function fetchGalleryItems(): Promise<GalleryItem[]> {
  const path = 'gallery';
  try {
    const q = query(collection(db, path), orderBy('sortOrder', 'asc'), limit(60));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as GalleryItem);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

// --- User Profile ---
export async function updateUserProfileRecord(
  uid: string,
  updates: Pick<UserProfile, 'displayName' | 'phone' | 'defaultAddress'>
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      displayName: updates.displayName.trim().slice(0, 100),
      phone: (updates.phone || '').trim().slice(0, 20),
      defaultAddress: (updates.defaultAddress || '').trim().slice(0, 400),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}
