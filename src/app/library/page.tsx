'use client';

import { CurrencyProvider } from '@/lib/currency-context';
import { CartProvider } from '@/lib/cart-context';
import Header from '@/components/Header';
import Library from '@/components/Library';
import Footer from '@/components/Footer';
import CartDrawer from '@/components/CartDrawer';

export default function LibraryPage() {
  return (
    <CurrencyProvider>
      <CartProvider>
        <Header />
        <main className="wrap">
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
        </main>
        <Footer />
        <CartDrawer />
      </CartProvider>
    </CurrencyProvider>
  );
}
