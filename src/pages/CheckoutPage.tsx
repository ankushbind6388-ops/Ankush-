import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, CreditCard, MessageCircle, Minus, Plus, ShieldCheck, Tag, Trash2, Truck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { createOrderRecord, evaluateCouponDiscount } from '../services/firestoreService';
import { Coupon, Order, OrderType, PaymentMethod } from '../types/cafe';
import { PageMeta } from '../components/PageMeta';

interface RazorpayWindow extends Window {
  Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
}

async function loadRazorpayCheckoutScript(): Promise<boolean> {
  if ((window as RazorpayWindow).Razorpay) return true;
  return new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function CheckoutPage() {
  const { user, profile, signInWithGoogle, getIdToken } = useAuth();
  const { items, updateQty, removeFromCart, clearCart, cartSubtotal, settings, coupons, capabilities } = useStore();
  const { showToast } = useToast();

  const [orderType, setOrderType] = useState<OrderType>('delivery');
  const [customerName, setCustomerName] = useState(profile?.displayName || '');
  const [customerPhone, setCustomerPhone] = useState(profile?.phone || '');
  const [deliveryAddress, setDeliveryAddress] = useState(profile?.defaultAddress || '');
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [couponError, setCouponError] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (profile) {
      setCustomerName((prev) => prev || profile.displayName || '');
      setCustomerPhone((prev) => prev || profile.phone || '');
      setDeliveryAddress((prev) => prev || profile.defaultAddress || '');
    }
  }, [profile]);

  const discountResult = appliedCoupon
    ? evaluateCouponDiscount(appliedCoupon, cartSubtotal)
    : { valid: false, discountInr: 0 };

  const discountInr = discountResult.valid ? discountResult.discountInr : 0;
  const qualifiesFreeDelivery =
    settings.freeDeliveryThresholdInr > 0 && cartSubtotal >= settings.freeDeliveryThresholdInr;
  const deliveryChargeInr =
    orderType === 'pickup' || qualifiesFreeDelivery ? 0 : settings.deliveryChargeInr;
  const finalTotalInr = Math.max(0, cartSubtotal - discountInr + deliveryChargeInr);

  const handleApplyCoupon = () => {
    setCouponError('');
    const code = couponInput.trim().toUpperCase();
    if (!code) {
      setAppliedCoupon(null);
      return;
    }
    const found = coupons.find((c) => c.code.toUpperCase() === code);
    if (!found) {
      setAppliedCoupon(null);
      setCouponError('Coupon code not found.');
      return;
    }
    const evaluation = evaluateCouponDiscount(found, cartSubtotal);
    if (!evaluation.valid) {
      setAppliedCoupon(null);
      setCouponError(evaluation.reason || 'Coupon cannot be applied.');
      return;
    }
    setAppliedCoupon(found);
    showToast(`Applied ${found.code} — saved ₹${evaluation.discountInr}`, 'success');
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) {
      showToast('Your order bag is empty.', 'error');
      return;
    }
    if (!user || !user.emailVerified) {
      showToast('Please sign in with a verified Google or Email account to place your order.', 'error');
      return;
    }
    if (!customerName.trim() || customerPhone.trim().length < 10) {
      showToast('Please enter your full name and a valid 10-digit mobile number.', 'error');
      return;
    }
    if (orderType === 'delivery' && deliveryAddress.trim().length < 6) {
      showToast('Please provide a complete delivery address.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      if (paymentMethod === 'cod') {
        const order = await createOrderRecord({
          userId: user.uid,
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          customerEmail: user.email || undefined,
          orderType,
          deliveryAddress: orderType === 'delivery' ? deliveryAddress.trim() : undefined,
          specialInstructions: specialInstructions.trim() || undefined,
          items,
          subtotalInr: cartSubtotal,
          discountInr,
          deliveryChargeInr,
          totalInr: finalTotalInr,
          couponCode: appliedCoupon?.code,
          paymentMethod: 'cod',
          paymentStatus: 'pending_cod',
        });
        clearCart();
        setConfirmedOrder(order);
        showToast(`Order ${order.orderNumber} placed successfully!`, 'success');
        return;
      }

      // Online payment via real Razorpay gateway + server HMAC verification
      if (!capabilities.razorpayConfigured) {
        showToast(
          'Online payment gateway is not configured on the server yet. Please choose Cash on Delivery or configure Razorpay keys.',
          'error'
        );
        return;
      }

      const token = await getIdToken();
      if (!token) {
        showToast('Session expired. Please sign in again.', 'error');
        return;
      }

      const loaded = await loadRazorpayCheckoutScript();
      if (!loaded || !(window as RazorpayWindow).Razorpay) {
        showToast('Unable to load Razorpay Checkout script.', 'error');
        return;
      }

      const orderRes = await fetch('/api/payments/razorpay/order', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          amountInr: finalTotalInr,
          receipt: `abc_${Date.now()}`,
        }),
      });

      const orderData = (await orderRes.json()) as {
        orderId?: string;
        amount?: number;
        currency?: string;
        keyId?: string;
        error?: string;
      };

      if (!orderRes.ok || !orderData.orderId || !orderData.keyId) {
        showToast(orderData.error || 'Could not initiate online payment.', 'error');
        return;
      }

      const RazorpayCtor = (window as RazorpayWindow).Razorpay!;
      const rzp = new RazorpayCtor({
        key: orderData.keyId,
        amount: orderData.amount,
        currency: orderData.currency || 'INR',
        name: settings.businessName,
        description: 'Cafe & Restaurant Order',
        order_id: orderData.orderId,
        prefill: {
          name: customerName.trim(),
          email: user.email || '',
          contact: customerPhone.trim(),
        },
        theme: { color: '#24140F' },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            const verifyRes = await fetch('/api/payments/razorpay/verify', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
              },
              body: JSON.stringify(response),
            });
            const verifyData = (await verifyRes.json()) as { verified?: boolean; error?: string };
            if (!verifyRes.ok || !verifyData.verified) {
              showToast(verifyData.error || 'Payment verification failed.', 'error');
              setSubmitting(false);
              return;
            }

            const order = await createOrderRecord({
              userId: user.uid,
              customerName: customerName.trim(),
              customerPhone: customerPhone.trim(),
              customerEmail: user.email || undefined,
              orderType,
              deliveryAddress: orderType === 'delivery' ? deliveryAddress.trim() : undefined,
              specialInstructions: specialInstructions.trim() || undefined,
              items,
              subtotalInr: cartSubtotal,
              discountInr,
              deliveryChargeInr,
              totalInr: finalTotalInr,
              couponCode: appliedCoupon?.code,
              paymentMethod: 'online',
              paymentStatus: 'pending_verification',
              paymentOrderId: response.razorpay_order_id,
              paymentTransactionId: response.razorpay_payment_id,
            });
            clearCart();
            setConfirmedOrder(order);
            showToast(`Payment signature verified & order ${order.orderNumber} placed!`, 'success');
          } catch (err) {
            showToast(err instanceof Error ? err.message : 'Payment confirmation failed.', 'error');
          } finally {
            setSubmitting(false);
          }
        },
        modal: {
          ondismiss: () => {
            setSubmitting(false);
            showToast('Payment checkout was cancelled.', 'info');
          },
        },
      });
      rzp.open();
      return;
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to submit order.', 'error');
    } finally {
      if (paymentMethod === 'cod') setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    const waClean = settings.whatsappNumber.replace(/[^0-9]/g, '');
    const itemLines = confirmedOrder.items
      .map((i) => `• ${i.name} x${i.quantity} (₹${i.priceInr * i.quantity})`)
      .join('\n');
    const waMessage = encodeURIComponent(
      `Hello Ankush Bind Cafe! Here is my order summary:\nOrder ID: ${confirmedOrder.orderNumber}\nName: ${confirmedOrder.customerName}\nPhone: ${confirmedOrder.customerPhone}\nType: ${confirmedOrder.orderType.toUpperCase()}\n${
        confirmedOrder.deliveryAddress ? `Address: ${confirmedOrder.deliveryAddress}\n` : ''
      }Items:\n${itemLines}\nTotal: ₹${confirmedOrder.totalInr}\nPayment: ${
        confirmedOrder.paymentMethod === 'cod' ? 'Cash on Delivery' : `Online (${confirmedOrder.paymentTransactionId || 'Verified'})`
      }`
    );

    return (
      <div className="max-w-2xl mx-auto px-4 py-16">
        <PageMeta title="Order Confirmed" description="Your order at Ankush Bind Cafe has been placed." />
        <div className="bg-[#FDFBF7] border border-[#E6DCCE] rounded-xl p-8 space-y-6">
          <div className="flex items-center gap-3 text-[#24140F]">
            <CheckCircle2 className="w-8 h-8 text-[#D6A85F] shrink-0" />
            <div>
              <p className="text-xs font-semibold text-[#9E6B24]">Order Placed Successfully</p>
              <h1 className="font-display text-3xl font-semibold">
                Order #{confirmedOrder.orderNumber}
              </h1>
            </div>
          </div>

          <div className="p-4 rounded-lg bg-[#F8F3EA] border border-[#E6DCCE] text-sm space-y-1.5">
            <p>
              <span className="text-[#6E5B52]">Current Status:</span>{' '}
              <strong className="text-[#24140F]">Order Placed</strong>
            </p>
            <p>
              <span className="text-[#6E5B52]">Payment:</span>{' '}
              <strong className="text-[#24140F]">
                {confirmedOrder.paymentMethod === 'cod'
                  ? 'Cash on Delivery'
                  : `Online Gateway Verified (${confirmedOrder.paymentTransactionId})`}
              </strong>
            </p>
            <p>
              <span className="text-[#6E5B52]">Total Payable:</span>{' '}
              <strong className="font-mono-num text-[#24140F]">₹{confirmedOrder.totalInr}</strong>
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              to="/track-order"
              className="px-5 py-2.5 rounded-lg bg-[#24140F] text-[#F8F3EA] text-sm font-semibold hover:bg-[#3B241B] transition-colors"
            >
              Track Live Order Progress
            </Link>
            <a
              href={`https://wa.me/${waClean}?text=${waMessage}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-[#D6A85F] text-[#24140F] text-sm font-semibold hover:bg-[#EFE6D8] transition-colors"
            >
              <MessageCircle className="w-4 h-4 text-[#9E6B24]" />
              WhatsApp Order Assistance
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <PageMeta
        title="Checkout & Online Ordering"
        description="Complete your food and coffee order at Ankush Bind Cafe with Cash on Delivery or verified online payment."
      />

      <div className="mb-8">
        <p className="text-xs font-semibold text-[#9E6B24] mb-1">Online Ordering</p>
        <h1 className="font-display text-4xl font-semibold text-[#24140F]">Bag &amp; Checkout</h1>
      </div>

      {items.length === 0 ? (
        <div className="bg-[#FDFBF7] border border-[#E6DCCE] rounded-xl p-12 text-center space-y-4">
          <h2 className="font-display text-2xl font-semibold text-[#24140F]">Your bag is currently empty</h2>
          <p className="text-sm text-[#6E5B52]">Add coffees, pizzas, or snacks from our menu before checking out.</p>
          <Link
            to="/menu"
            className="inline-block px-6 py-3 rounded-lg bg-[#24140F] text-[#F8F3EA] text-sm font-semibold hover:bg-[#3B241B]"
          >
            Explore Menu
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Customer Details & Payment Form */}
          <form onSubmit={handlePlaceOrder} className="lg:col-span-7 space-y-6">
            {!user && (
              <div className="bg-[#24140F] text-[#F8F3EA] rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-xl font-semibold text-[#D6A85F]">Sign in to complete your order</h2>
                  <p className="text-xs text-[#F8F3EA]/80 mt-1">
                    Signing in keeps your orders private and enables live order tracking.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void signInWithGoogle()}
                  className="px-4 py-2.5 rounded-lg bg-[#D6A85F] text-[#24140F] text-xs font-semibold hover:bg-[#c5964c] whitespace-nowrap"
                >
                  Continue with Google
                </button>
              </div>
            )}

            <div className="bg-[#FDFBF7] border border-[#E6DCCE] rounded-xl p-6 sm:p-8 space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl font-semibold text-[#24140F]">1. Order Fulfillment</h2>
                <div className="inline-flex p-1 rounded-lg bg-[#EFE6D8] border border-[#E6DCCE]">
                  {(['delivery', 'pickup'] as const).map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setOrderType(type)}
                      className={`px-3.5 py-1.5 rounded-md text-xs font-semibold capitalize transition-colors ${
                        orderType === type ? 'bg-[#24140F] text-[#F8F3EA]' : 'text-[#6E5B52]'
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#24140F] mb-1.5">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Enter your name"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F3EA] border border-[#E6DCCE] text-sm focus:outline-none focus:ring-2 focus:ring-[#D6A85F]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#24140F] mb-1.5">Mobile Number *</label>
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="+91 9876543210"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F3EA] border border-[#E6DCCE] text-sm focus:outline-none focus:ring-2 focus:ring-[#D6A85F]"
                  />
                </div>
              </div>

              {orderType === 'delivery' ? (
                <div>
                  <label className="block text-xs font-semibold text-[#24140F] mb-1.5">Delivery Address *</label>
                  <textarea
                    required
                    rows={3}
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder="House / Street / Landmark in Chhanbey or Mirzapur"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F3EA] border border-[#E6DCCE] text-sm focus:outline-none focus:ring-2 focus:ring-[#D6A85F]"
                  />
                </div>
              ) : (
                <div className="p-4 rounded-lg bg-[#F8F3EA] border border-[#E6DCCE] text-sm text-[#6E5B52]">
                  Pickup from <strong className="text-[#24140F]">{settings.address}</strong> ({settings.openingHours})
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#24140F] mb-1.5">
                  Special Kitchen Instructions (Optional)
                </label>
                <input
                  type="text"
                  value={specialInstructions}
                  onChange={(e) => setSpecialInstructions(e.target.value)}
                  placeholder="Less sugar, extra hot, no onion..."
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F3EA] border border-[#E6DCCE] text-sm focus:outline-none focus:ring-2 focus:ring-[#D6A85F]"
                />
              </div>
            </div>

            {/* Payment Method */}
            <div className="bg-[#FDFBF7] border border-[#E6DCCE] rounded-xl p-6 sm:p-8 space-y-5">
              <h2 className="font-display text-2xl font-semibold text-[#24140F]">2. Payment Method</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('cod')}
                  className={`p-4 rounded-xl border text-left transition-colors ${
                    paymentMethod === 'cod'
                      ? 'border-[#24140F] bg-[#F8F3EA]'
                      : 'border-[#E6DCCE] hover:border-[#D6A85F]'
                  }`}
                >
                  <div className="flex items-center gap-2 font-semibold text-sm text-[#24140F]">
                    <Truck className="w-4 h-4 text-[#9E6B24]" />
                    Cash on Delivery / Pickup
                  </div>
                  <p className="text-xs text-[#6E5B52] mt-1">
                    Pay in cash or UPI upon receiving your order.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('online')}
                  className={`p-4 rounded-xl border text-left transition-colors ${
                    paymentMethod === 'online'
                      ? 'border-[#24140F] bg-[#F8F3EA]'
                      : 'border-[#E6DCCE] hover:border-[#D6A85F]'
                  }`}
                >
                  <div className="flex items-center gap-2 font-semibold text-sm text-[#24140F]">
                    <CreditCard className="w-4 h-4 text-[#9E6B24]" />
                    Online UPI / Card (Razorpay)
                  </div>
                  <p className="text-xs text-[#6E5B52] mt-1">
                    {capabilities.razorpayConfigured
                      ? 'Encrypted gateway verification via Razorpay.'
                      : 'Requires server Razorpay API keys.'}
                  </p>
                </button>
              </div>

              {paymentMethod === 'online' && !capabilities.razorpayConfigured && (
                <div className="p-4 rounded-lg bg-[#EFE6D8] border border-[#D6A85F]/50 text-xs text-[#211A17] space-y-1">
                  <p className="font-semibold">Online Gateway Not Yet Configured</p>
                  <p className="text-[#6E5B52]">
                    To accept live UPI/Card payments, set <code className="font-mono-num">RAZORPAY_KEY_ID</code> and{' '}
                    <code className="font-mono-num">RAZORPAY_KEY_SECRET</code> in server environment variables. Until configured, please use Cash on Delivery.
                  </p>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || !user || (paymentMethod === 'online' && !capabilities.razorpayConfigured)}
                className="w-full py-3.5 rounded-lg bg-[#24140F] text-[#F8F3EA] text-sm font-semibold hover:bg-[#3B241B] disabled:opacity-50 transition-colors"
              >
                {submitting
                  ? 'Processing...'
                  : paymentMethod === 'cod'
                  ? `Place Order · ₹${finalTotalInr}`
                  : `Pay ₹${finalTotalInr} Securely`}
              </button>

              <p className="flex items-center justify-center gap-1.5 text-xs text-[#6E5B52]">
                <ShieldCheck className="w-4 h-4 text-[#9E6B24]" />
                Server-verified pricing &amp; secure Firestore persistence
              </p>
            </div>
          </form>

          {/* Order Summary Sidebar */}
          <aside className="lg:col-span-5 bg-[#FDFBF7] border border-[#E6DCCE] rounded-xl p-6 sm:p-8 space-y-6 lg:sticky lg:top-24">
            <h2 className="font-display text-2xl font-semibold text-[#24140F]">Order Summary</h2>

            <div className="space-y-4 max-h-80 overflow-y-auto pr-1">
              {items.map((item) => (
                <div key={item.productId} className="flex items-center justify-between gap-3 pb-3 border-b border-[#E6DCCE]/70">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[#211A17] truncate">{item.name}</p>
                    <p className="text-xs text-[#6E5B52] font-mono-num">₹{item.priceInr} each</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="inline-flex items-center border border-[#E6DCCE] rounded-md bg-[#F8F3EA]">
                      <button
                        type="button"
                        onClick={() => updateQty(item.productId, item.quantity - 1)}
                        className="p-1 text-[#24140F]"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="px-2 text-xs font-mono-num">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateQty(item.productId, item.quantity + 1)}
                        className="p-1 text-[#24140F]"
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                    <span className="font-mono-num text-sm font-semibold w-14 text-right">
                      ₹{item.priceInr * item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.productId)}
                      className="text-[#6E5B52] hover:text-rose-700 p-1"
                      aria-label={`Remove ${item.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Coupon Box */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[#24140F]">Have a Coupon Code?</label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="w-4 h-4 text-[#6E5B52] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="e.g. WELCOME10"
                    className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#F8F3EA] border border-[#E6DCCE] text-sm font-mono-num uppercase focus:outline-none focus:ring-2 focus:ring-[#D6A85F]"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleApplyCoupon}
                  className="px-4 py-2 rounded-lg bg-[#3B241B] text-[#F8F3EA] text-xs font-semibold hover:bg-[#24140F]"
                >
                  Apply
                </button>
              </div>
              {couponError && <p className="text-xs text-rose-700">{couponError}</p>}
              {appliedCoupon && (
                <p className="text-xs text-[#9E6B24] font-medium">
                  Applied {appliedCoupon.code} (-₹{discountInr})
                </p>
              )}
            </div>

            {/* Totals Breakdown */}
            <div className="pt-4 border-t border-[#E6DCCE] space-y-2.5 text-sm">
              <div className="flex justify-between text-[#6E5B52]">
                <span>Item Subtotal</span>
                <span className="font-mono-num text-[#211A17]">₹{cartSubtotal}</span>
              </div>
              {discountInr > 0 && (
                <div className="flex justify-between text-[#9E6B24]">
                  <span>Coupon Savings</span>
                  <span className="font-mono-num">-₹{discountInr}</span>
                </div>
              )}
              <div className="flex justify-between text-[#6E5B52]">
                <span>Delivery Fee ({orderType === 'pickup' ? 'Pickup' : 'Local'})</span>
                <span className="font-mono-num text-[#211A17]">
                  {deliveryChargeInr === 0 ? 'Free' : `₹${deliveryChargeInr}`}
                </span>
              </div>
              <div className="pt-3 border-t border-[#E6DCCE] flex justify-between text-base font-bold text-[#24140F]">
                <span>Total Payable</span>
                <span className="font-mono-num">₹{finalTotalInr}</span>
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
