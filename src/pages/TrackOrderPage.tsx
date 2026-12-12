import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { collection, limit, onSnapshot, query, where } from 'firebase/firestore';
import { Check, MessageCircle, Search, XCircle } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { cancelOrderCustomer } from '../services/firestoreService';
import { Order, OrderStatus } from '../types/cafe';
import { PageMeta } from '../components/PageMeta';

const ORDER_STEPS: { key: OrderStatus; label: string }[] = [
  { key: 'placed', label: 'Order Placed' },
  { key: 'confirmed', label: 'Order Confirmed' },
  { key: 'preparing', label: 'Preparing' },
  { key: 'ready', label: 'Ready / Out for Delivery' },
  { key: 'delivered', label: 'Delivered' },
];

export function TrackOrderPage() {
  const { user, authReady, signInWithGoogle } = useAuth();
  const { settings } = useStore();
  const { showToast } = useToast();

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [orderLookup, setOrderLookup] = useState('');
  const [phoneVerify, setPhoneVerify] = useState('');

  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setOrders([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const path = 'orders';
    const q = query(collection(db, path), where('userId', '==', user.uid), limit(30));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const list = snapshot.docs.map((d) => d.data() as Order);
        list.sort((a, b) => b.id.localeCompare(a.id));
        setOrders(list);
        setLoading(false);
      },
      (error) => {
        setLoading(false);
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );

    return unsubscribe;
  }, [authReady, user]);

  const filteredOrders = useMemo(() => {
    return orders.filter((ord) => {
      if (orderLookup.trim()) {
        const matchOrder = ord.orderNumber.toLowerCase().includes(orderLookup.trim().toLowerCase());
        if (!matchOrder) return false;
      }
      if (phoneVerify.trim()) {
        const cleanOrdPhone = ord.customerPhone.replace(/\D/g, '');
        const cleanVerify = phoneVerify.replace(/\D/g, '');
        if (!cleanOrdPhone.endsWith(cleanVerify)) return false;
      }
      return true;
    });
  }, [orders, orderLookup, phoneVerify]);

  const handleCancel = async (orderId: string) => {
    try {
      await cancelOrderCustomer(orderId);
      showToast('Order cancelled.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to cancel order.', 'error');
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <PageMeta
        title="Track Order — Live Order Progress"
        description="Track your food and coffee orders at Ankush Bind Cafe in real time."
      />

      <div className="border-b border-[#E6DCCE] pb-6 space-y-2">
        <p className="text-xs font-semibold text-[#9E6B24] tracking-wide">Live Status</p>
        <h1 className="font-display text-4xl font-semibold text-[#24140F]">Track Your Order</h1>
        <p className="text-sm text-[#6E5B52]">
          View live preparation and delivery updates for orders placed from your account.
        </p>
      </div>

      {!user ? (
        <div className="bg-[#FDFBF7] border border-[#E6DCCE] rounded-xl p-8 text-center space-y-4">
          <h2 className="font-display text-2xl font-semibold text-[#24140F]">
            Sign In to View Your Orders
          </h2>
          <p className="text-sm text-[#6E5B52] max-w-md mx-auto">
            For your privacy, order details and delivery addresses are only visible when signed in to the account used to place the order.
          </p>
          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            className="px-6 py-2.5 rounded-lg bg-[#24140F] text-[#F8F3EA] text-sm font-semibold hover:bg-[#3B241B]"
          >
            Sign In with Google
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="relative">
              <Search className="w-4 h-4 text-[#6E5B52] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={orderLookup}
                onChange={(e) => setOrderLookup(e.target.value)}
                placeholder="Filter by Order ID (e.g. ABC-123456)"
                className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#FDFBF7] border border-[#E6DCCE] text-sm font-mono-num focus:outline-none focus:ring-2 focus:ring-[#D6A85F]"
              />
            </div>
            <input
              type="tel"
              value={phoneVerify}
              onChange={(e) => setPhoneVerify(e.target.value)}
              placeholder="Verify phone digits (optional)"
              className="w-full px-4 py-2.5 rounded-lg bg-[#FDFBF7] border border-[#E6DCCE] text-sm font-mono-num focus:outline-none focus:ring-2 focus:ring-[#D6A85F]"
            />
          </div>

          {loading ? (
            <div className="space-y-4">
              <div className="h-44 rounded-xl bg-[#EFE6D8] animate-pulse" />
              <div className="h-44 rounded-xl bg-[#EFE6D8] animate-pulse" />
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="bg-[#FDFBF7] border border-[#E6DCCE] rounded-xl p-10 text-center space-y-3">
              <h2 className="font-display text-2xl font-semibold text-[#24140F]">No orders found</h2>
              <p className="text-sm text-[#6E5B52]">
                Place an order from our menu to watch its real-time status here.
              </p>
              <Link
                to="/menu"
                className="inline-block px-5 py-2.5 rounded-lg bg-[#24140F] text-[#F8F3EA] text-sm font-semibold"
              >
                Browse Menu
              </Link>
            </div>
          ) : (
            <div className="space-y-6">
              {filteredOrders.map((order) => {
                const currentIdx = ORDER_STEPS.findIndex((s) => s.key === order.orderStatus);
                const isCancelled = order.orderStatus === 'cancelled';
                const waClean = settings.whatsappNumber.replace(/[^0-9]/g, '');
                const waText = encodeURIComponent(
                  `Hello Ankush Bind Cafe, I would like an update on Order #${order.orderNumber} (₹${order.totalInr}).`
                );

                return (
                  <article
                    key={order.id}
                    className="bg-[#FDFBF7] border border-[#E6DCCE] rounded-xl p-6 sm:p-8 space-y-6"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E6DCCE] pb-4">
                      <div>
                        <p className="font-mono-num text-xs text-[#9E6B24] font-semibold">
                          Order #{order.orderNumber} · {order.orderType.toUpperCase()}
                        </p>
                        <h2 className="font-display text-2xl font-semibold text-[#24140F] mt-0.5">
                          {order.items.map((i) => `${i.name} ×${i.quantity}`).join(', ')}
                        </h2>
                      </div>
                      <div className="sm:text-right">
                        <p className="font-mono-num text-lg font-bold text-[#24140F]">₹{order.totalInr}</p>
                        <p className="text-xs text-[#6E5B52]">
                          {order.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Online Payment'}
                        </p>
                      </div>
                    </div>

                    {isCancelled ? (
                      <div className="p-4 rounded-lg bg-rose-50 border border-rose-200 flex items-center gap-3 text-rose-900 text-sm">
                        <XCircle className="w-5 h-5 shrink-0" />
                        <span>This order has been cancelled.</span>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
                        {ORDER_STEPS.map((step, idx) => {
                          const completed = idx <= currentIdx;
                          return (
                            <div
                              key={step.key}
                              className={`p-3 rounded-lg border text-xs transition-colors ${
                                completed
                                  ? 'bg-[#24140F] text-[#F8F3EA] border-[#24140F]'
                                  : 'bg-[#F8F3EA] text-[#6E5B52] border-[#E6DCCE]'
                              }`}
                            >
                              <div className="flex items-center justify-between mb-1">
                                <span className="font-mono-num">0{idx + 1}</span>
                                {completed && <Check className="w-3.5 h-3.5 text-[#D6A85F]" />}
                              </div>
                              <p className="font-medium leading-snug">{step.label}</p>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                      <a
                        href={`https://wa.me/${waClean}?text=${waText}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 text-xs font-semibold text-[#24140F] hover:text-[#9E6B24]"
                      >
                        <MessageCircle className="w-4 h-4 text-[#9E6B24]" />
                        Ask Support on WhatsApp
                      </a>

                      {order.orderStatus === 'placed' && (
                        <button
                          type="button"
                          onClick={() => void handleCancel(order.id)}
                          className="text-xs font-semibold text-rose-700 hover:underline"
                        >
                          Cancel Order
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
