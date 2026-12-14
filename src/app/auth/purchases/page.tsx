'use client';

export const dynamic = 'force-dynamic';

import { CurrencyProvider } from '@/lib/currency-context';
import { CartProvider } from '@/lib/cart-context';
import { AuthPageWrapper } from '@/components/AuthWrapper';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import CartDrawer from '@/components/CartDrawer';
import { PurchasesPageContent } from './PurchasesPageContent';

export default function PurchasesPage() {
  return (
    <CurrencyProvider>
      <CartProvider>
        <Header />
        <main className="wrap">
          <AuthPageWrapper>
            <PurchasesPageContent />
          </AuthPageWrapper>
        </main>
        <Footer />
        <CartDrawer />
      </CartProvider>
    </CurrencyProvider>
  );
}
