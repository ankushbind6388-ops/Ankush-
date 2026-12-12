import { useNavigate } from 'react-router-dom';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useStore } from '../context/CartContext';

export function CartDrawer() {
  const navigate = useNavigate();
  const { items, isCartOpen, setIsCartOpen, updateQty, removeFromCart, cartSubtotal, settings } = useStore();

  if (!isCartOpen) return null;

  const remainingForFreeDelivery = Math.max(0, settings.freeDeliveryThresholdInr - cartSubtotal);

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping Bag">
      <div
        className="fixed inset-0 bg-[#24140F]/55 backdrop-blur-xs"
        onClick={() => setIsCartOpen(false)}
      />

      <aside className="relative w-full max-w-md bg-[#FDFBF7] h-full flex flex-col shadow-2xl border-l border-[#E6DCCE]">
        <div className="px-6 py-4 border-b border-[#E6DCCE] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#D6A85F]" />
            <h2 className="font-display text-2xl font-semibold text-[#24140F]">Your Bag</h2>
          </div>
          <button
            type="button"
            onClick={() => setIsCartOpen(false)}
            aria-label="Close bag"
            className="p-2 rounded-lg text-[#6E5B52] hover:bg-[#EFE6D8] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          {items.length === 0 ? (
            <div className="py-16 text-center space-y-4">
              <div className="w-14 h-14 mx-auto rounded-full bg-[#EFE6D8] flex items-center justify-center text-[#6E5B52]">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <p className="font-display text-xl text-[#24140F]">Your order bag is empty</p>
              <p className="text-sm text-[#6E5B52] max-w-xs mx-auto">
                Explore our handcrafted coffees, sourdough pizzas, and artisan desserts to begin an order.
              </p>
              <button
                type="button"
                onClick={() => {
                  setIsCartOpen(false);
                  navigate('/menu');
                }}
                className="px-5 py-2.5 rounded-lg bg-[#24140F] text-[#F8F3EA] text-sm font-medium hover:bg-[#3B241B] transition-colors"
              >
                Browse Menu
              </button>
            </div>
          ) : (
            items.map((item) => (
              <div key={item.productId} className="flex gap-4 pb-4 border-b border-[#E6DCCE]/70">
                <img
                  src={item.imageUrl}
                  alt={item.name}
                  referrerPolicy="no-referrer"
                  className="w-16 h-16 rounded-lg object-cover bg-[#EFE6D8] shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-semibold text-[#211A17] truncate">{item.name}</h3>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.productId)}
                      aria-label={`Remove ${item.name}`}
                      className="text-[#6E5B52] hover:text-rose-700 p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-xs text-[#6E5B52] mt-0.5">
                    {item.isVeg ? 'Vegetarian' : 'Non-Vegetarian'} · <span className="font-mono-num">₹{item.priceInr}</span>
                  </p>
                  <div className="mt-2.5 flex items-center justify-between">
                    <div className="inline-flex items-center border border-[#E6DCCE] rounded-lg bg-[#F8F3EA]">
                      <button
                        type="button"
                        onClick={() => updateQty(item.productId, item.quantity - 1)}
                        aria-label="Decrease quantity"
                        className="p-1.5 text-[#24140F] hover:bg-[#EFE6D8] rounded-l-lg"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-3 text-xs font-mono-num font-medium text-[#24140F]">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQty(item.productId, item.quantity + 1)}
                        aria-label="Increase quantity"
                        className="p-1.5 text-[#24140F] hover:bg-[#EFE6D8] rounded-r-lg"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <span className="font-mono-num text-sm font-semibold text-[#24140F]">
                      ₹{item.priceInr * item.quantity}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {items.length > 0 && (
          <div className="p-6 border-t border-[#E6DCCE] bg-[#F8F3EA] space-y-4">
            {settings.freeDeliveryThresholdInr > 0 && (
              <p className="text-xs text-[#6E5B52]">
                {remainingForFreeDelivery > 0
                  ? `Add ₹${remainingForFreeDelivery} more for complimentary local delivery.`
                  : 'Your order qualifies for complimentary local delivery.'}
              </p>
            )}
            <div className="flex items-center justify-between text-base font-semibold text-[#24140F]">
              <span>Subtotal</span>
              <span className="font-mono-num">₹{cartSubtotal}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setIsCartOpen(false);
                navigate('/checkout');
              }}
              className="w-full py-3 rounded-lg bg-[#24140F] text-[#F8F3EA] text-sm font-semibold hover:bg-[#3B241B] transition-colors"
            >
              Proceed to Checkout
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
