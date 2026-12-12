import { Link } from 'react-router-dom';
import { Mail, MapPin, Phone } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/CartContext';
import { BrandMark } from './BrandMark';

export function Footer() {
  const { settings } = useStore();
  const { isAdmin } = useAuth();

  return (
    <footer className="bg-[#24140F] text-[#F8F3EA] pt-14 pb-24 md:pb-12 border-t border-[#D6A85F]/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-[#F8F3EA]/10">
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <BrandMark className="w-8 h-8 shrink-0" light />
              <span className="font-display text-2xl font-semibold tracking-tight text-[#F8F3EA]">
                {settings.businessName}
              </span>
            </div>
            <p className="text-sm text-[#F8F3EA]/75 leading-relaxed max-w-xs">
              {settings.tagline || 'Every Sip. Every Bite. A Special Experience.'}
            </p>
            <p className="text-xs text-[#D6A85F]">{settings.openingHours}</p>
          </div>

          <div>
            <h3 className="font-display text-lg font-semibold text-[#D6A85F] mb-4">Explore</h3>
            <ul className="space-y-2.5 text-sm text-[#F8F3EA]/80">
              <li><Link to="/menu" className="hover:text-[#D6A85F] transition-colors">Full Menu</Link></li>
              <li><Link to="/offers" className="hover:text-[#D6A85F] transition-colors">Offers & Coupons</Link></li>
              <li><Link to="/book-table" className="hover:text-[#D6A85F] transition-colors">Book a Table</Link></li>
              <li><Link to="/track-order" className="hover:text-[#D6A85F] transition-colors">Track Order</Link></li>
              <li><Link to="/gallery" className="hover:text-[#D6A85F] transition-colors">Gallery</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="font-display text-lg font-semibold text-[#D6A85F] mb-4">Hospitality</h3>
            <ul className="space-y-2.5 text-sm text-[#F8F3EA]/80">
              <li><Link to="/about" className="hover:text-[#D6A85F] transition-colors">About Us</Link></li>
              <li><Link to="/reviews" className="hover:text-[#D6A85F] transition-colors">Guest Reviews</Link></li>
              <li><Link to="/contact" className="hover:text-[#D6A85F] transition-colors">Contact & Location</Link></li>
              <li><Link to="/account" className="hover:text-[#D6A85F] transition-colors">Customer Account</Link></li>
              <li>
                <Link to="/admin" className="hover:text-[#D6A85F] transition-colors">
                  {isAdmin ? 'Admin Dashboard' : 'Staff Admin Portal'}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-display text-lg font-semibold text-[#D6A85F] mb-4">Visit Us</h3>
            <ul className="space-y-3 text-sm text-[#F8F3EA]/80">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#D6A85F] shrink-0 mt-0.5" />
                <span>{settings.address}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-[#D6A85F] shrink-0" />
                <a href={`tel:${settings.phone.replace(/\s+/g, '')}`} className="hover:text-[#D6A85F] transition-colors">
                  {settings.phone}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[#D6A85F] shrink-0" />
                <a href={`mailto:${settings.email}`} className="hover:text-[#D6A85F] transition-colors break-all">
                  {settings.email}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#F8F3EA]/60">
          <p>© {new Date().getFullYear()} {settings.businessName}. All rights reserved.</p>
          <p>Jodhipur, Chhanbey, Mirzapur, Uttar Pradesh, India</p>
        </div>
      </div>
    </footer>
  );
}
