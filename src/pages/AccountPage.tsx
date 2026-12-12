import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, LogOut, ShieldCheck, ShoppingBag, User as UserIcon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import {
  fetchUserBookings,
  fetchUserOrders,
  updateUserProfileRecord,
} from '../services/firestoreService';
import { Booking, Order } from '../types/cafe';
import { PageMeta } from '../components/PageMeta';

export function AccountPage() {
  const {
    user,
    profile,
    authReady,
    isAdmin,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    resetPassword,
    logout,
    refreshProfile,
  } = useAuth();
  const { wishlistIds, products } = useStore();
  const { showToast } = useToast();

  const [authTab, setAuthTab] = useState<'signin' | 'signup' | 'forgot'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [emailProviderHint, setEmailProviderHint] = useState(false);

  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [orders, setOrders] = useState<Order[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);

  useEffect(() => {
    if (profile) {
      setEditName(profile.displayName || '');
      setEditPhone(profile.phone || '');
      setEditAddress(profile.defaultAddress || '');
    }
  }, [profile]);

  useEffect(() => {
    if (!user || !user.emailVerified) return;
    void fetchUserOrders(user.uid).then(setOrders).catch(() => {});
    void fetchUserBookings(user.uid).then(setBookings).catch(() => {});
  }, [user]);

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthBusy(true);
    setEmailProviderHint(false);
    try {
      if (authTab === 'signin') {
        await signInWithEmail(email, password);
        showToast('Signed in successfully.', 'success');
      } else if (authTab === 'signup') {
        await signUpWithEmail(name, email, password);
        showToast('Account created! Please check your email to verify your address.', 'success');
      } else {
        await resetPassword(email);
        showToast('Password reset link sent to your email.', 'success');
        setAuthTab('signin');
      }
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/operation-not-allowed') {
        setEmailProviderHint(true);
        showToast('Email/Password sign-in is not yet enabled in Firebase Console. Use Google Sign-In below.', 'info');
      } else {
        showToast(err instanceof Error ? err.message : 'Authentication failed.', 'error');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !user.emailVerified) return;
    setSavingProfile(true);
    try {
      await updateUserProfileRecord(user.uid, {
        displayName: editName.trim() || 'Cafe Guest',
        phone: editPhone.trim(),
        defaultAddress: editAddress.trim(),
      });
      await refreshProfile();
      showToast('Profile saved.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to save profile.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  if (!authReady) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 space-y-4">
        <div className="h-10 w-48 bg-[#EFE6D8] rounded animate-pulse" />
        <div className="h-64 bg-[#EFE6D8] rounded-xl animate-pulse" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-14">
        <PageMeta title="Sign In & Account" description="Sign in or create a customer account at Ankush Bind Cafe." />
        <div className="bg-[#FDFBF7] border border-[#E6DCCE] rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="text-center space-y-2">
            <h1 className="font-display text-3xl font-semibold text-[#24140F]">Customer Account</h1>
            <p className="text-xs text-[#6E5B52]">
              Sign in to place orders, track deliveries, and manage your table bookings.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void signInWithGoogle().catch((e) => showToast(e.message, 'error'))}
            className="w-full py-3 rounded-lg bg-[#24140F] text-[#F8F3EA] text-sm font-semibold hover:bg-[#3B241B] transition-colors"
          >
            Continue with Google
          </button>

          <div className="relative text-center">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[#E6DCCE]" />
            </div>
            <span className="relative bg-[#FDFBF7] px-3 text-xs text-[#6E5B52]">or use email</span>
          </div>

          <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#EFE6D8] text-xs font-semibold">
            {(['signin', 'signup', 'forgot'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setAuthTab(tab)}
                className={`py-2 rounded-md transition-colors ${
                  authTab === tab ? 'bg-[#FDFBF7] text-[#24140F]' : 'text-[#6E5B52]'
                }`}
              >
                {tab === 'signin' ? 'Login' : tab === 'signup' ? 'Sign Up' : 'Reset'}
              </button>
            ))}
          </div>

          {emailProviderHint && (
            <div className="p-3.5 rounded-lg bg-[#EFE6D8] border border-[#D6A85F]/50 text-xs text-[#211A17] space-y-1">
              <p className="font-semibold">Enable Email/Password in Firebase Console</p>
              <p className="text-[#6E5B52]">
                In Firebase Console → Authentication → Sign-in method, enable <strong>Email/Password</strong> to activate email signup and password reset. Google Sign-In works immediately.
              </p>
            </div>
          )}

          <form onSubmit={handleEmailAuth} className="space-y-4">
            {authTab === 'signup' && (
              <div>
                <label className="block text-xs font-semibold text-[#24140F] mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F3EA] border border-[#E6DCCE] text-sm"
                />
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold text-[#24140F] mb-1">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F3EA] border border-[#E6DCCE] text-sm"
              />
            </div>
            {authTab !== 'forgot' && (
              <div>
                <label className="block text-xs font-semibold text-[#24140F] mb-1">Password</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F3EA] border border-[#E6DCCE] text-sm"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={authBusy}
              className="w-full py-2.5 rounded-lg border border-[#24140F] text-[#24140F] text-sm font-semibold hover:bg-[#EFE6D8] disabled:opacity-50"
            >
              {authBusy
                ? 'Please wait...'
                : authTab === 'signin'
                ? 'Login with Email'
                : authTab === 'signup'
                ? 'Create Account'
                : 'Send Reset Email'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const wishlistProducts = products.filter((p) => wishlistIds.includes(p.id));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <PageMeta title="My Account" description="Manage your profile, orders, and table bookings at Ankush Bind Cafe." />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E6DCCE] pb-6">
        <div>
          <p className="text-xs font-semibold text-[#9E6B24]">Welcome back</p>
          <h1 className="font-display text-4xl font-semibold text-[#24140F]">
            {profile?.displayName || user.displayName || 'Cafe Member'}
          </h1>
          <p className="text-xs text-[#6E5B52] mt-1">{user.email}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {isAdmin && (
            <Link
              to="/admin"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#D6A85F] text-[#24140F] text-xs font-semibold hover:bg-[#c5964c]"
            >
              <ShieldCheck className="w-4 h-4" />
              Open Admin Dashboard
            </Link>
          )}
          <button
            type="button"
            onClick={() => void logout()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#E6DCCE] bg-[#FDFBF7] text-xs font-semibold text-[#24140F] hover:bg-[#EFE6D8]"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </div>

      {!user.emailVerified && (
        <div className="p-4 rounded-xl bg-[#EFE6D8] border border-[#D6A85F] text-sm text-[#24140F]">
          Please verify your email address via the verification link sent to <strong>{user.email}</strong> before placing orders or saving profile details.
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Profile Form */}
        <form
          onSubmit={handleSaveProfile}
          className="lg:col-span-5 bg-[#FDFBF7] border border-[#E6DCCE] rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center gap-2 text-[#24140F]">
            <UserIcon className="w-5 h-5 text-[#9E6B24]" />
            <h2 className="font-display text-2xl font-semibold">Saved Profile</h2>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#24140F] mb-1">Display Name</label>
            <input
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg bg-[#F8F3EA] border border-[#E6DCCE] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#24140F] mb-1">Phone Number</label>
            <input
              type="tel"
              value={editPhone}
              onChange={(e) => setEditPhone(e.target.value)}
              placeholder="+91 ..."
              className="w-full px-3.5 py-2 rounded-lg bg-[#F8F3EA] border border-[#E6DCCE] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#24140F] mb-1">Default Delivery Address</label>
            <textarea
              rows={3}
              value={editAddress}
              onChange={(e) => setEditAddress(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg bg-[#F8F3EA] border border-[#E6DCCE] text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={savingProfile || !user.emailVerified}
            className="w-full py-2.5 rounded-lg bg-[#24140F] text-[#F8F3EA] text-xs font-semibold hover:bg-[#3B241B] disabled:opacity-50"
          >
            {savingProfile ? 'Saving...' : 'Save Profile'}
          </button>
        </form>

        {/* Order & Booking History */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-[#FDFBF7] border border-[#E6DCCE] rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-[#9E6B24]" />
                <h2 className="font-display text-2xl font-semibold text-[#24140F]">Recent Orders</h2>
              </div>
              <Link to="/track-order" className="text-xs font-semibold text-[#9E6B24] hover:underline">
                Track Live
              </Link>
            </div>
            {orders.length === 0 ? (
              <p className="text-sm text-[#6E5B52]">No orders placed yet.</p>
            ) : (
              <div className="space-y-3">
                {orders.slice(0, 5).map((ord) => (
                  <div
                    key={ord.id}
                    className="p-3.5 rounded-lg bg-[#F8F3EA] border border-[#E6DCCE] flex items-center justify-between text-sm"
                  >
                    <div>
                      <p className="font-mono-num text-xs font-semibold text-[#24140F]">#{ord.orderNumber}</p>
                      <p className="text-xs text-[#6E5B52] capitalize">Status: {ord.orderStatus}</p>
                    </div>
                    <span className="font-mono-num font-semibold text-[#24140F]">₹{ord.totalInr}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-[#FDFBF7] border border-[#E6DCCE] rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CalendarDays className="w-5 h-5 text-[#9E6B24]" />
                <h2 className="font-display text-2xl font-semibold text-[#24140F]">Table Reservations</h2>
              </div>
              <Link to="/book-table" className="text-xs font-semibold text-[#9E6B24] hover:underline">
                Book Table
              </Link>
            </div>
            {bookings.length === 0 ? (
              <p className="text-sm text-[#6E5B52]">No reservations requested yet.</p>
            ) : (
              <div className="space-y-3">
                {bookings.slice(0, 5).map((bkg) => (
                  <div
                    key={bkg.id}
                    className="p-3.5 rounded-lg bg-[#F8F3EA] border border-[#E6DCCE] flex items-center justify-between text-sm"
                  >
                    <div>
                      <p className="font-mono-num text-xs font-semibold text-[#24140F]">
                        #{bkg.bookingCode} · {bkg.bookingDate} ({bkg.bookingTime})
                      </p>
                      <p className="text-xs text-[#6E5B52]">{bkg.guestCount} Guests</p>
                    </div>
                    <span className="text-xs font-semibold capitalize text-[#9E6B24]">{bkg.status}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {wishlistProducts.length > 0 && (
            <div className="bg-[#FDFBF7] border border-[#E6DCCE] rounded-xl p-6 space-y-3">
              <h2 className="font-display text-2xl font-semibold text-[#24140F]">Saved Wishlist</h2>
              <div className="flex flex-wrap gap-2">
                {wishlistProducts.map((p) => (
                  <Link
                    key={p.id}
                    to="/menu"
                    className="px-3 py-1.5 rounded-lg bg-[#F8F3EA] border border-[#E6DCCE] text-xs font-medium text-[#24140F] hover:border-[#D6A85F]"
                  >
                    {p.name} · ₹{p.priceInr}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
