'use client';

import { useEffect, useState } from 'react';
import { CurrencyProvider } from '@/lib/currency-context';
import { CartProvider } from '@/lib/cart-context';
import { api } from '@/lib/api';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import CartDrawer from '@/components/CartDrawer';

function SuccessInner() {
  const [orderId, setOrderId] = useState('');
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('order_id') || params.get('m_payment_id') || '';
    setOrderId(id);
  }, []);

  useEffect(() => {
    if (!orderId) return;
    let cancelled = false;

    const load = async () => {
      try {
        const res = await api.get<{ status: string }>(`/orders/${orderId}`);
        if (!cancelled) setStatus(res?.data?.status ?? null);
      } catch {
        /* payment confirmation may still be in flight */
      }
    };

    load();
    const timer = setTimeout(load, 3500);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [orderId]);

  const confirmed = status === 'completed';

  return (
    <main className="wrap" style={{ maxWidth: 640, padding: '80px 0 104px' }}>
      <div
        style={{
          background: 'var(--bg-2)',
          border: '1px solid var(--line)',
          borderRadius: 16,
          padding: '40px 32px',
          textAlign: 'center',
        }}
      >
        <div
          style={{
            width: 64,
            height: 64,
            margin: '0 auto',
            borderRadius: '50%',
            display: 'grid',
            placeItems: 'center',
            background: 'rgba(56,189,248,0.12)',
            border: '1px solid rgba(56,189,248,0.35)',
            color: 'var(--sky)',
          }}
        >
          <svg width="30" height="30" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M5 12.5l4.2 4.2L19 7"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        <p
          style={{
            color: 'var(--sky)',
            fontWeight: 600,
            letterSpacing: '.16em',
            textTransform: 'uppercase',
            fontSize: 12,
            marginTop: 24,
          }}
        >
          {confirmed ? 'Payment confirmed' : 'Payment received'}
        </p>
        <h1 style={{ font: '500 clamp(28px,4vw,40px)/1.1 var(--serif)', marginTop: 10 }}>
          Thank you for your order.
        </h1>
        <p style={{ color: 'var(--muted)', marginTop: 14, fontSize: 16, lineHeight: 1.65 }}>
          {confirmed
            ? 'PayFast has confirmed your payment. Your books are now unlocked in your library.'
            : 'We are confirming your payment with PayFast. Your books unlock automatically as soon as the confirmation lands — usually within a few seconds.'}
        </p>

        {orderId && (
          <p
            style={{
              display: 'inline-block',
              marginTop: 20,
              padding: '8px 14px',
              borderRadius: 8,
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid var(--line)',
              color: 'var(--muted)',
              fontSize: 13,
            }}
          >
            Order <b style={{ color: 'var(--text)' }}>#{orderId}</b>
            {status && !confirmed ? ' · confirming…' : ''}
          </p>
        )}

        <div style={{ display: 'flex', gap: 12, marginTop: 30, flexWrap: 'wrap', justifyContent: 'center' }}>
          <a className="btn" href="/auth/orders">View my orders</a>
          <a className="btn ghost" href="/library">Go to library</a>
        </div>
      </div>
    </main>
  );
}

export default function PaymentSuccessPage() {
  return (
    <CurrencyProvider>
      <CartProvider>
        <Header />
        <SuccessInner />
        <Footer />
        <CartDrawer />
      </CartProvider>
    </CurrencyProvider>
  );
}
