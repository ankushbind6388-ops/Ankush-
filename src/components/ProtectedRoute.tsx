import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function ProtectedRoute({
  children,
  requireAdmin = false,
}: {
  children: React.ReactNode;
  requireAdmin?: boolean;
}) {
  const { user, authReady, isAdmin } = useAuth();

  if (!authReady) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-20 space-y-4">
        <div className="h-8 w-56 bg-[#E6DCCE] rounded animate-pulse" />
        <div className="h-44 w-full bg-[#EFE6D8] rounded-xl animate-pulse" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <div className="bg-[#FDFBF7] border border-[#E6DCCE] rounded-xl p-8 space-y-4">
          <h1 className="font-display text-3xl font-semibold text-[#24140F]">Sign In Required</h1>
          <p className="text-sm text-[#6E5B52]">
            Please sign in to access your {requireAdmin ? 'Admin Console' : 'account, orders, and reservations'}.
          </p>
          <Link
            to="/account"
            className="inline-block px-6 py-2.5 rounded-lg bg-[#24140F] text-[#F8F3EA] text-sm font-medium hover:bg-[#3B241B] transition-colors"
          >
            Go to Sign In
          </Link>
        </div>
      </div>
    );
  }

  if (requireAdmin && !isAdmin) {
    return (
      <div className="max-w-lg mx-auto px-4 py-20 text-center">
        <div className="bg-[#FDFBF7] border border-[#E6DCCE] rounded-xl p-8 space-y-4">
          <ShieldAlert className="w-10 h-10 text-[#D6A85F] mx-auto" />
          <h1 className="font-display text-3xl font-semibold text-[#24140F]">Restricted Access</h1>
          <p className="text-sm text-[#6E5B52]">
            Your signed-in account ({user.email}) does not have administrator privileges for Ankush Bind Cafe.
          </p>
          <Link
            to="/"
            className="inline-block px-6 py-2.5 rounded-lg bg-[#24140F] text-[#F8F3EA] text-sm font-medium hover:bg-[#3B241B] transition-colors"
          >
            Return Home
          </Link>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
