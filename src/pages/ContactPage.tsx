import React, { useState } from 'react';
import { APIProvider, AdvancedMarker, InfoWindow, Map, Pin, useAdvancedMarkerRef } from '@vis.gl/react-google-maps';
import { Clock, Mail, MapPin, MessageCircle, Navigation, Phone } from 'lucide-react';
import { useStore } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { submitContactMessage } from '../services/firestoreService';
import { PageMeta } from '../components/PageMeta';

// Approximate center coordinates for Chhanbey, Mirzapur, Uttar Pradesh, India
const CAFE_COORDS = { lat: 25.146, lng: 82.438 };

function CafeLocationMarker({ address, businessName }: { address: string; businessName: string }) {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const [infoOpen, setInfoOpen] = useState(true);

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={CAFE_COORDS}
        onClick={() => setInfoOpen((prev) => !prev)}
        title={businessName}
      >
        <Pin background="#24140F" borderColor="#D6A85F" glyphColor="#D6A85F" scale={1.25} />
      </AdvancedMarker>
      {infoOpen && marker && (
        <InfoWindow anchor={marker} maxWidth={240} onCloseClick={() => setInfoOpen(false)}>
          <div className="p-1 text-[#211A17] space-y-1">
            <p className="font-semibold text-sm">{businessName}</p>
            <p className="text-xs text-[#6E5B52]">{address}</p>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

export function ContactPage() {
  const { settings } = useStore();
  const { showToast } = useToast();
  const mapsApiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  const waClean = settings.whatsappNumber.replace(/[^0-9]/g, '');
  const waHref = `https://wa.me/${waClean}?text=${encodeURIComponent(
    'Hello Ankush Bind Cafe, I would like to get in touch.'
  )}`;
  const directionsHref = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    settings.address
  )}`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.includes('@') || message.trim().length < 5) {
      showToast('Please complete all required fields.', 'error');
      return;
    }
    setSending(true);
    try {
      await submitContactMessage({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        subject: subject.trim() || 'Cafe Inquiry',
        message: message.trim(),
      });
      setName('');
      setEmail('');
      setPhone('');
      setSubject('');
      setMessage('');
      showToast('Message received. Our team will respond shortly.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not send message.', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      <PageMeta
        title="Contact & Location — Mirzapur"
        description="Visit Ankush Bind Cafe at Jodhipur, Chhanbey, Mirzapur. Call +91 6388915193, chat on WhatsApp, or send us a message."
      />

      <div className="border-b border-[#E6DCCE] pb-8 space-y-2">
        <p className="text-xs font-semibold text-[#9E6B24] tracking-wide">Get in Touch</p>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#24140F]">
          Visit &amp; Contact Us
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left: Direct Info + Interactive Map */}
        <div className="lg:col-span-6 space-y-6">
          <div className="bg-[#FDFBF7] border border-[#E6DCCE] rounded-xl p-6 sm:p-8 space-y-5">
            <h2 className="font-display text-2xl font-semibold text-[#24140F]">Cafe Details</h2>
            <div className="space-y-4 text-sm text-[#211A17]">
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-[#9E6B24] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Address</p>
                  <p className="text-[#6E5B52]">{settings.address}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="w-5 h-5 text-[#9E6B24] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Phone</p>
                  <a href={`tel:${settings.phone.replace(/\s+/g, '')}`} className="text-[#6E5B52] hover:text-[#24140F]">
                    {settings.phone}
                  </a>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Mail className="w-5 h-5 text-[#9E6B24] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Email</p>
                  <a href={`mailto:${settings.email}`} className="text-[#6E5B52] hover:text-[#24140F]">
                    {settings.email}
                  </a>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="w-5 h-5 text-[#9E6B24] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Opening Hours</p>
                  <p className="text-[#6E5B52]">{settings.openingHours}</p>
                </div>
              </div>
            </div>

            <div className="pt-2 flex flex-wrap gap-3">
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#24140F] text-[#F8F3EA] text-xs font-semibold hover:bg-[#3B241B]"
              >
                <MessageCircle className="w-4 h-4 text-[#D6A85F]" />
                WhatsApp Support
              </a>
              <a
                href={directionsHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-[#E6DCCE] bg-[#F8F3EA] text-[#24140F] text-xs font-semibold hover:bg-[#EFE6D8]"
              >
                <Navigation className="w-4 h-4 text-[#9E6B24]" />
                Open in Google Maps
              </a>
            </div>
          </div>

          {/* Interactive Google Map */}
          <div className="rounded-xl overflow-hidden border border-[#E6DCCE] bg-[#EFE6D8] h-[380px] w-full">
            {mapsApiKey ? (
              <APIProvider apiKey={mapsApiKey} language="en" region="IN">
                <Map
                  defaultCenter={CAFE_COORDS}
                  defaultZoom={13}
                  mapId="DEMO_MAP_ID"
                  gestureHandling="cooperative"
                  internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                  className="w-full h-full"
                >
                  <CafeLocationMarker address={settings.address} businessName={settings.businessName} />
                </Map>
              </APIProvider>
            ) : (
              <div className="h-full flex flex-col items-center justify-center p-6 text-center space-y-3">
                <MapPin className="w-8 h-8 text-[#9E6B24]" />
                <p className="font-display text-xl font-semibold text-[#24140F]">
                  {settings.address}
                </p>
                <a
                  href={directionsHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 rounded-lg bg-[#24140F] text-[#F8F3EA] text-xs font-semibold"
                >
                  View Location on Google Maps
                </a>
              </div>
            )}
          </div>
        </div>

        {/* Right: Contact Form */}
        <div className="lg:col-span-6 bg-[#FDFBF7] border border-[#E6DCCE] rounded-xl p-6 sm:p-8 space-y-6">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#24140F]">Send a Message</h2>
            <p className="text-xs text-[#6E5B52] mt-1">
              Questions about private group bookings, catering, or feedback? Write to us directly.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#24140F] mb-1.5">Your Name *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F3EA] border border-[#E6DCCE] text-sm focus:outline-none focus:ring-2 focus:ring-[#D6A85F]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#24140F] mb-1.5">Email Address *</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F3EA] border border-[#E6DCCE] text-sm focus:outline-none focus:ring-2 focus:ring-[#D6A85F]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#24140F] mb-1.5">Phone Number</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F3EA] border border-[#E6DCCE] text-sm focus:outline-none focus:ring-2 focus:ring-[#D6A85F]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#24140F] mb-1.5">Subject *</label>
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Event Inquiry, Feedback..."
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F3EA] border border-[#E6DCCE] text-sm focus:outline-none focus:ring-2 focus:ring-[#D6A85F]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#24140F] mb-1.5">Message *</label>
              <textarea
                rows={5}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="How can our cafe team help you?"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F3EA] border border-[#E6DCCE] text-sm focus:outline-none focus:ring-2 focus:ring-[#D6A85F]"
              />
            </div>

            <button
              type="submit"
              disabled={sending}
              className="w-full py-3.5 rounded-lg bg-[#24140F] text-[#F8F3EA] text-sm font-semibold hover:bg-[#3B241B] disabled:opacity-50"
            >
              {sending ? 'Sending...' : 'Send Message'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
