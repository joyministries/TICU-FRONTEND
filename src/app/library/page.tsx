'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { CurrencyProvider } from '@/lib/currency-context';
import { CartProvider } from '@/lib/cart-context';
import { useAuth } from '@/lib/auth-context';
import Header from '@/components/Header';
import Library from '@/components/Library';
import Footer from '@/components/Footer';
import CartDrawer from '@/components/CartDrawer';

function LibraryCatalog() {
  return (
    <>
      <section style={{ paddingTop: 56 }}>
        <p
          style={{
            font: '600 12px/1 var(--sans)',
            letterSpacing: '.18em',
            textTransform: 'uppercase',
            color: 'var(--sky)',
            marginBottom: 12,
          }}
        >
          Catalog
        </p>
        <h1
          style={{
            font: '500 clamp(30px, 5vw, 52px)/1.05 var(--serif)',
            letterSpacing: '-.02em',
            maxWidth: 780,
          }}
        >
          Every title in the TICU library
        </h1>
        <p
          style={{
            marginTop: 14,
            color: 'var(--muted)',
            maxWidth: 560,
            fontSize: 17,
            lineHeight: 1.6,
          }}
        >
          Search the full catalog, filter by category and add books to your cart. Prices follow
          the currency you choose at the top.
        </p>
      </section>
      <Library />
    </>
  );
}

// The full catalog is members-only. While auth resolves we render a neutral
// loading state; an anonymous visitor is redirected to sign-in with a callback
// so the book list never mounts for them.
function LibraryGate() {
  const router = useRouter();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (!loading && !user) {
      router.replace('/auth/signin?callback=/library');
    }
  }, [loading, user, router]);

  if (loading || !user) {
    return (
      <section style={{ paddingTop: 64, color: 'var(--muted)' }}>
        {loading ? 'Loading library…' : 'Redirecting to sign in…'}
      </section>
    );
  }

  return <LibraryCatalog />;
}

export default function LibraryPage() {
  return (
    <CurrencyProvider>
      <CartProvider>
        <Header />
        <main className="wrap">
          <LibraryGate />
        </main>
        <Footer />
        <CartDrawer />
      </CartProvider>
    </CurrencyProvider>
  );
}
