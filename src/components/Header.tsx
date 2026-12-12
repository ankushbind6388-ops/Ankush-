import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/CartContext';
import { BrandMark } from './BrandMark';

const NAV_LINKS = [
  { to: '/menu', label: 'Menu' },
  { to: '/book-table', label: 'Book Table' },
  { to: '/track-order', label: 'Track Order' },
  { to: '/gallery', label: 'Gallery' },
  { to: '/contact', label: 'Contact' },
];

export function Header() {
  const { pathname } = useLocation();
  const { cartCount, setIsCartOpen, settings } = useStore();
  const { user, isAdmin } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <>
      {settings.promoBannerActive && settings.promoBannerText && (
        <div className="bg-[#24140F] text-[#F8F3EA] text-xs py-2 px-4 text-center border-b border-[#D6A85F]/20">
          <Link to="/offers" className="hover:text-[#D6A85F] transition-colors">
            {settings.promoBannerText}
          </Link>
        </div>
      )}

      <header className="sticky top-0 z-40 bg-[#F8F3EA]/95 backdrop-blur-md border-b border-[#E6DCCE]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Title (Single line, zero attached subtitle tags) */}
          <Link
            to="/"
            className="flex items-center gap-2.5 text-[#24140F] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D6A85F] rounded"
          >
            <BrandMark className="w-7 h-7 shrink-0" />
            <span className="font-display text-xl sm:text-2xl font-semibold tracking-tight">
              Ankush Bind Cafe
            </span>
          </Link>

          {/* Zone 2: 5 concise single-line text nav links */}
          <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#6E5B52]" aria-label="Primary">
            {NAV_LINKS.map((item) => {
              const active = pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`relative py-1 whitespace-nowrap shrink-0 transition-colors hover:text-[#24140F] ${
                    active ? 'text-[#24140F] font-semibold' : ''
                  }`}
                >
                  {item.label}
                  <span
                    className={`absolute left-0 right-0 -bottom-0.5 h-[1.5px] bg-[#D6A85F] transition-transform duration-200 origin-left ${
                      active ? 'scale-x-100' : 'scale-x-0'
                    }`}
                  />
                </Link>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action (Bag) + mobile menu toggle */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setIsCartOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#24140F] text-[#F8F3EA] text-sm font-medium hover:bg-[#3B241B] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D6A85F]"
              aria-label={`Open shopping bag with ${cartCount} items`}
            >
              <ShoppingBag className="w-4 h-4 text-[#D6A85F]" />
              <span>Bag</span>
              <span className="font-mono-num text-xs text-[#D6A85F]">({cartCount})</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="lg:hidden p-2 rounded-lg text-[#24140F] hover:bg-[#EFE6D8] transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="lg:hidden bg-[#FDFBF7] border-b border-[#E6DCCE] px-4 py-4 space-y-1">
            {[
              { to: '/', label: 'Home' },
              ...NAV_LINKS,
              { to: '/offers', label: 'Offers & Coupons' },
              { to: '/reviews', label: 'Guest Reviews' },
              { to: '/about', label: 'Our Story' },
              { to: '/account', label: user ? 'My Account' : 'Sign In / Account' },
              ...(isAdmin ? [{ to: '/admin', label: 'Admin Dashboard' }] : []),
            ].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={`block px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  pathname === item.to
                    ? 'bg-[#24140F] text-[#F8F3EA]'
                    : 'text-[#211A17] hover:bg-[#EFE6D8]'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </div>
        )}
      </header>
    </>
  );
}
