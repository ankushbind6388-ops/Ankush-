import { Link, useLocation } from 'react-router-dom';
import { CalendarDays, Coffee, Home, MessageCircle, ShoppingBag, User } from 'lucide-react';
import { useStore } from '../context/CartContext';

export function FloatingActions() {
  const { pathname } = useLocation();
  const { cartCount, setIsCartOpen, settings } = useStore();

  const whatsappClean = settings.whatsappNumber.replace(/[^0-9]/g, '');
  const defaultWaText = encodeURIComponent(
    `Hello Ankush Bind Cafe, I would like assistance with an order or reservation.`
  );

  return (
    <>
      {/* Floating WhatsApp Click-to-Chat Assistance */}
      <a
        href={`https://wa.me/${whatsappClean}?text=${defaultWaText}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with Ankush Bind Cafe on WhatsApp"
        className="fixed bottom-20 md:bottom-6 left-4 md:left-6 z-40 inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#24140F] text-[#F8F3EA] border border-[#D6A85F]/50 shadow-lg hover:bg-[#3B241B] transition-transform hover:-translate-y-0.5 text-xs font-medium"
      >
        <MessageCircle className="w-4 h-4 text-[#D6A85F]" />
        <span className="hidden sm:inline">WhatsApp Concierge</span>
      </a>

      {/* Compact Mobile Thumb Navigation Bar (strictly < 56px height) */}
      <nav
        aria-label="Mobile quick navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-14 bg-[#FDFBF7]/95 backdrop-blur-md border-t border-[#E6DCCE] grid grid-cols-5 items-center text-[11px] font-medium text-[#6E5B52]"
      >
        <Link
          to="/"
          className={`flex flex-col items-center justify-center gap-0.5 h-full ${pathname === '/' ? 'text-[#24140F] font-semibold' : ''}`}
        >
          <Home className="w-4 h-4" />
          <span>Home</span>
        </Link>
        <Link
          to="/menu"
          className={`flex flex-col items-center justify-center gap-0.5 h-full ${pathname === '/menu' ? 'text-[#24140F] font-semibold' : ''}`}
        >
          <Coffee className="w-4 h-4" />
          <span>Menu</span>
        </Link>
        <button
          type="button"
          onClick={() => setIsCartOpen(true)}
          className="flex flex-col items-center justify-center gap-0.5 h-full text-[#24140F]"
        >
          <ShoppingBag className="w-4 h-4 text-[#D6A85F]" />
          <span>Bag ({cartCount})</span>
        </button>
        <Link
          to="/book-table"
          className={`flex flex-col items-center justify-center gap-0.5 h-full ${pathname === '/book-table' ? 'text-[#24140F] font-semibold' : ''}`}
        >
          <CalendarDays className="w-4 h-4" />
          <span>Book</span>
        </Link>
        <Link
          to="/account"
          className={`flex flex-col items-center justify-center gap-0.5 h-full ${pathname === '/account' ? 'text-[#24140F] font-semibold' : ''}`}
        >
          <User className="w-4 h-4" />
          <span>Account</span>
        </Link>
      </nav>
    </>
  );
}
