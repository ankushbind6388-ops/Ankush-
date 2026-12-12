import React, { useEffect, useState } from 'react';
import { Star } from 'lucide-react';
import { SAMPLE_REVIEWS } from '../data/sampleCatalog';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { fetchApprovedReviews, submitReview } from '../services/firestoreService';
import { Review } from '../types/cafe';
import { PageMeta } from '../components/PageMeta';

export function ReviewsPage() {
  const { user, profile, signInWithGoogle } = useAuth();
  const { showToast } = useToast();
  const [reviews, setReviews] = useState<Review[]>(SAMPLE_REVIEWS);
  const [customerName, setCustomerName] = useState(profile?.displayName || '');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (profile?.displayName) {
      setCustomerName((prev) => prev || profile.displayName);
    }
  }, [profile]);

  useEffect(() => {
    fetchApprovedReviews()
      .then((live) => {
        if (live.length > 0) setReviews(live);
      })
      .catch(() => {
        // Keep fallback sample reviews
      });
  }, []);

  const averageRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
      : '5.0';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !user.emailVerified) {
      showToast('Please sign in with a verified account to submit a review.', 'error');
      return;
    }
    if (comment.trim().length < 5) {
      showToast('Please share at least a brief sentence about your visit.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await submitReview({
        userId: user.uid,
        customerName: customerName.trim() || user.displayName || 'Cafe Guest',
        rating,
        comment: comment.trim(),
      });
      setComment('');
      showToast('Thank you! Your review has been submitted for cafe moderation.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to submit review.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      <PageMeta
        title="Guest Reviews & Ratings"
        description="Read guest experiences at Ankush Bind Cafe or share feedback about our coffee, food, and hospitality."
      />

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 border-b border-[#E6DCCE] pb-8">
        <div>
          <p className="text-xs font-semibold text-[#9E6B24] tracking-wide mb-2">Guest Feedback</p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#24140F]">
            Reviews &amp; Impressions
          </h1>
        </div>
        <div className="bg-[#FDFBF7] border border-[#E6DCCE] rounded-xl px-6 py-4 flex items-center gap-4">
          <span className="font-display text-4xl font-semibold text-[#24140F] font-mono-num">
            {averageRating}
          </span>
          <div>
            <div className="flex gap-1 text-[#D6A85F]">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} className="w-4 h-4 fill-[#D6A85F]" />
              ))}
            </div>
            <p className="text-xs text-[#6E5B52] mt-1">Based on {reviews.length} published reviews</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6">
          {reviews.map((rev) => (
            <article key={rev.id} className="bg-[#FDFBF7] border border-[#E6DCCE] rounded-xl p-6 space-y-3">
              <div className="flex gap-1 text-[#D6A85F]">
                {Array.from({ length: rev.rating }).map((_, idx) => (
                  <Star key={idx} className="w-4 h-4 fill-[#D6A85F]" />
                ))}
              </div>
              <p className="text-sm text-[#211A17] leading-relaxed">“{rev.comment}”</p>
              <p className="text-xs font-semibold text-[#6E5B52] pt-2 border-t border-[#E6DCCE]/60">
                {rev.customerName}
              </p>
            </article>
          ))}
        </div>

        {/* Review Submission Form */}
        <aside className="lg:col-span-5 bg-[#FDFBF7] border border-[#E6DCCE] rounded-xl p-6 sm:p-8 space-y-5">
          <h2 className="font-display text-2xl font-semibold text-[#24140F]">Share Your Experience</h2>
          <p className="text-xs text-[#6E5B52]">
            All reviews are moderated by our cafe team before appearing publicly.
          </p>

          {!user ? (
            <div className="p-4 rounded-lg bg-[#F8F3EA] border border-[#E6DCCE] space-y-3">
              <p className="text-sm text-[#6E5B52]">Please sign in to submit a verified guest review.</p>
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="px-4 py-2 rounded-lg bg-[#24140F] text-[#F8F3EA] text-xs font-semibold hover:bg-[#3B241B]"
              >
                Sign In with Google
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#24140F] mb-1.5">Your Name</label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F3EA] border border-[#E6DCCE] text-sm focus:outline-none focus:ring-2 focus:ring-[#D6A85F]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#24140F] mb-1.5">Rating</label>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      aria-label={`Rate ${star} stars`}
                      className="p-1.5 rounded hover:bg-[#EFE6D8]"
                    >
                      <Star
                        className={`w-6 h-6 ${
                          star <= rating ? 'fill-[#D6A85F] text-[#D6A85F]' : 'text-[#E6DCCE]'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#24140F] mb-1.5">Your Review</label>
                <textarea
                  required
                  rows={4}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Tell us what you enjoyed about our coffee, food, or service..."
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#F8F3EA] border border-[#E6DCCE] text-sm focus:outline-none focus:ring-2 focus:ring-[#D6A85F]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-lg bg-[#24140F] text-[#F8F3EA] text-sm font-semibold hover:bg-[#3B241B] disabled:opacity-50"
              >
                {submitting ? 'Submitting...' : 'Submit Review'}
              </button>
            </form>
          )}
        </aside>
      </div>
    </div>
  );
}
