'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CurrencyProvider, useCurrency } from '@/lib/currency-context';
import { CartProvider, useCart } from '@/lib/cart-context';
import { useAuth } from '@/lib/auth-context';
import { api } from '@/lib/api';
import { formatMoney, RATES, type Currency } from '@/lib/data';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import CartDrawer from '@/components/CartDrawer';

function CheckoutInner() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const { items, getTotal, clearCart, synced } = useCart();
  const { currency } = useCurrency();
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState('');
  const [orderId, setOrderId] = useState<number | null>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace('/auth/signin?callback=/checkout');
    }
  }, [authLoading, user, router]);

  if (authLoading || !synced || !user) {
    return (
      <main className="wrap" style={{ padding: '80px 0', textAlign: 'center', color: 'var(--muted)' }}>
        Loading checkout…
      </main>
    );
  }

  if (orderId) {
    return (
      <main className="wrap" style={{ maxWidth: 640, padding: '72px 0 96px' }}>
        <p style={{ color: 'var(--sky)', fontWeight: 600, letterSpacing: '.12em', textTransform: 'uppercase', fontSize: 12 }}>
          Order placed
        </p>
        <h1 style={{ font: '500 clamp(28px,4vw,42px)/1.1 var(--serif)', marginTop: 10 }}>
          Thank you, {user.first_name || user.username}.
        </h1>
        <p style={{ color: 'var(--muted)', marginTop: 12, fontSize: 16, lineHeight: 1.6 }}>
          Order <b style={{ color: 'var(--text)' }}>#{orderId}</b> has been created and is pending payment.
          You can find it under your orders.
        </p>
        <div style={{ display: 'flex', gap: 12, marginTop: 28, flexWrap: 'wrap' }}>
          <a className="btn" href="/auth/orders">View my orders</a>
          <a className="btn ghost" href="/library">Keep browsing</a>
        </div>
      </main>
    );
  }

  if (items.length === 0) {
    return (
      <main className="wrap" style={{ maxWidth: 640, padding: '72px 0 96px' }}>
        <h1 style={{ font: '500 clamp(28px,4vw,42px)/1.1 var(--serif)' }}>Your cart is empty</h1>
        <p style={{ color: 'var(--muted)', marginTop: 12, fontSize: 16 }}>
          Add a book from the library to start an order.
        </p>
        <a className="btn" href="/library" style={{ marginTop: 24, display: 'inline-flex' }}>
          Browse the library
        </a>
      </main>
    );
  }

  const subtotal = getTotal();
  const vat = subtotal * 0.16;
  const total = subtotal + vat;

  const placeOrder = async () => {
    setError('');
    setPlacing(true);
    try {
      const rate = RATES[currency as Currency] || 1;
      const res = await api.post<{ id: number }>('/orders', {
        user_id: user.id,
        currency,
        payment_method: 'payfast',
        items: items.map((i) => ({
          id: i.id,
          price: Number((i.price * rate).toFixed(2)),
          quantity: i.quantity,
        })),
      });
      const id = (res as any)?.data?.id;
      clearCart();
      setOrderId(typeof id === 'number' ? id : 0);
    } catch (e: any) {
      setError(e?.message || 'Could not place the order. Please try again.');
    } finally {
      setPlacing(false);
    }
  };

  return (
    <main className="wrap" style={{ maxWidth: 900, padding: '56px 0 96px' }}>
      <p style={{ color: 'var(--sky)', fontWeight: 600, letterSpacing: '.18em', textTransform: 'uppercase', fontSize: 12 }}>
        Checkout
      </p>
      <h1 style={{ font: '500 clamp(28px,4vw,44px)/1.08 var(--serif)', marginTop: 10 }}>Review your order</h1>
      <p style={{ color: 'var(--muted)', marginTop: 10, fontSize: 16 }}>
        Signed in as <b style={{ color: 'var(--text)' }}>{user.email}</b>.
      </p>

      {error && (
        <div
          style={{
            marginTop: 20,
            padding: '12px 16px',
            borderRadius: 8,
            background: 'rgba(239,68,68,0.12)',
            border: '1px solid rgba(239,68,68,0.4)',
            color: '#fca5a5',
            fontSize: 14,
          }}
        >
          {error}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1.6fr) minmax(280px,1fr)', gap: 28, marginTop: 32, alignItems: 'start' }} className="checkout-grid">
        <section style={{ background: 'var(--bg-2)', border: '1px solid var(--line)', borderRadius: 12, overflow: 'hidden' }}>
          <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--line)', fontWeight: 600 }}>
            {items.length} {items.length === 1 ? 'item' : 'items'}
          </div>
          {items.map((i) => (
            <div key={i.id} style={{ display: 'flex', gap: 14, padding: '14px 18px', borderBottom: '1px solid var(--line)' }}>
              <div className="cover c1" style={{ width: 52, height: 78, flexShrink: 0, padding: '8px 6px' }}>
                <span className="ct" style={{ fontSize: 10 }}>{i.title}</span>
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 600, color: 'var(--text)' }}>{i.title}</div>
                <div style={{ color: 'var(--muted)', fontSize: 13, marginTop: 4 }}>Qty {i.quantity}</div>
              </div>
              <div style={{ font: '600 16px/1 var(--serif)', whiteSpace: 'nowrap' }}>
                {formatMoney(i.price * i.quantity, currency)}
              </div>
            </div>
          ))}
        </section>

        <aside style={{ background: 'var(--bg-2)', border: '1px solid var(--line)', borderRadius: 12, padding: 20 }}>
          <h2 style={{ font: '600 18px/1 var(--serif)', marginBottom: 16 }}>Order summary</h2>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--muted)', marginBottom: 10 }}>
            <span>Subtotal</span><span>{formatMoney(subtotal, currency)}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--muted)', marginBottom: 10 }}>
            <span>VAT (16%)</span><span>{formatMoney(vat, currency)}</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--line)', paddingTop: 14, marginTop: 6, fontWeight: 700, fontSize: 17 }}>
            <span>Total</span><span>{formatMoney(total, currency)}</span>
          </div>
          <a
            href="/library"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginTop: 20,
              width: '100%',
              height: 42,
              borderRadius: 8,
              border: '1px solid var(--line)',
              background: 'transparent',
              color: 'var(--text)',
              fontWeight: 600,
              fontSize: 14,
              textDecoration: 'none',
            }}
          >
            Browse / Add to order
          </a>
          <p style={{ color: 'var(--muted)', fontSize: 12.5, marginTop: 16, marginBottom: 8, lineHeight: 1.5 }}>
            Payment
          </p>
          <button className="checkout-btn" style={{ width: '100%', height: 44, borderRadius: 8, border: 'none', background: 'var(--sky)', color: '#06121f', fontWeight: 700, cursor: 'pointer', opacity: placing ? 0.6 : 1 }} onClick={placeOrder} disabled={placing}>
            {placing ? 'Placing order…' : 'Place order'}
          </button>
          <p style={{ color: 'var(--muted)', fontSize: 12.5, marginTop: 12, lineHeight: 1.5 }}>
            This creates a pending order. Payment is completed via PayFast.
          </p>
        </aside>
      </div>

      <style jsx>{`
        @media (max-width: 760px) {
          .checkout-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </main>
  );
}

export default function CheckoutPage() {
  return (
    <CurrencyProvider>
      <CartProvider>
        <Header />
        <CheckoutInner />
        <Footer />
        <CartDrawer />
      </CartProvider>
    </CurrencyProvider>
  );
}
