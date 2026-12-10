'use client';

import { CurrencyProvider } from '@/lib/currency-context';
import { CartProvider } from '@/lib/cart-context';
import Header from '@/components/Header';
import Hero from '@/components/Hero';
import Facts from '@/components/Facts';
import Library from '@/components/Library';
import About from '@/components/About';
import Footer from '@/components/Footer';
import CartDrawer from '@/components/CartDrawer';

export default function Home() {
  return (
    <CurrencyProvider>
      <CartProvider>
        <Header />
        <main className="wrap">
          <Hero />
          <Facts />
          <Library preview />
          <About />
        </main>
        <Footer />
        <CartDrawer />
      </CartProvider>
    </CurrencyProvider>
  );
}