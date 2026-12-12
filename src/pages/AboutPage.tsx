import { Link } from 'react-router-dom';
import { GENERATED_IMAGES } from '../data/sampleCatalog';
import { PageMeta } from '../components/PageMeta';

export function AboutPage() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-16">
      <PageMeta
        title="About Us — Our Story & Hospitality"
        description="Learn about Ankush Bind Cafe in Jodhipur, Chhanbey, Mirzapur — our commitment to specialty coffee, fresh cuisine, and thoughtful hospitality."
      />

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-center space-y-5">
          <p className="text-xs font-semibold text-[#9E6B24] tracking-wide">Our Story</p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#24140F] leading-tight">
            A Contemporary Coffee House &amp; Kitchen in Chhanbey
          </h1>
          <p className="text-base text-[#6E5B52] leading-relaxed">
            Ankush Bind Cafe brings together the warmth of neighborhood hospitality in Jodhipur, Chhanbey, Mirzapur and the craft of a modern specialty coffee house and dining lounge.
          </p>
          <p className="text-base text-[#6E5B52] leading-relaxed">
            Whether you step in for a quiet morning espresso, gather with family over wood-fired pizzas and comforting Indian-Chinese plates, or order online from home, every preparation is centered around freshness, balance, and care.
          </p>
          <div className="pt-2 flex flex-wrap gap-3">
            <Link
              to="/menu"
              className="px-6 py-3 rounded-lg bg-[#24140F] text-[#F8F3EA] text-sm font-semibold hover:bg-[#3B241B] transition-colors"
            >
              Explore Our Menu
            </Link>
            <Link
              to="/book-table"
              className="px-6 py-3 rounded-lg border border-[#E6DCCE] bg-[#FDFBF7] text-[#24140F] text-sm font-semibold hover:bg-[#EFE6D8] transition-colors"
            >
              Reserve a Table
            </Link>
          </div>
        </div>

        <div className="lg:col-span-6 rounded-2xl overflow-hidden border border-[#E6DCCE] bg-[#EFE6D8]">
          <img
            src={GENERATED_IMAGES.heroInterior}
            alt="Ankush Bind Cafe dining room and espresso bar"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover min-h-[340px]"
          />
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-6 border-t border-[#E6DCCE]">
        <div className="space-y-3">
          <p className="font-mono-num text-xs text-[#9E6B24] font-semibold">01. Passion for Coffee &amp; Food</p>
          <h2 className="font-display text-2xl font-semibold text-[#24140F]">Thoughtful Recipes</h2>
          <p className="text-sm text-[#6E5B52] leading-relaxed">
            From aromatic kulhad chai and velvety lattes to gourmet sandwiches, pastas, and desserts, our kitchen focuses on clean ingredients and consistent flavor.
          </p>
        </div>

        <div className="space-y-3">
          <p className="font-mono-num text-xs text-[#9E6B24] font-semibold">02. Quality &amp; Hospitality</p>
          <h2 className="font-display text-2xl font-semibold text-[#24140F]">Welcoming Space</h2>
          <p className="text-sm text-[#6E5B52] leading-relaxed">
            Designed with warm espresso tones, subtle gold accents, and attentive table service so every guest feels unhurried and cared for.
          </p>
        </div>

        <div className="space-y-3">
          <p className="font-mono-num text-xs text-[#9E6B24] font-semibold">03. Our Mission</p>
          <h2 className="font-display text-2xl font-semibold text-[#24140F]">Every Sip. Every Bite.</h2>
          <p className="text-sm text-[#6E5B52] leading-relaxed">
            To serve Mirzapur with a dependable destination for specialty beverages, fresh culinary favorites, and modern digital ordering convenience.
          </p>
        </div>
      </section>
    </div>
  );
}
