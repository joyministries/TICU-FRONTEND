'use client';

import { useEffect, useState } from 'react';
import { CurrencyProvider } from '@/lib/currency-context';
import { CartProvider, useCart } from '@/lib/cart-context';
import { api } from '@/lib/api';
import { initiatePayFast, submitPayFastForm } from '@/lib/payfast';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import CartDrawer from '@/components/CartDrawer';

function CancelInner() {
  const { clearCart } = useCart();
  const [orderId, setOrderId] = useState('');
  const [retrying, setRetrying] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [cancelled, setCancelled] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('order_id') || params.get('m_payment_id') || '';
    setOrderId(id);
    // The order already owns these titles; do not leave them looking like an
    // unpaid cart after the buyer returns from PayFast.
    if (id) clearCart();
  }, [clearCart]);

  const retry = async () => {
    const id = Number(orderId);
    if (!Number.isFinite(id) || id <= 0) return;
    setError('');
    setRetrying(true);
    try {
      const form = await initiatePayFast(id);
      submitPayFastForm(form);
    } catch (e: any) {
      setError(e?.message || 'Could not restart the PayFast payment. Please try again.');
    } finally {
      setRetrying(false);
    }
  };

  const cancelOrder = async () => {
    const id = Number(orderId);
    if (!Number.isFinite(id) || id <= 0) return;
    if (!window.confirm(`Cancel order #${id}? The books will be removed from this order.`)) {
      return;
    }
    setError('');
    setCancelling(true);
    try {
      await api.post(`/orders/${id}/cancel`, {});
      setCancelled(true);
    } catch (e: any) {
      setError(e?.message || 'Could not cancel this order. Please try again.');
    } finally {
      setCancelling(false);
    }
  };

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
            background: 'rgba(248,113,113,0.1)',
            border: '1px solid rgba(248,113,113,0.35)',
            color: '#f87171',
          }}
        >
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M7 7l10 10M17 7L7 17" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          </svg>
        </div>

        <p
          style={{
            color: '#f87171',
            fontWeight: 600,
            letterSpacing: '.16em',
            textTransform: 'uppercase',
            fontSize: 12,
            marginTop: 24,
          }}
        >
          Payment cancelled
        </p>
        <h1 style={{ font: '500 clamp(28px,4vw,40px)/1.1 var(--serif)', marginTop: 10 }}>
          No money was taken.
        </h1>
        <p style={{ color: 'var(--muted)', marginTop: 14, fontSize: 16, lineHeight: 1.65 }}>
          {cancelled
            ? `Order #${orderId} has been cancelled. No money was taken and no books were unlocked.`
            : 'Your order is saved as pending. You can try the PayFast payment again now, or come back to it from your orders.'}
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
          </p>
        )}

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
              textAlign: 'left',
            }}
          >
            {error}
          </div>
        )}

        <div style={{ display: 'flex', gap: 12, marginTop: 30, flexWrap: 'wrap', justifyContent: 'center' }}>
          {orderId && !cancelled && (
            <>
              <button
                type="button"
                className="btn"
                onClick={retry}
                disabled={retrying || cancelling}
                style={{ opacity: retrying ? 0.6 : 1, cursor: retrying ? 'wait' : 'pointer' }}
              >
                {retrying ? 'Opening PayFast…' : 'Try payment again'}
              </button>
              <button
                type="button"
                className="btn ghost"
                onClick={cancelOrder}
                disabled={retrying || cancelling}
                style={{ opacity: cancelling ? 0.6 : 1, cursor: cancelling ? 'wait' : 'pointer' }}
              >
                {cancelling ? 'Cancelling…' : 'Cancel this order'}
              </button>
            </>
          )}
          <a className="btn ghost" href="/auth/orders">View my orders</a>
          <a className="btn ghost" href="/library">Keep browsing</a>
        </div>
      </div>
    </main>
  );
}

export default function PaymentCancelPage() {
  return (
    <CurrencyProvider>
      <CartProvider>
        <Header />
        <CancelInner />
        <Footer />
        <CartDrawer />
      </CartProvider>
    </CurrencyProvider>
  );
}
