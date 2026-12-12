import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight, Clock, MapPin, Star } from 'lucide-react';
import { GENERATED_IMAGES, SAMPLE_REVIEWS } from '../data/sampleCatalog';
import { fetchApprovedReviews } from '../services/firestoreService';
import { useStore } from '../context/CartContext';
import { PageMeta } from '../components/PageMeta';
import { ProductCard } from '../components/ProductCard';
import { Review } from '../types/cafe';

export function HomePage() {
  const { products, coupons, gallery, settings, usingSampleMenu } = useStore();
  const [reviews, setReviews] = useState<Review[]>(SAMPLE_REVIEWS);
  const [sliderIndex, setSliderIndex] = useState(0);

  useEffect(() => {
    fetchApprovedReviews()
      .then((live) => {
        if (live.length > 0) setReviews(live);
      })
      .catch(() => {
        // Fallback to sample reviews when offline or empty
      });
  }, []);

  const featuredDishes = products.filter((p) => p.isBestseller || p.isNew).slice(0, 6);
  const beverages = products.filter((p) => ['Hot Coffee', 'Cold Coffee', 'Tea', 'Shakes'].includes(p.category)).slice(0, 3);
  const activeCoupons = coupons.filter((c) => c.isActive).slice(0, 2);

  const visibleFeatured = featuredDishes.slice(sliderIndex, sliderIndex + 3);
  const displayFeatured =
    visibleFeatured.length === 3
      ? visibleFeatured
      : featuredDishes.slice(0, 3);

  return (
    <div>
      <PageMeta
        title="Specialty Coffee & Artisan Dining in Mirzapur"
        description="Welcome to Ankush Bind Cafe in Jodhipur, Chhanbey, Mirzapur. Order handcrafted coffee, sourdough pizza, and gourmet plates online or reserve a table."
      />

      {/* Full-Screen Editorial Hero */}
      <section className="relative min-h-[84vh] flex items-center bg-[#24140F] overflow-hidden">
        <img
          src={GENERATED_IMAGES.heroInterior}
          alt="Warm luxury interior of Ankush Bind Cafe with espresso counter and brass lighting"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-75"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#24140F]/95 via-[#24140F]/75 to-[#24140F]/35" />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 w-full">
          <div className="max-w-2xl space-y-6">
            <p className="text-xs sm:text-sm tracking-[0.2em] text-[#D6A85F] font-medium">
              Jodhipur · Chhanbey · Mirzapur
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold text-[#F8F3EA] leading-[1.08]">
              Welcome to Ankush Bind Cafe
            </h1>
            <p className="text-base sm:text-xl text-[#F8F3EA]/85 leading-relaxed max-w-xl">
              Every Sip. Every Bite. A Special Experience.
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-3.5">
              <Link
                to="/menu"
                className="px-6 py-3.5 rounded-lg bg-[#D6A85F] text-[#24140F] text-sm font-semibold hover:bg-[#c5964c] transition-colors whitespace-nowrap"
              >
                Explore Menu
              </Link>
              <Link
                to="/checkout"
                className="px-6 py-3.5 rounded-lg bg-[#F8F3EA] text-[#24140F] text-sm font-semibold hover:bg-[#EFE6D8] transition-colors whitespace-nowrap"
              >
                Order Now
              </Link>
              <Link
                to="/book-table"
                className="px-6 py-3.5 rounded-lg border border-[#F8F3EA]/40 text-[#F8F3EA] text-sm font-medium hover:bg-[#F8F3EA]/10 transition-colors whitespace-nowrap"
              >
                Book a Table
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Dishes Slider */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs text-[#9E6B24] font-semibold tracking-wide mb-2">
              Today&apos;s Curated Selection
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#24140F]">
              Signature Kitchen &amp; Roastery Highlights
            </h2>
            {usingSampleMenu && (
              <p className="text-xs text-[#6E5B52] mt-2">
                Displaying initial sample menu items. Cafe administrators can customize items and prices in the Admin Dashboard.
              </p>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSliderIndex((prev) => Math.max(0, prev - 1))}
              disabled={sliderIndex === 0}
              aria-label="Previous featured dishes"
              className="p-2.5 rounded-lg border border-[#E6DCCE] bg-[#FDFBF7] text-[#24140F] disabled:opacity-40 hover:bg-[#EFE6D8] transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() =>
                setSliderIndex((prev) => (prev + 3 < featuredDishes.length ? prev + 1 : 0))
              }
              aria-label="Next featured dishes"
              className="p-2.5 rounded-lg border border-[#E6DCCE] bg-[#FDFBF7] text-[#24140F] hover:bg-[#EFE6D8] transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <Link
              to="/menu"
              className="ml-2 inline-flex items-center gap-1.5 text-sm font-semibold text-[#24140F] hover:text-[#9E6B24] transition-colors whitespace-nowrap"
            >
              View Full Menu <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {displayFeatured.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* Popular Beverages + Special Offers Split */}
      <section className="bg-[#EFE6D8]/60 border-y border-[#E6DCCE] py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-xs text-[#9E6B24] font-semibold tracking-wide mb-2">
                Handcrafted Pourings
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#24140F]">
                Popular Coffee &amp; Tea Selections
              </h2>
            </div>
            <Link
              to="/menu?category=Hot+Coffee"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#24140F] hover:text-[#9E6B24]"
            >
              Explore Beverages <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {beverages.map((bev) => (
              <ProductCard key={bev.id} product={bev} />
            ))}
          </div>

          {activeCoupons.length > 0 && (
            <div className="pt-6 border-t border-[#E6DCCE] grid grid-cols-1 lg:grid-cols-2 gap-6">
              {activeCoupons.map((coupon) => (
                <div
                  key={coupon.code}
                  className="bg-[#24140F] text-[#F8F3EA] rounded-xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6"
                >
                  <div className="space-y-2">
                    <p className="text-xs text-[#D6A85F] font-medium">
                      Special Offer · Min order ₹{coupon.minOrderInr}
                    </p>
                    <h3 className="font-display text-2xl font-semibold">{coupon.title}</h3>
                    <p className="text-sm text-[#F8F3EA]/75">{coupon.description}</p>
                  </div>
                  <div className="shrink-0 flex flex-col items-start sm:items-end gap-2">
                    <span className="font-mono-num text-sm font-semibold tracking-wider px-3.5 py-2 rounded-lg bg-[#3B241B] border border-[#D6A85F]/40 text-[#D6A85F]">
                      {coupon.code}
                    </span>
                    <Link
                      to="/offers"
                      className="text-xs text-[#F8F3EA]/80 hover:text-[#D6A85F] underline underline-offset-4"
                    >
                      View All Offers
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Why Choose Us & Hospitality Standards */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
        <div className="max-w-2xl mb-10">
          <p className="text-xs text-[#9E6B24] font-semibold tracking-wide mb-2">
            Our Hospitality Standard
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#24140F]">
            Crafted With Care in Chhanbey, Mirzapur
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="bg-[#FDFBF7] border border-[#E6DCCE] rounded-xl p-7 space-y-3">
            <p className="font-mono-num text-xs text-[#9E6B24] font-semibold">01. Specialty Roasting</p>
            <h3 className="font-display text-2xl font-semibold text-[#24140F]">Freshly Pulled Espresso</h3>
            <p className="text-sm text-[#6E5B52] leading-relaxed">
              Every espresso, latte, and cold roast is brewed to order using calibrated extraction for balanced body and aroma.
            </p>
          </div>
          <div className="bg-[#FDFBF7] border border-[#E6DCCE] rounded-xl p-7 space-y-3">
            <p className="font-mono-num text-xs text-[#9E6B24] font-semibold">02. Made-to-Order Kitchen</p>
            <h3 className="font-display text-2xl font-semibold text-[#24140F]">Warm Artisan Plates</h3>
            <p className="text-sm text-[#6E5B52] leading-relaxed">
              From hand-stretched pizzas and toasted brioche burgers to comforting pastas and desserts prepared fresh upon order.
            </p>
          </div>
          <div className="bg-[#FDFBF7] border border-[#E6DCCE] rounded-xl p-7 space-y-3">
            <p className="font-mono-num text-xs text-[#9E6B24] font-semibold">03. Seamless Ordering</p>
            <h3 className="font-display text-2xl font-semibold text-[#24140F]">Dine-In, Pickup &amp; Delivery</h3>
            <p className="text-sm text-[#6E5B52] leading-relaxed">
              Reserve tables with live slot checks, track order preparation stages in real time, and message our concierge via WhatsApp.
            </p>
          </div>
        </div>
      </section>

      {/* Customer Testimonials */}
      <section className="bg-[#24140F] text-[#F8F3EA] py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs text-[#D6A85F] font-semibold tracking-wide mb-2">
                Guest Voices
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold">
                Moments Shared at Our Tables
              </h2>
            </div>
            <Link
              to="/reviews"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#D6A85F] hover:underline"
            >
              Read &amp; Write Reviews <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {reviews.slice(0, 3).map((rev) => (
              <blockquote
                key={rev.id}
                className="bg-[#3B241B]/70 border border-[#D6A85F]/20 rounded-xl p-6 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center gap-1 text-[#D6A85F]" aria-label={`${rev.rating} out of 5 stars`}>
                    {Array.from({ length: rev.rating }).map((_, idx) => (
                      <Star key={idx} className="w-4 h-4 fill-[#D6A85F]" />
                    ))}
                  </div>
                  <p className="text-sm text-[#F8F3EA]/90 leading-relaxed">“{rev.comment}”</p>
                </div>
                <footer className="text-xs font-semibold text-[#D6A85F]">
                  {rev.customerName}
                </footer>
              </blockquote>
            ))}
          </div>
        </div>
      </section>

      {/* Gallery Strip & Location Hours */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 space-y-16">
        <div>
          <div className="flex items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs text-[#9E6B24] font-semibold tracking-wide mb-2">
                Inside the Cafe
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#24140F]">
                From the Espresso Bar &amp; Kitchen
              </h2>
            </div>
            <Link
              to="/gallery"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#24140F] hover:text-[#9E6B24]"
            >
              Full Gallery <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {gallery.slice(0, 4).map((item) => (
              <Link
                key={item.id}
                to="/gallery"
                className="group relative aspect-square rounded-xl overflow-hidden bg-[#EFE6D8] border border-[#E6DCCE]"
              >
                <img
                  src={item.imageUrl}
                  alt={item.title}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#24140F]/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-4">
                  <span className="text-xs font-medium text-[#F8F3EA]">{item.title}</span>
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Location & Opening Hours Card */}
        <div className="bg-[#FDFBF7] border border-[#E6DCCE] rounded-xl p-8 sm:p-10 grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
          <div className="space-y-4">
            <p className="text-xs text-[#9E6B24] font-semibold tracking-wide">Visit Ankush Bind Cafe</p>
            <h2 className="font-display text-3xl font-semibold text-[#24140F]">
              Jodhipur, Chhanbey, Mirzapur
            </h2>
            <div className="space-y-2.5 text-sm text-[#6E5B52]">
              <p className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#9E6B24] shrink-0 mt-0.5" />
                <span>{settings.address}</span>
              </p>
              <p className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-[#9E6B24] shrink-0" />
                <span>{settings.openingHours}</span>
              </p>
            </div>
          </div>
          <div className="flex flex-wrap lg:justify-end gap-3">
            <Link
              to="/book-table"
              className="px-6 py-3 rounded-lg bg-[#24140F] text-[#F8F3EA] text-sm font-semibold hover:bg-[#3B241B] transition-colors"
            >
              Reserve a Table
            </Link>
            <Link
              to="/contact"
              className="px-6 py-3 rounded-lg border border-[#E6DCCE] bg-[#F8F3EA] text-[#24140F] text-sm font-semibold hover:bg-[#EFE6D8] transition-colors"
            >
              Directions &amp; Contact
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
