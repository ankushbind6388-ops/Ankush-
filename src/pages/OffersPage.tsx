import { Link } from 'react-router-dom';
import { Copy, Tag } from 'lucide-react';
import { useStore } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { PageMeta } from '../components/PageMeta';

export function OffersPage() {
  const { coupons } = useStore();
  const { showToast } = useToast();

  const copyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      showToast(`Coupon code ${code} copied.`, 'success');
    } catch {
      showToast(`Use code ${code} at checkout.`, 'info');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <PageMeta
        title="Offers & Coupons"
        description="Explore active promotional offers, discount codes, and seasonal privileges at Ankush Bind Cafe."
      />

      <div className="bg-[#24140F] text-[#F8F3EA] rounded-2xl p-8 sm:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-3 max-w-2xl">
          <p className="text-xs font-semibold text-[#D6A85F] tracking-wide">Cafe Privileges</p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold">
            Curated Offers &amp; Seasonal Savings
          </h1>
          <p className="text-sm sm:text-base text-[#F8F3EA]/80">
            Apply any active coupon code during online checkout. Discounts and minimum order rules are verified automatically.
          </p>
        </div>
        <Link
          to="/menu"
          className="px-6 py-3 rounded-lg bg-[#D6A85F] text-[#24140F] text-sm font-semibold hover:bg-[#c5964c] transition-colors self-start lg:self-center whitespace-nowrap"
        >
          Order With Offer
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {coupons.map((coupon) => {
          const isExpired = coupon.expiryDate < new Date().toISOString().slice(0, 10);
          const statusText = !coupon.isActive ? 'Inactive' : isExpired ? 'Expired' : 'Active';

          return (
            <div
              key={coupon.code}
              className="bg-[#FDFBF7] border border-[#E6DCCE] rounded-xl p-6 sm:p-8 flex flex-col justify-between space-y-6"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-[#6E5B52]">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#9E6B24]">
                    <Tag className="w-3.5 h-3.5" />
                    {coupon.discountType === 'percent'
                      ? `${coupon.discountValue}% Off`
                      : `Flat ₹${coupon.discountValue} Off`}
                  </span>
                  <span>
                    {statusText} · Valid till <span className="font-mono-num">{coupon.expiryDate}</span>
                  </span>
                </div>

                <h2 className="font-display text-2xl font-semibold text-[#24140F]">{coupon.title}</h2>
                {coupon.description && (
                  <p className="text-sm text-[#6E5B52] leading-relaxed">{coupon.description}</p>
                )}

                <div className="text-xs text-[#6E5B52] flex flex-wrap gap-3 pt-1">
                  <span>Min Order: <strong className="font-mono-num text-[#24140F]">₹{coupon.minOrderInr}</strong></span>
                  <span aria-hidden="true">·</span>
                  <span>Max Discount: <strong className="font-mono-num text-[#24140F]">₹{coupon.maxDiscountInr}</strong></span>
                </div>
              </div>

              <div className="pt-4 border-t border-[#E6DCCE] flex items-center justify-between gap-4">
                <span className="font-mono-num text-sm font-semibold tracking-wider px-4 py-2 rounded-lg bg-[#F8F3EA] border border-[#E6DCCE] text-[#24140F]">
                  {coupon.code}
                </span>
                <button
                  type="button"
                  onClick={() => void copyCode(coupon.code)}
                  disabled={statusText !== 'Active'}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#24140F] text-[#F8F3EA] text-xs font-semibold hover:bg-[#3B241B] disabled:opacity-40 transition-colors"
                >
                  <Copy className="w-3.5 h-3.5 text-[#D6A85F]" />
                  Copy Code
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
