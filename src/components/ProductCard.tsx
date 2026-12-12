import { useState } from 'react';
import { Coffee, Heart, Minus, Plus } from 'lucide-react';
import { useStore } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { Product } from '../types/cafe';

export function ProductCard({ product }: { product: Product }) {
  const { items, addToCart, updateQty, wishlistIds, toggleWishlist, markViewed } = useStore();
  const { showToast } = useToast();
  const [imgFailed, setImgFailed] = useState(false);

  const inCart = items.find((i) => i.productId === product.id);
  const isWishlisted = wishlistIds.includes(product.id);

  const handleAdd = () => {
    if (!product.isAvailable) return;
    addToCart(product, 1);
    markViewed(product.id);
    showToast(`Added ${product.name} to your bag.`, 'success');
  };

  return (
    <article
      onMouseEnter={() => markViewed(product.id)}
      className="group bg-[#FDFBF7] border border-[#E6DCCE] rounded-xl overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md"
    >
      <div className="relative aspect-[4/3] bg-[#EFE6D8] overflow-hidden">
        {!imgFailed && product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.name}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#3B241B] to-[#24140F] text-[#D6A85F] p-4 text-center">
            <Coffee className="w-8 h-8 mb-2" />
            <span className="font-display text-lg text-[#F8F3EA]">{product.name}</span>
          </div>
        )}

        <button
          type="button"
          onClick={() => {
            toggleWishlist(product.id);
            showToast(isWishlisted ? 'Removed from saved items.' : 'Saved to your wishlist.', 'info');
          }}
          aria-label={isWishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          className="absolute top-3 right-3 w-9 h-9 rounded-full bg-[#FDFBF7]/90 text-[#24140F] flex items-center justify-center hover:bg-[#FDFBF7] transition-colors shadow-xs"
        >
          <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-[#D6A85F] text-[#D6A85F]' : ''}`} />
        </button>

        {!product.isAvailable && (
          <div className="absolute inset-0 bg-[#24140F]/65 flex items-center justify-center">
            <span className="px-3 py-1.5 rounded bg-[#FDFBF7] text-[#24140F] text-xs font-semibold">
              Currently Unavailable
            </span>
          </div>
        )}
      </div>

      <div className="p-5 flex-1 flex flex-col">
        {/* Zero-pill metadata line */}
        <div className="text-xs text-[#6E5B52] flex flex-wrap items-center gap-1.5 mb-1.5">
          <span className="font-medium text-[#3B241B]">{product.category}</span>
          <span aria-hidden="true">·</span>
          <span>{product.isVeg ? 'Veg' : 'Non-Veg'}</span>
          {product.isBestseller && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-[#9E6B24] font-semibold">Bestseller</span>
            </>
          )}
          {product.isNew && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-[#24140F] font-semibold">New</span>
            </>
          )}
        </div>

        <h3 className="font-display text-xl font-semibold text-[#24140F] leading-snug mb-1.5">
          {product.name}
        </h3>

        <p className="text-sm text-[#6E5B52] leading-relaxed line-clamp-2 flex-1 mb-4">
          {product.description}
        </p>

        <div className="pt-3 border-t border-[#E6DCCE]/70 flex items-center justify-between gap-3">
          <div>
            <span className="font-mono-num text-base font-semibold text-[#24140F]">
              ₹{product.priceInr}
            </span>
            {product.isSampleDemo && (
              <span className="block text-[11px] text-[#6E5B52]">Sample menu item</span>
            )}
          </div>

          {!product.isAvailable ? (
            <span className="text-xs text-[#6E5B52] font-medium">Out of Stock</span>
          ) : inCart ? (
            <div className="inline-flex items-center border border-[#24140F] rounded-lg bg-[#24140F] text-[#F8F3EA]">
              <button
                type="button"
                onClick={() => updateQty(product.id, inCart.quantity - 1)}
                aria-label="Decrease quantity"
                className="px-2.5 py-2 hover:bg-[#3B241B] rounded-l-lg"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="px-2.5 text-xs font-mono-num font-semibold">{inCart.quantity}</span>
              <button
                type="button"
                onClick={() => updateQty(product.id, inCart.quantity + 1)}
                aria-label="Increase quantity"
                className="px-2.5 py-2 hover:bg-[#3B241B] rounded-r-lg"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleAdd}
              className="px-4 py-2 rounded-lg bg-[#24140F] text-[#F8F3EA] text-xs font-semibold hover:bg-[#3B241B] transition-colors whitespace-nowrap shrink-0"
            >
              Add to Bag
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
