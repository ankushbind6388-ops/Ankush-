import { useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { useStore } from '../context/CartContext';
import { GalleryItem } from '../types/cafe';
import { PageMeta } from '../components/PageMeta';

const GALLERY_FILTERS = ['All', 'Cafe Interior', 'Coffee & Beverages', 'Kitchen & Plates', 'Desserts'] as const;

export function GalleryPage() {
  const { gallery } = useStore();
  const [filter, setFilter] = useState<string>('All');
  const [lightboxItem, setLightboxItem] = useState<GalleryItem | null>(null);

  const visibleItems = useMemo(() => {
    if (filter === 'All') return gallery;
    return gallery.filter((g) => g.category === filter);
  }, [gallery, filter]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <PageMeta
        title="Gallery — Cafe Interior, Coffee & Plates"
        description="Explore visual stories of Ankush Bind Cafe: handcrafted espresso pours, wood-fired plates, desserts, and our warm cafe interior."
      />

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-[#E6DCCE] pb-8">
        <div className="space-y-2">
          <p className="text-xs font-semibold text-[#9E6B24] tracking-wide">Visual Journal</p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#24140F]">
            Inside Ankush Bind Cafe
          </h1>
        </div>

        <div className="flex flex-wrap gap-2">
          {GALLERY_FILTERS.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilter(cat)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors border ${
                filter === cat
                  ? 'bg-[#24140F] text-[#F8F3EA] border-[#24140F]'
                  : 'bg-[#FDFBF7] text-[#6E5B52] border-[#E6DCCE] hover:text-[#24140F]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {visibleItems.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setLightboxItem(item)}
            className="group text-left bg-[#FDFBF7] border border-[#E6DCCE] rounded-xl overflow-hidden hover:shadow-md transition-all"
          >
            <div className="aspect-[4/3] overflow-hidden bg-[#EFE6D8]">
              <img
                src={item.imageUrl}
                alt={item.title}
                loading="lazy"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
            </div>
            <div className="p-5 space-y-1">
              <p className="text-xs text-[#9E6B24] font-medium">{item.category}</p>
              <h2 className="font-display text-xl font-semibold text-[#24140F]">{item.title}</h2>
              {item.caption && <p className="text-xs text-[#6E5B52] line-clamp-2">{item.caption}</p>}
            </div>
          </button>
        ))}
      </div>

      {/* Lightbox Modal */}
      {lightboxItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightboxItem.title}
          className="fixed inset-0 z-50 bg-[#24140F]/90 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setLightboxItem(null)}
        >
          <div
            className="relative max-w-4xl w-full bg-[#FDFBF7] rounded-2xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxItem(null)}
              aria-label="Close image preview"
              className="absolute top-3 right-3 z-10 p-2 rounded-full bg-[#24140F]/80 text-[#F8F3EA] hover:bg-[#24140F]"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={lightboxItem.imageUrl}
              alt={lightboxItem.title}
              referrerPolicy="no-referrer"
              className="w-full max-h-[75vh] object-contain bg-[#24140F]"
            />
            <div className="p-6">
              <p className="text-xs text-[#9E6B24] font-semibold">{lightboxItem.category}</p>
              <h3 className="font-display text-2xl font-semibold text-[#24140F] mt-0.5">
                {lightboxItem.title}
              </h3>
              {lightboxItem.caption && (
                <p className="text-sm text-[#6E5B52] mt-1">{lightboxItem.caption}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
