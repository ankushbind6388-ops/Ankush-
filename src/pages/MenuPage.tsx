import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Heart, Search, SlidersHorizontal } from 'lucide-react';
import { useStore } from '../context/CartContext';
import { PageMeta } from '../components/PageMeta';
import { ProductCard } from '../components/ProductCard';

export function MenuPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCat = searchParams.get('category') || 'All';

  const { products, categories, wishlistIds, recentlyViewedIds, usingSampleMenu, catalogLoading } = useStore();
  const [selectedCategory, setSelectedCategory] = useState(initialCat);
  const [searchQuery, setSearchQuery] = useState('');
  const [dietFilter, setDietFilter] = useState<'all' | 'veg' | 'nonveg' | 'saved'>('all');

  const activeCategoryNames = useMemo(
    () => ['All', ...categories.filter((c) => c.isActive).map((c) => c.name)],
    [categories]
  );

  const filteredProducts = useMemo(() => {
    return products.filter((item) => {
      if (selectedCategory !== 'All' && item.category !== selectedCategory) return false;
      if (dietFilter === 'veg' && !item.isVeg) return false;
      if (dietFilter === 'nonveg' && item.isVeg) return false;
      if (dietFilter === 'saved' && !wishlistIds.includes(item.id)) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = item.name.toLowerCase().includes(q);
        const matchesDesc = item.description.toLowerCase().includes(q);
        const matchesCat = item.category.toLowerCase().includes(q);
        if (!matchesName && !matchesDesc && !matchesCat) return false;
      }
      return true;
    });
  }, [products, selectedCategory, dietFilter, wishlistIds, searchQuery]);

  const recentlyViewedProducts = useMemo(
    () =>
      recentlyViewedIds
        .map((id) => products.find((p) => p.id === id))
        .filter((p): p is NonNullable<typeof p> => Boolean(p))
        .slice(0, 3),
    [recentlyViewedIds, products]
  );

  const handleCategoryChange = (cat: string) => {
    setSelectedCategory(cat);
    if (cat === 'All') {
      searchParams.delete('category');
      setSearchParams(searchParams, { replace: true });
    } else {
      setSearchParams({ category: cat }, { replace: true });
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <PageMeta
        title="Menu — Coffee, Pizza, Burgers, Pastas & Desserts"
        description="Browse the full menu at Ankush Bind Cafe: hot & cold coffee, teas, wood-fired pizzas, gourmet burgers, pasta, Chinese plates, and desserts."
      />

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-[#E6DCCE] pb-8">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-semibold tracking-wide text-[#9E6B24]">
            Crafted Fresh to Order
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#24140F]">
            Our Cafe &amp; Kitchen Menu
          </h1>
          {usingSampleMenu && (
            <p className="text-xs text-[#6E5B52]">
              Showing clearly marked sample/demo menu dishes and prices. Cafe administrators can customize availability and pricing anytime via the Admin Dashboard.
            </p>
          )}
        </div>

        {/* Search & Diet Filters */}
        <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-[#6E5B52] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search coffee, pizza, pasta..."
              aria-label="Search menu items"
              className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#FDFBF7] border border-[#E6DCCE] text-sm text-[#211A17] placeholder:text-[#6E5B52]/70 focus:outline-none focus:ring-2 focus:ring-[#D6A85F]"
            />
          </div>

          <div className="inline-flex items-center p-1 rounded-lg bg-[#EFE6D8] border border-[#E6DCCE] self-start">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'veg', label: 'Veg' },
                { id: 'nonveg', label: 'Non-Veg' },
                { id: 'saved', label: `Saved (${wishlistIds.length})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setDietFilter(tab.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  dietFilter === tab.id
                    ? 'bg-[#24140F] text-[#F8F3EA]'
                    : 'text-[#6E5B52] hover:text-[#24140F]'
                }`}
              >
                {tab.id === 'saved' && <Heart className="w-3 h-3 inline mr-1" />}
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2" role="tablist" aria-label="Menu categories">
        <SlidersHorizontal className="w-4 h-4 text-[#6E5B52] shrink-0 mr-1" />
        {activeCategoryNames.map((cat) => (
          <button
            key={cat}
            type="button"
            role="tab"
            aria-selected={selectedCategory === cat}
            onClick={() => handleCategoryChange(cat)}
            className={`px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors border ${
              selectedCategory === cat
                ? 'bg-[#24140F] text-[#F8F3EA] border-[#24140F]'
                : 'bg-[#FDFBF7] text-[#6E5B52] border-[#E6DCCE] hover:text-[#24140F] hover:border-[#D6A85F]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Product Grid */}
      {catalogLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="h-80 rounded-xl bg-[#EFE6D8] animate-pulse" />
          ))}
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="bg-[#FDFBF7] border border-[#E6DCCE] rounded-xl p-12 text-center space-y-3">
          <h2 className="font-display text-2xl font-semibold text-[#24140F]">No matching items found</h2>
          <p className="text-sm text-[#6E5B52]">
            Try clearing your search term or selecting a different menu category.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setDietFilter('all');
              handleCategoryChange('All');
            }}
            className="px-5 py-2.5 rounded-lg bg-[#24140F] text-[#F8F3EA] text-sm font-medium hover:bg-[#3B241B]"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}

      {/* Recently Viewed */}
      {recentlyViewedProducts.length > 0 && (
        <section className="pt-10 border-t border-[#E6DCCE] space-y-6">
          <h2 className="font-display text-2xl font-semibold text-[#24140F]">Recently Viewed</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {recentlyViewedProducts.map((product) => (
              <ProductCard key={`recent-${product.id}`} product={product} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
