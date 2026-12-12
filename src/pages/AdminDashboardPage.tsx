import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  Check,
  Coffee,
  Database,
  MessageSquare,
  Plus,
  Settings as SettingsIcon,
  ShoppingBag,
  Star,
  Tag,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { GENERATED_IMAGES, MENU_CATEGORY_NAMES } from '../data/sampleCatalog';
import { useStore } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import {
  deleteCoupon,
  deleteProduct,
  fetchAllBookingsAdmin,
  fetchAllOrdersAdmin,
  fetchAllReviewsAdmin,
  fetchContactMessagesAdmin,
  makeSafeId,
  moderateReviewAdmin,
  resolveContactMessageAdmin,
  saveCafeSettings,
  seedSampleCatalogToFirestore,
  updateBookingStatusAdmin,
  updateOrderAdmin,
  uploadImageToStorage,
  upsertCategory,
  upsertCoupon,
  upsertProduct,
} from '../services/firestoreService';
import {
  Booking,
  CafeSettings,
  ContactMessage,
  Coupon,
  Order,
  OrderStatus,
  PaymentStatus,
  Product,
  Review,
} from '../types/cafe';
import { PageMeta } from '../components/PageMeta';

type AdminTab = 'overview' | 'products' | 'orders' | 'bookings' | 'coupons' | 'reviews' | 'settings';

export function AdminDashboardPage() {
  const { products, categories, coupons, settings, usingSampleMenu, reloadCatalog } = useStore();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [orders, setOrders] = useState<Order[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [seeding, setSeeding] = useState(false);

  // Filters
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('all');
  const [orderDateFilter, setOrderDateFilter] = useState<string>('');

  // Product editor state
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [prodName, setProdName] = useState('');
  const [prodDesc, setProdDesc] = useState('');
  const [prodCategory, setProdCategory] = useState<string>(MENU_CATEGORY_NAMES[0]);
  const [prodPrice, setProdPrice] = useState<string>('180');
  const [prodIsVeg, setProdIsVeg] = useState(true);
  const [prodAvailable, setProdAvailable] = useState(true);
  const [prodBestseller, setProdBestseller] = useState(false);
  const [prodNew, setProdNew] = useState(false);
  const [prodImageUrl, setProdImageUrl] = useState<string>(GENERATED_IMAGES.espressoLatte);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');

  // Coupon editor state
  const [couponCode, setCouponCode] = useState('');
  const [couponTitle, setCouponTitle] = useState('');
  const [couponDesc, setCouponDesc] = useState('');
  const [couponType, setCouponType] = useState<'percent' | 'flat'>('percent');
  const [couponValue, setCouponValue] = useState('10');
  const [couponMinOrder, setCouponMinOrder] = useState('299');
  const [couponMaxDisc, setCouponMaxDisc] = useState('150');
  const [couponExpiry, setCouponExpiry] = useState('2027-12-31');

  // Settings editor state
  const [draftSettings, setDraftSettings] = useState<CafeSettings>(settings);

  useEffect(() => {
    setDraftSettings(settings);
  }, [settings]);

  const loadAdminRecords = useCallback(async () => {
    setLoadingData(true);
    try {
      const [ordList, bkgList, revList, msgList] = await Promise.all([
        fetchAllOrdersAdmin().catch(() => []),
        fetchAllBookingsAdmin().catch(() => []),
        fetchAllReviewsAdmin().catch(() => []),
        fetchContactMessagesAdmin().catch(() => []),
      ]);
      setOrders(ordList);
      setBookings(bkgList);
      setReviews(revList);
      setMessages(msgList);
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    void loadAdminRecords();
  }, [loadAdminRecords]);

  // KPI Metrics (strictly from verified payments & delivered COD collections)
  const metrics = useMemo(() => {
    const todayPrefix = new Date().toISOString().slice(0, 10);
    const todayOrders = orders.filter((o) => {
      const ts = o.createdAt as { toDate?: () => Date } | undefined;
      const iso = ts?.toDate ? ts.toDate().toISOString() : '';
      return iso.startsWith(todayPrefix);
    });
    const pendingOrders = orders.filter((o) =>
      ['placed', 'confirmed', 'preparing', 'ready'].includes(o.orderStatus)
    );
    const verifiedRevenue = orders
      .filter(
        (o) =>
          o.orderStatus !== 'cancelled' &&
          (o.paymentStatus === 'verified' ||
            (o.paymentMethod === 'cod' && o.orderStatus === 'delivered'))
      )
      .reduce((sum, o) => sum + o.totalInr, 0);

    return {
      totalOrders: orders.length,
      todayOrders: todayOrders.length,
      pendingOrders: pendingOrders.length,
      totalBookings: bookings.length,
      verifiedRevenue,
    };
  }, [orders, bookings]);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (orderStatusFilter !== 'all' && o.orderStatus !== orderStatusFilter) return false;
      if (orderDateFilter) {
        const ts = o.createdAt as { toDate?: () => Date } | undefined;
        const iso = ts?.toDate ? ts.toDate().toISOString().slice(0, 10) : '';
        if (iso !== orderDateFilter) return false;
      }
      return true;
    });
  }, [orders, orderStatusFilter, orderDateFilter]);

  const handleSeedSampleCatalog = async () => {
    setSeeding(true);
    try {
      await seedSampleCatalogToFirestore();
      await reloadCatalog();
      showToast('Sample menu, categories, coupons, and gallery imported to Firestore.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to import sample catalog.', 'error');
    } finally {
      setSeeding(false);
    }
  };

  const resetProductForm = () => {
    setEditingProductId(null);
    setProdName('');
    setProdDesc('');
    setProdCategory(MENU_CATEGORY_NAMES[0]);
    setProdPrice('180');
    setProdIsVeg(true);
    setProdAvailable(true);
    setProdBestseller(false);
    setProdNew(false);
    setProdImageUrl(GENERATED_IMAGES.espressoLatte);
  };

  const handleEditProduct = (p: Product) => {
    setEditingProductId(p.id);
    setProdName(p.name);
    setProdDesc(p.description);
    setProdCategory(p.category);
    setProdPrice(String(p.priceInr));
    setProdIsVeg(p.isVeg);
    setProdAvailable(p.isAvailable);
    setProdBestseller(p.isBestseller);
    setProdNew(p.isNew);
    setProdImageUrl(p.imageUrl);
    setActiveTab('products');
  };

  const handleUploadProductImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImg(true);
    try {
      const url = await uploadImageToStorage(file, 'products');
      setProdImageUrl(url);
      showToast('Image uploaded to Firebase Storage.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Storage upload failed.', 'error');
    } finally {
      setUploadingImg(false);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = editingProductId || makeSafeId('prod');
    try {
      await upsertProduct({
        id,
        name: prodName,
        description: prodDesc,
        category: prodCategory,
        priceInr: Number(prodPrice) || 100,
        isVeg: prodIsVeg,
        isAvailable: prodAvailable,
        isBestseller: prodBestseller,
        isNew: prodNew,
        isSampleDemo: false,
        imageUrl: prodImageUrl || GENERATED_IMAGES.espressoLatte,
        prepMinutes: 12,
      });
      await reloadCatalog();
      resetProductForm();
      showToast('Menu item saved to Firestore.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save product.', 'error');
    }
  };

  const handleDeleteProduct = async (id: string) => {
    try {
      await deleteProduct(id);
      await reloadCatalog();
      showToast('Menu item deleted.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to delete item.', 'error');
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    const id = newCategoryName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    try {
      await upsertCategory({
        id,
        name: newCategoryName.trim(),
        sortOrder: categories.length + 1,
        isActive: true,
      });
      setNewCategoryName('');
      await reloadCatalog();
      showToast('Category added.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not add category.', 'error');
    }
  };

  const handleOrderUpdate = async (
    orderId: string,
    updates: { orderStatus?: OrderStatus; paymentStatus?: PaymentStatus }
  ) => {
    try {
      await updateOrderAdmin(orderId, updates);
      setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, ...updates } : o)));
      showToast('Order updated.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update order.', 'error');
    }
  };

  const handleBookingStatus = async (bookingId: string, status: 'approved' | 'rejected') => {
    try {
      await updateBookingStatusAdmin(bookingId, status);
      setBookings((prev) => prev.map((b) => (b.id === bookingId ? { ...b, status } : b)));
      showToast(`Reservation ${status}.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update reservation.', 'error');
    }
  };

  const handleSaveCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await upsertCoupon({
        code: couponCode.toUpperCase(),
        title: couponTitle,
        description: couponDesc,
        discountType: couponType,
        discountValue: Number(couponValue) || 10,
        minOrderInr: Number(couponMinOrder) || 0,
        maxDiscountInr: Number(couponMaxDisc) || 0,
        expiryDate: couponExpiry,
        isActive: true,
      });
      await reloadCatalog();
      setCouponCode('');
      setCouponTitle('');
      setCouponDesc('');
      showToast('Coupon saved.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save coupon.', 'error');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await saveCafeSettings(draftSettings);
      await reloadCatalog();
      showToast('Cafe settings updated.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save settings.', 'error');
    }
  };

  const tabs: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Overview', icon: <Database className="w-4 h-4" /> },
    { id: 'products', label: 'Menu & Items', icon: <Coffee className="w-4 h-4" /> },
    { id: 'orders', label: `Orders (${orders.length})`, icon: <ShoppingBag className="w-4 h-4" /> },
    { id: 'bookings', label: `Bookings (${bookings.length})`, icon: <CalendarDays className="w-4 h-4" /> },
    { id: 'coupons', label: 'Coupons', icon: <Tag className="w-4 h-4" /> },
    { id: 'reviews', label: 'Reviews & Inbox', icon: <Star className="w-4 h-4" /> },
    { id: 'settings', label: 'Settings', icon: <SettingsIcon className="w-4 h-4" /> },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <PageMeta title="Admin Console" description="Manage Ankush Bind Cafe menu, orders, bookings, and settings." />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E6DCCE] pb-6">
        <div>
          <p className="text-xs font-semibold text-[#9E6B24]">Ankush Bind Cafe Management</p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#24140F]">
            Admin Dashboard
          </h1>
        </div>
        {usingSampleMenu && (
          <button
            type="button"
            disabled={seeding}
            onClick={() => void handleSeedSampleCatalog()}
            className="px-4 py-2.5 rounded-lg bg-[#D6A85F] text-[#24140F] text-xs font-semibold hover:bg-[#c5964c] disabled:opacity-50 whitespace-nowrap"
          >
            {seeding ? 'Importing...' : 'Import Sample Menu to Firestore'}
          </button>
        )}
      </div>

      {/* Scrollable Mobile-Friendly Tab Bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors ${
              activeTab === tab.id
                ? 'bg-[#24140F] text-[#F8F3EA] border-[#24140F]'
                : 'bg-[#FDFBF7] text-[#6E5B52] border-[#E6DCCE] hover:text-[#24140F]'
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {/* OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-8">
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              { label: 'Total Orders', value: metrics.totalOrders },
              { label: "Today's Orders", value: metrics.todayOrders },
              { label: 'Pending Orders', value: metrics.pendingOrders },
              { label: 'Total Bookings', value: metrics.totalBookings },
              { label: 'Verified Revenue', value: `₹${metrics.verifiedRevenue}` },
            ].map((kpi) => (
              <div key={kpi.label} className="bg-[#FDFBF7] border border-[#E6DCCE] rounded-xl p-5">
                <p className="text-xs text-[#6E5B52]">{kpi.label}</p>
                <p className="font-mono-num text-2xl sm:text-3xl font-bold text-[#24140F] mt-1">
                  {kpi.value}
                </p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-[#FDFBF7] border border-[#E6DCCE] rounded-xl p-6 space-y-4">
              <h2 className="font-display text-2xl font-semibold text-[#24140F]">Recent Orders</h2>
              {loadingData ? (
                <p className="text-sm text-[#6E5B52]">Loading orders...</p>
              ) : orders.length === 0 ? (
                <p className="text-sm text-[#6E5B52]">No customer orders yet.</p>
              ) : (
                <div className="space-y-3">
                  {orders.slice(0, 5).map((o) => (
                    <div key={o.id} className="p-3 rounded-lg bg-[#F8F3EA] border border-[#E6DCCE] flex justify-between text-xs">
                      <div>
                        <p className="font-mono-num font-semibold text-[#24140F]">#{o.orderNumber} · {o.customerName}</p>
                        <p className="text-[#6E5B52] capitalize">{o.orderStatus} · {o.paymentStatus}</p>
                      </div>
                      <span className="font-mono-num font-bold">₹{o.totalInr}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-[#FDFBF7] border border-[#E6DCCE] rounded-xl p-6 space-y-4">
              <h2 className="font-display text-2xl font-semibold text-[#24140F]">Recent Bookings</h2>
              {bookings.length === 0 ? (
                <p className="text-sm text-[#6E5B52]">No table reservations yet.</p>
              ) : (
                <div className="space-y-3">
                  {bookings.slice(0, 5).map((b) => (
                    <div key={b.id} className="p-3 rounded-lg bg-[#F8F3EA] border border-[#E6DCCE] flex justify-between text-xs">
                      <div>
                        <p className="font-mono-num font-semibold text-[#24140F]">#{b.bookingCode} · {b.customerName}</p>
                        <p className="text-[#6E5B52]">{b.bookingDate} {b.bookingTime} · {b.guestCount} guests</p>
                      </div>
                      <span className="font-semibold capitalize text-[#9E6B24]">{b.status}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* PRODUCTS */}
      {activeTab === 'products' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={handleSaveProduct}
            className="lg:col-span-5 bg-[#FDFBF7] border border-[#E6DCCE] rounded-xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-semibold text-[#24140F]">
                {editingProductId ? 'Edit Menu Item' : 'Add Menu Item'}
              </h2>
              {editingProductId && (
                <button type="button" onClick={resetProductForm} className="text-xs text-[#9E6B24] underline">
                  New Item
                </button>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Dish Name *</label>
              <input
                type="text"
                required
                value={prodName}
                onChange={(e) => setProdName(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#F8F3EA] border border-[#E6DCCE] text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Category *</label>
                <select
                  value={prodCategory}
                  onChange={(e) => setProdCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#F8F3EA] border border-[#E6DCCE] text-sm"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.name}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Price (INR) *</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={prodPrice}
                  onChange={(e) => setProdPrice(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#F8F3EA] border border-[#E6DCCE] text-sm font-mono-num"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Description *</label>
              <textarea
                rows={3}
                required
                value={prodDesc}
                onChange={(e) => setProdDesc(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#F8F3EA] border border-[#E6DCCE] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Image URL or Storage Upload</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={prodImageUrl}
                  onChange={(e) => setProdImageUrl(e.target.value)}
                  className="flex-1 px-3 py-2 rounded-lg bg-[#F8F3EA] border border-[#E6DCCE] text-xs"
                />
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#EFE6D8] text-xs font-semibold cursor-pointer hover:bg-[#E6DCCE]">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploadingImg ? '...' : 'Upload'}</span>
                  <input type="file" accept="image/*" className="hidden" onChange={handleUploadProductImage} />
                </label>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={prodIsVeg} onChange={(e) => setProdIsVeg(e.target.checked)} />
                Vegetarian
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={prodAvailable} onChange={(e) => setProdAvailable(e.target.checked)} />
                Available
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={prodBestseller} onChange={(e) => setProdBestseller(e.target.checked)} />
                Bestseller
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={prodNew} onChange={(e) => setProdNew(e.target.checked)} />
                New Arrival
              </label>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-lg bg-[#24140F] text-[#F8F3EA] text-xs font-semibold hover:bg-[#3B241B]"
            >
              {editingProductId ? 'Update Item' : 'Create Menu Item'}
            </button>

            <div className="pt-4 border-t border-[#E6DCCE] space-y-2">
              <p className="text-xs font-semibold text-[#24140F]">Add New Category</p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  placeholder="Category name"
                  className="flex-1 px-3 py-2 rounded-lg bg-[#F8F3EA] border border-[#E6DCCE] text-xs"
                />
                <button
                  type="button"
                  onClick={handleAddCategory}
                  className="px-3 py-2 rounded-lg bg-[#3B241B] text-[#F8F3EA] text-xs font-semibold"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {products.map((p) => (
              <div
                key={p.id}
                className="bg-[#FDFBF7] border border-[#E6DCCE] rounded-xl p-4 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={p.imageUrl}
                    alt={p.name}
                    className="w-14 h-14 rounded-lg object-cover bg-[#EFE6D8] shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#24140F] truncate">{p.name}</p>
                    <p className="text-xs text-[#6E5B52]">
                      {p.category} · <span className="font-mono-num">₹{p.priceInr}</span> ·{' '}
                      {p.isAvailable ? 'Available' : 'Unavailable'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleEditProduct(p)}
                    className="px-3 py-1.5 rounded-lg border border-[#E6DCCE] text-xs font-semibold hover:bg-[#EFE6D8]"
                  >
                    Edit
                  </button>
                  {!p.isSampleDemo && (
                    <button
                      type="button"
                      onClick={() => void handleDeleteProduct(p.id)}
                      aria-label={`Delete ${p.name}`}
                      className="p-2 text-rose-700 hover:bg-rose-50 rounded-lg"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ORDERS */}
      {activeTab === 'orders' && (
        <div className="space-y-6">
          <div className="flex flex-wrap gap-3">
            <select
              value={orderStatusFilter}
              onChange={(e) => setOrderStatusFilter(e.target.value)}
              className="px-3.5 py-2 rounded-lg bg-[#FDFBF7] border border-[#E6DCCE] text-xs font-semibold"
            >
              <option value="all">All Statuses</option>
              {(['placed', 'confirmed', 'preparing', 'ready', 'delivered', 'cancelled'] as const).map((s) => (
                <option key={s} value={s} className="capitalize">{s}</option>
              ))}
            </select>
            <input
              type="date"
              value={orderDateFilter}
              onChange={(e) => setOrderDateFilter(e.target.value)}
              className="px-3.5 py-2 rounded-lg bg-[#FDFBF7] border border-[#E6DCCE] text-xs font-mono-num"
            />
          </div>

          <div className="space-y-4">
            {filteredOrders.length === 0 ? (
              <p className="text-sm text-[#6E5B52]">No matching orders found.</p>
            ) : (
              filteredOrders.map((ord) => (
                <div key={ord.id} className="bg-[#FDFBF7] border border-[#E6DCCE] rounded-xl p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E6DCCE] pb-3">
                    <div>
                      <p className="font-mono-num text-xs font-semibold text-[#9E6B24]">
                        #{ord.orderNumber} · {ord.orderType.toUpperCase()}
                      </p>
                      <h3 className="text-base font-semibold text-[#24140F]">
                        {ord.customerName} · {ord.customerPhone}
                      </h3>
                      {ord.deliveryAddress && (
                        <p className="text-xs text-[#6E5B52]">{ord.deliveryAddress}</p>
                      )}
                    </div>
                    <div className="sm:text-right">
                      <p className="font-mono-num text-lg font-bold text-[#24140F]">₹{ord.totalInr}</p>
                      <p className="text-xs text-[#6E5B52]">
                        {ord.paymentMethod.toUpperCase()} · {ord.paymentStatus}
                      </p>
                    </div>
                  </div>

                  <p className="text-xs text-[#211A17]">
                    {ord.items.map((i) => `${i.name} ×${i.quantity}`).join(' · ')}
                  </p>

                  <div className="flex flex-wrap items-center gap-3">
                    <label className="text-xs font-semibold text-[#6E5B52]">Order Status:</label>
                    <select
                      value={ord.orderStatus}
                      onChange={(e) =>
                        void handleOrderUpdate(ord.id, { orderStatus: e.target.value as OrderStatus })
                      }
                      className="px-3 py-1.5 rounded-lg bg-[#F8F3EA] border border-[#E6DCCE] text-xs font-semibold"
                    >
                      {(['placed', 'confirmed', 'preparing', 'ready', 'delivered', 'cancelled'] as const).map(
                        (s) => (
                          <option key={s} value={s}>{s}</option>
                        )
                      )}
                    </select>

                    <label className="text-xs font-semibold text-[#6E5B52]">Payment:</label>
                    <select
                      value={ord.paymentStatus}
                      onChange={(e) =>
                        void handleOrderUpdate(ord.id, { paymentStatus: e.target.value as PaymentStatus })
                      }
                      className="px-3 py-1.5 rounded-lg bg-[#F8F3EA] border border-[#E6DCCE] text-xs font-semibold"
                    >
                      {(['pending_cod', 'pending_verification', 'verified', 'failed'] as const).map((p) => (
                        <option key={p} value={p}>{p}</option>
                      ))}
                    </select>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* BOOKINGS */}
      {activeTab === 'bookings' && (
        <div className="space-y-4">
          {bookings.length === 0 ? (
            <p className="text-sm text-[#6E5B52]">No table reservations yet.</p>
          ) : (
            bookings.map((b) => (
              <div
                key={b.id}
                className="bg-[#FDFBF7] border border-[#E6DCCE] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <p className="font-mono-num text-xs font-semibold text-[#9E6B24]">
                    #{b.bookingCode} · {b.bookingDate} at {b.bookingTime}
                  </p>
                  <h3 className="text-base font-semibold text-[#24140F]">
                    {b.customerName} ({b.guestCount} guests)
                  </h3>
                  <p className="text-xs text-[#6E5B52]">
                    {b.customerPhone} · {b.customerEmail}
                  </p>
                  {b.specialRequests && (
                    <p className="text-xs text-[#3B241B]">Note: {b.specialRequests}</p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs font-semibold capitalize px-2.5 py-1 rounded bg-[#F8F3EA] border border-[#E6DCCE]">
                    {b.status}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleBookingStatus(b.id, 'approved')}
                    className="p-2 rounded-lg bg-[#24140F] text-[#F8F3EA] hover:bg-[#3B241B]"
                    aria-label="Approve reservation"
                  >
                    <Check className="w-4 h-4 text-[#D6A85F]" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleBookingStatus(b.id, 'rejected')}
                    className="p-2 rounded-lg border border-rose-300 text-rose-700 hover:bg-rose-50"
                    aria-label="Reject reservation"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* COUPONS */}
      {activeTab === 'coupons' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={handleSaveCoupon}
            className="lg:col-span-5 bg-[#FDFBF7] border border-[#E6DCCE] rounded-xl p-6 space-y-4"
          >
            <h2 className="font-display text-2xl font-semibold text-[#24140F]">Create Coupon</h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Code *</label>
                <input
                  type="text"
                  required
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                  placeholder="MIRZAPUR20"
                  className="w-full px-3 py-2 rounded-lg bg-[#F8F3EA] border border-[#E6DCCE] text-sm font-mono-num uppercase"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Expiry Date *</label>
                <input
                  type="date"
                  required
                  value={couponExpiry}
                  onChange={(e) => setCouponExpiry(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#F8F3EA] border border-[#E6DCCE] text-sm font-mono-num"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Offer Title *</label>
              <input
                type="text"
                required
                value={couponTitle}
                onChange={(e) => setCouponTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#F8F3EA] border border-[#E6DCCE] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Description</label>
              <input
                type="text"
                value={couponDesc}
                onChange={(e) => setCouponDesc(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-[#F8F3EA] border border-[#E6DCCE] text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Discount Type</label>
                <select
                  value={couponType}
                  onChange={(e) => setCouponType(e.target.value as 'percent' | 'flat')}
                  className="w-full px-3 py-2 rounded-lg bg-[#F8F3EA] border border-[#E6DCCE] text-sm"
                >
                  <option value="percent">Percent (%)</option>
                  <option value="flat">Flat (₹)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Value *</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={couponValue}
                  onChange={(e) => setCouponValue(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#F8F3EA] border border-[#E6DCCE] text-sm font-mono-num"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Min Order (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={couponMinOrder}
                  onChange={(e) => setCouponMinOrder(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#F8F3EA] border border-[#E6DCCE] text-sm font-mono-num"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Max Discount (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={couponMaxDisc}
                  onChange={(e) => setCouponMaxDisc(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-[#F8F3EA] border border-[#E6DCCE] text-sm font-mono-num"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-lg bg-[#24140F] text-[#F8F3EA] text-xs font-semibold hover:bg-[#3B241B]"
            >
              Save Coupon
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {coupons.map((c) => (
              <div
                key={c.code}
                className="bg-[#FDFBF7] border border-[#E6DCCE] rounded-xl p-4 flex items-center justify-between gap-4"
              >
                <div>
                  <p className="font-mono-num text-sm font-bold text-[#24140F]">
                    {c.code} · {c.isActive ? 'Active' : 'Inactive'}
                  </p>
                  <p className="text-xs text-[#6E5B52]">
                    {c.title} · Expires {c.expiryDate}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      void upsertCoupon({ ...c, isActive: !c.isActive }).then(() => reloadCatalog())
                    }
                    className="px-3 py-1.5 rounded-lg border border-[#E6DCCE] text-xs font-semibold hover:bg-[#EFE6D8]"
                  >
                    {c.isActive ? 'Disable' : 'Activate'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void deleteCoupon(c.code).then(() => reloadCatalog())}
                    aria-label={`Delete coupon ${c.code}`}
                    className="p-2 text-rose-700 hover:bg-rose-50 rounded-lg"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* REVIEWS & MESSAGES */}
      {activeTab === 'reviews' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="space-y-4">
            <h2 className="font-display text-2xl font-semibold text-[#24140F]">Review Moderation</h2>
            {reviews.length === 0 ? (
              <p className="text-sm text-[#6E5B52]">No submitted reviews yet.</p>
            ) : (
              reviews.map((r) => (
                <div key={r.id} className="bg-[#FDFBF7] border border-[#E6DCCE] rounded-xl p-5 space-y-3">
                  <div className="flex justify-between text-xs">
                    <strong>{r.customerName} ({r.rating}★)</strong>
                    <span className="capitalize font-semibold text-[#9E6B24]">{r.status}</span>
                  </div>
                  <p className="text-sm text-[#211A17]">{r.comment}</p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        void moderateReviewAdmin(r.id, 'approved').then(() => loadAdminRecords())
                      }
                      className="px-3 py-1.5 rounded bg-[#24140F] text-[#F8F3EA] text-xs font-semibold"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void moderateReviewAdmin(r.id, 'rejected').then(() => loadAdminRecords())
                      }
                      className="px-3 py-1.5 rounded border border-rose-300 text-rose-700 text-xs font-semibold"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="space-y-4">
            <h2 className="font-display text-2xl font-semibold text-[#24140F] flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-[#9E6B24]" />
              Contact Inquiries
            </h2>
            {messages.length === 0 ? (
              <p className="text-sm text-[#6E5B52]">No messages yet.</p>
            ) : (
              messages.map((m) => (
                <div key={m.id} className="bg-[#FDFBF7] border border-[#E6DCCE] rounded-xl p-5 space-y-2">
                  <div className="flex justify-between text-xs">
                    <strong>{m.name} ({m.email})</strong>
                    <span className="capitalize font-semibold text-[#9E6B24]">{m.status}</span>
                  </div>
                  <p className="text-xs font-semibold text-[#24140F]">{m.subject}</p>
                  <p className="text-sm text-[#6E5B52]">{m.message}</p>
                  {m.status === 'new' && (
                    <button
                      type="button"
                      onClick={() =>
                        void resolveContactMessageAdmin(m.id, 'resolved').then(() => loadAdminRecords())
                      }
                      className="px-3 py-1.5 rounded bg-[#24140F] text-[#F8F3EA] text-xs font-semibold"
                    >
                      Mark Resolved
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* SETTINGS */}
      {activeTab === 'settings' && (
        <form
          onSubmit={handleSaveSettings}
          className="max-w-2xl bg-[#FDFBF7] border border-[#E6DCCE] rounded-xl p-6 sm:p-8 space-y-5"
        >
          <h2 className="font-display text-2xl font-semibold text-[#24140F]">Business &amp; Storefront Settings</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Business Name</label>
              <input
                type="text"
                value={draftSettings.businessName}
                onChange={(e) => setDraftSettings({ ...draftSettings, businessName: e.target.value })}
                className="w-full px-3.5 py-2 rounded-lg bg-[#F8F3EA] border border-[#E6DCCE] text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">WhatsApp Number</label>
              <input
                type="text"
                value={draftSettings.whatsappNumber}
                onChange={(e) => setDraftSettings({ ...draftSettings, whatsappNumber: e.target.value })}
                className="w-full px-3.5 py-2 rounded-lg bg-[#F8F3EA] border border-[#E6DCCE] text-sm font-mono-num"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Address</label>
            <input
              type="text"
              value={draftSettings.address}
              onChange={(e) => setDraftSettings({ ...draftSettings, address: e.target.value })}
              className="w-full px-3.5 py-2 rounded-lg bg-[#F8F3EA] border border-[#E6DCCE] text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Opening Hours</label>
            <input
              type="text"
              value={draftSettings.openingHours}
              onChange={(e) => setDraftSettings({ ...draftSettings, openingHours: e.target.value })}
              className="w-full px-3.5 py-2 rounded-lg bg-[#F8F3EA] border border-[#E6DCCE] text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Delivery Fee (₹)</label>
              <input
                type="number"
                value={draftSettings.deliveryChargeInr}
                onChange={(e) =>
                  setDraftSettings({ ...draftSettings, deliveryChargeInr: Number(e.target.value) })
                }
                className="w-full px-3.5 py-2 rounded-lg bg-[#F8F3EA] border border-[#E6DCCE] text-sm font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Free Delivery Above (₹)</label>
              <input
                type="number"
                value={draftSettings.freeDeliveryThresholdInr}
                onChange={(e) =>
                  setDraftSettings({
                    ...draftSettings,
                    freeDeliveryThresholdInr: Number(e.target.value),
                  })
                }
                className="w-full px-3.5 py-2 rounded-lg bg-[#F8F3EA] border border-[#E6DCCE] text-sm font-mono-num"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Max Tables / Slot</label>
              <input
                type="number"
                min={1}
                value={draftSettings.maxTablesPerSlot}
                onChange={(e) =>
                  setDraftSettings({ ...draftSettings, maxTablesPerSlot: Number(e.target.value) })
                }
                className="w-full px-3.5 py-2 rounded-lg bg-[#F8F3EA] border border-[#E6DCCE] text-sm font-mono-num"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Top Promo Banner Text</label>
            <input
              type="text"
              value={draftSettings.promoBannerText || ''}
              onChange={(e) =>
                setDraftSettings({ ...draftSettings, promoBannerText: e.target.value })
              }
              className="w-full px-3.5 py-2 rounded-lg bg-[#F8F3EA] border border-[#E6DCCE] text-sm"
            />
            <label className="mt-2 inline-flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={draftSettings.promoBannerActive}
                onChange={(e) =>
                  setDraftSettings({ ...draftSettings, promoBannerActive: e.target.checked })
                }
              />
              Show top promotional banner
            </label>
          </div>

          <button
            type="submit"
            className="px-6 py-3 rounded-lg bg-[#24140F] text-[#F8F3EA] text-sm font-semibold hover:bg-[#3B241B]"
          >
            Save Storefront Settings
          </button>
        </form>
      )}
    </div>
  );
}
