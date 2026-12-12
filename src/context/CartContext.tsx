import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  DEFAULT_CAFE_SETTINGS,
  SAMPLE_CATEGORIES,
  SAMPLE_COUPONS,
  SAMPLE_GALLERY,
  SAMPLE_PRODUCTS,
} from '../data/sampleCatalog';
import {
  fetchCafeSettings,
  fetchCategories,
  fetchCoupons,
  fetchGalleryItems,
  fetchProducts,
} from '../services/firestoreService';
import {
  CafeSettings,
  CartItem,
  Category,
  Coupon,
  GalleryItem,
  Product,
  ServerCapabilities,
} from '../types/cafe';

const CART_STORAGE_KEY = 'abc_cart_v1';
const WISHLIST_STORAGE_KEY = 'abc_wishlist_v1';
const RECENT_STORAGE_KEY = 'abc_recent_v1';

interface StoreContextValue {
  items: CartItem[];
  wishlistIds: string[];
  recentlyViewedIds: string[];
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  addToCart: (product: Product, qty?: number) => void;
  updateQty: (productId: string, qty: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  toggleWishlist: (productId: string) => void;
  markViewed: (productId: string) => void;
  cartCount: number;
  cartSubtotal: number;
  settings: CafeSettings;
  categories: Category[];
  products: Product[];
  coupons: Coupon[];
  gallery: GalleryItem[];
  usingSampleMenu: boolean;
  catalogLoading: boolean;
  capabilities: ServerCapabilities;
  reloadCatalog: () => Promise<void>;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function readStored<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(() => readStored<CartItem[]>(CART_STORAGE_KEY, []));
  const [wishlistIds, setWishlistIds] = useState<string[]>(() => readStored<string[]>(WISHLIST_STORAGE_KEY, []));
  const [recentlyViewedIds, setRecentlyViewedIds] = useState<string[]>(() =>
    readStored<string[]>(RECENT_STORAGE_KEY, [])
  );
  const [isCartOpen, setIsCartOpen] = useState(false);

  const [settings, setSettings] = useState<CafeSettings>(DEFAULT_CAFE_SETTINGS);
  const [categories, setCategories] = useState<Category[]>(SAMPLE_CATEGORIES);
  const [products, setProducts] = useState<Product[]>(SAMPLE_PRODUCTS);
  const [coupons, setCoupons] = useState<Coupon[]>(SAMPLE_COUPONS);
  const [gallery, setGallery] = useState<GalleryItem[]>(SAMPLE_GALLERY);
  const [usingSampleMenu, setUsingSampleMenu] = useState(true);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [capabilities, setCapabilities] = useState<ServerCapabilities>({
    razorpayConfigured: false,
    razorpayKeyId: null,
    emailConfigured: false,
    whatsappNumber: '916388915193',
  });

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
  }, [items]);

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlistIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [wishlistIds]);

  useEffect(() => {
    try {
      localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(recentlyViewedIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [recentlyViewedIds]);

  const reloadCatalog = useCallback(async () => {
    setCatalogLoading(true);
    try {
      const [liveSettings, liveCats, liveProds, liveCoupons, liveGallery] = await Promise.all([
        fetchCafeSettings().catch(() => DEFAULT_CAFE_SETTINGS),
        fetchCategories().catch(() => []),
        fetchProducts().catch(() => []),
        fetchCoupons().catch(() => []),
        fetchGalleryItems().catch(() => []),
      ]);

      setSettings(liveSettings);
      if (liveCats.length > 0) setCategories(liveCats);
      if (liveProds.length > 0) {
        setProducts(liveProds);
        setUsingSampleMenu(liveProds.every((p) => p.isSampleDemo));
      } else {
        setProducts(SAMPLE_PRODUCTS);
        setUsingSampleMenu(true);
      }
      if (liveCoupons.length > 0) setCoupons(liveCoupons);
      if (liveGallery.length > 0) setGallery(liveGallery);
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  useEffect(() => {
    void reloadCatalog();
    fetch('/api/capabilities')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: ServerCapabilities | null) => {
        if (data) setCapabilities(data);
      })
      .catch(() => {
        // Ignore capability probe error in offline mode
      });
  }, [reloadCatalog]);

  const addToCart = useCallback((product: Product, qty = 1) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.productId === product.id);
      if (existing) {
        return prev.map((i) =>
          i.productId === product.id ? { ...i, quantity: Math.min(25, i.quantity + qty) } : i
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          name: product.name,
          priceInr: product.priceInr,
          quantity: qty,
          isVeg: product.isVeg,
          imageUrl: product.imageUrl,
        },
      ];
    });
  }, []);

  const updateQty = useCallback((productId: string, qty: number) => {
    if (qty <= 0) {
      setItems((prev) => prev.filter((i) => i.productId !== productId));
      return;
    }
    setItems((prev) =>
      prev.map((i) => (i.productId === productId ? { ...i, quantity: Math.min(25, qty) } : i))
    );
  }, []);

  const removeFromCart = useCallback((productId: string) => {
    setItems((prev) => prev.filter((i) => i.productId !== productId));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const toggleWishlist = useCallback((productId: string) => {
    setWishlistIds((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
  }, []);

  const markViewed = useCallback((productId: string) => {
    setRecentlyViewedIds((prev) => [productId, ...prev.filter((id) => id !== productId)].slice(0, 6));
  }, []);

  const cartCount = items.reduce((sum, i) => sum + i.quantity, 0);
  const cartSubtotal = items.reduce((sum, i) => sum + i.priceInr * i.quantity, 0);

  return (
    <StoreContext.Provider
      value={{
        items,
        wishlistIds,
        recentlyViewedIds,
        isCartOpen,
        setIsCartOpen,
        addToCart,
        updateQty,
        removeFromCart,
        clearCart,
        toggleWishlist,
        markViewed,
        cartCount,
        cartSubtotal,
        settings,
        categories,
        products,
        coupons,
        gallery,
        usingSampleMenu,
        catalogLoading,
        capabilities,
        reloadCatalog,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
