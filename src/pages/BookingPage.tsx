import React, { useEffect, useState } from 'react';
import { CalendarDays, CheckCircle2, Clock, MessageCircle, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import {
  checkBookingSlotAvailability,
  createTableBookingTransactional,
} from '../services/firestoreService';
import { Booking } from '../types/cafe';
import { PageMeta } from '../components/PageMeta';

const TIME_SLOTS = [
  '10:00 AM',
  '11:30 AM',
  '1:00 PM',
  '2:30 PM',
  '4:30 PM',
  '6:00 PM',
  '7:30 PM',
  '9:00 PM',
];

export function BookingPage() {
  const { user, profile, signInWithGoogle } = useAuth();
  const { settings } = useStore();
  const { showToast } = useToast();

  const todayStr = new Date().toISOString().slice(0, 10);
  const [customerName, setCustomerName] = useState(profile?.displayName || '');
  const [customerPhone, setCustomerPhone] = useState(profile?.phone || '');
  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [bookingDate, setBookingDate] = useState(todayStr);
  const [bookingTime, setBookingTime] = useState('7:30 PM');
  const [guestCount, setGuestCount] = useState(2);
  const [specialRequests, setSpecialRequests] = useState('');

  const [checkingSlot, setCheckingSlot] = useState(false);
  const [slotStatus, setSlotStatus] = useState<{ available: boolean; remaining: number } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);

  useEffect(() => {
    if (profile) {
      setCustomerName((prev) => prev || profile.displayName || '');
      setCustomerPhone((prev) => prev || profile.phone || '');
    }
    if (user?.email) {
      setCustomerEmail((prev) => prev || user.email || '');
    }
  }, [profile, user]);

  useEffect(() => {
    let active = true;
    setCheckingSlot(true);
    checkBookingSlotAvailability(bookingDate, bookingTime, settings.maxTablesPerSlot)
      .then((res) => {
        if (active) setSlotStatus({ available: res.available, remaining: res.remaining });
      })
      .catch(() => {
        if (active) setSlotStatus(null);
      })
      .finally(() => {
        if (active) setCheckingSlot(false);
      });
    return () => {
      active = false;
    };
  }, [bookingDate, bookingTime, settings.maxTablesPerSlot]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !user.emailVerified) {
      showToast('Please sign in with a verified account to reserve a table.', 'error');
      return;
    }
    if (!customerName.trim() || customerPhone.trim().length < 10 || !customerEmail.includes('@')) {
      showToast('Please fill in valid name, phone number, and email.', 'error');
      return;
    }
    if (slotStatus && !slotStatus.available) {
      showToast('This slot is full. Please choose another date or time.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const booking = await createTableBookingTransactional(
        {
          userId: user.uid,
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          customerEmail: customerEmail.trim(),
          bookingDate,
          bookingTime,
          guestCount,
          specialRequests: specialRequests.trim() || undefined,
        },
        settings.maxTablesPerSlot
      );
      setConfirmedBooking(booking);
      showToast(`Reservation ${booking.bookingCode} requested!`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not complete reservation.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedBooking) {
    const waClean = settings.whatsappNumber.replace(/[^0-9]/g, '');
    const waText = encodeURIComponent(
      `Hello Ankush Bind Cafe! I requested a table reservation:\nBooking ID: ${confirmedBooking.bookingCode}\nName: ${confirmedBooking.customerName}\nDate: ${confirmedBooking.bookingDate}\nTime: ${confirmedBooking.bookingTime}\nGuests: ${confirmedBooking.guestCount}\nPhone: ${confirmedBooking.customerPhone}`
    );

    return (
      <div className="max-w-2xl mx-auto px-4 py-16">
        <PageMeta title="Reservation Requested" description="Your table reservation request at Ankush Bind Cafe." />
        <div className="bg-[#FDFBF7] border border-[#E6DCCE] rounded-xl p-8 space-y-6">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-8 h-8 text-[#D6A85F] shrink-0" />
            <div>
              <p className="text-xs font-semibold text-[#9E6B24]">Availability Verified · Pending Cafe Approval</p>
              <h1 className="font-display text-3xl font-semibold text-[#24140F]">
                Booking #{confirmedBooking.bookingCode}
              </h1>
            </div>
          </div>

          <div className="p-5 rounded-lg bg-[#F8F3EA] border border-[#E6DCCE] text-sm space-y-2">
            <p><span className="text-[#6E5B52]">Guest:</span> <strong>{confirmedBooking.customerName}</strong></p>
            <p><span className="text-[#6E5B52]">Date &amp; Time:</span> <strong>{confirmedBooking.bookingDate} · {confirmedBooking.bookingTime}</strong></p>
            <p><span className="text-[#6E5B52]">Party Size:</span> <strong>{confirmedBooking.guestCount} Guests</strong></p>
            <p><span className="text-[#6E5B52]">Status:</span> <strong className="text-[#9E6B24]">Pending Confirmation</strong></p>
          </div>

          <p className="text-xs text-[#6E5B52]">
            Our cafe host will review and confirm your table shortly. You can view live approval status anytime in your Account page.
          </p>

          <div className="flex flex-wrap gap-3">
            <a
              href={`https://wa.me/${waClean}?text=${waText}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#24140F] text-[#F8F3EA] text-sm font-semibold hover:bg-[#3B241B]"
            >
              <MessageCircle className="w-4 h-4 text-[#D6A85F]" />
              Confirm via WhatsApp
            </a>
            <button
              type="button"
              onClick={() => setConfirmedBooking(null)}
              className="px-5 py-2.5 rounded-lg border border-[#E6DCCE] text-sm font-semibold text-[#24140F] hover:bg-[#EFE6D8]"
            >
              Book Another Table
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <PageMeta
        title="Book a Table — Table Reservations"
        description="Reserve a table at Ankush Bind Cafe in Jodhipur, Chhanbey, Mirzapur with live slot availability verification."
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-5 space-y-6">
          <div className="space-y-3">
            <p className="text-xs font-semibold text-[#9E6B24] tracking-wide">Table Reservations</p>
            <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#24140F]">
              Reserve Your Table
            </h1>
            <p className="text-sm sm:text-base text-[#6E5B52] leading-relaxed">
              Plan an unhurried coffee meet, family dinner, or celebration. Slot availability is checked in real time before your reservation is logged.
            </p>
          </div>

          <div className="bg-[#24140F] text-[#F8F3EA] rounded-xl p-6 space-y-4">
            <h2 className="font-display text-2xl font-semibold text-[#D6A85F]">Dining Details</h2>
            <div className="space-y-3 text-sm text-[#F8F3EA]/85">
              <p className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-[#D6A85F] shrink-0" />
                <span>{settings.openingHours}</span>
              </p>
              <p className="flex items-center gap-2.5">
                <Users className="w-4 h-4 text-[#D6A85F] shrink-0" />
                <span>Accommodates 1–20 guests per booking</span>
              </p>
              <p className="flex items-center gap-2.5">
                <CalendarDays className="w-4 h-4 text-[#D6A85F] shrink-0" />
                <span>Bookings require host approval after slot verification</span>
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-[#FDFBF7] border border-[#E6DCCE] rounded-xl p-6 sm:p-8 space-y-6">
          {!user && (
            <div className="p-4 rounded-lg bg-[#24140F] text-[#F8F3EA] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs text-[#F8F3EA]/90">
                Sign in with Google or Email to submit and track your reservation status.
              </p>
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="px-4 py-2 rounded-lg bg-[#D6A85F] text-[#24140F] text-xs font-semibold hover:bg-[#c5964c] whitespace-nowrap"
              >
                Sign In with Google
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#24140F] mb-1.5">Full Name *</label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Guest full name"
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#24140F] mb-1.5">Email Address *</label>
                <input
                  type="email"
                  required
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F3EA] border border-[#E6DCCE] text-sm focus:outline-none focus:ring-2 focus:ring-[#D6A85F]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#24140F] mb-1.5">Number of Guests *</label>
                <select
                  value={guestCount}
                  onChange={(e) => setGuestCount(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F3EA] border border-[#E6DCCE] text-sm focus:outline-none focus:ring-2 focus:ring-[#D6A85F]"
                >
                  {[1, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20].map((n) => (
                    <option key={n} value={n}>
                      {n} {n === 1 ? 'Guest' : 'Guests'}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#24140F] mb-1.5">Booking Date *</label>
                <input
                  type="date"
                  required
                  min={todayStr}
                  value={bookingDate}
                  onChange={(e) => setBookingDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F3EA] border border-[#E6DCCE] text-sm focus:outline-none focus:ring-2 focus:ring-[#D6A85F]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#24140F] mb-1.5">Preferred Time *</label>
                <select
                  value={bookingTime}
                  onChange={(e) => setBookingTime(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F3EA] border border-[#E6DCCE] text-sm focus:outline-none focus:ring-2 focus:ring-[#D6A85F]"
                >
                  {TIME_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Live Availability Indicator */}
            <div className="p-3.5 rounded-lg bg-[#F8F3EA] border border-[#E6DCCE] text-xs flex items-center justify-between">
              <span className="text-[#6E5B52]">Live Slot Availability Check:</span>
              {checkingSlot ? (
                <span className="text-[#6E5B52]">Checking tables...</span>
              ) : slotStatus ? (
                slotStatus.available ? (
                  <span className="font-semibold text-[#24140F]">
                    Available ({slotStatus.remaining} table{slotStatus.remaining === 1 ? '' : 's'} remaining)
                  </span>
                ) : (
                  <span className="font-semibold text-rose-700">Slot Fully Booked</span>
                )
              ) : (
                <span className="text-[#6E5B52]">Verified on submission</span>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#24140F] mb-1.5">
                Special Requests (Optional)
              </label>
              <textarea
                rows={3}
                value={specialRequests}
                onChange={(e) => setSpecialRequests(e.target.value)}
                placeholder="Window seating, birthday arrangement, dietary preferences..."
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F3EA] border border-[#E6DCCE] text-sm focus:outline-none focus:ring-2 focus:ring-[#D6A85F]"
              />
            </div>

            <button
              type="submit"
              disabled={submitting || !user || (slotStatus !== null && !slotStatus.available)}
              className="w-full py-3.5 rounded-lg bg-[#24140F] text-[#F8F3EA] text-sm font-semibold hover:bg-[#3B241B] disabled:opacity-50 transition-colors"
            >
              {submitting ? 'Verifying & Reserving...' : 'Request Table Reservation'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
