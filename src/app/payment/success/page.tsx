'use client';

import { useEffect, useState } from 'react';
import { CurrencyProvider } from '@/lib/currency-context';
import { CartProvider, useCart } from '@/lib/cart-context';
import { api, mediaUrl } from '@/lib/api';
import { getCatalog, type CatalogBook } from '@/lib/catalog';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import CartDrawer from '@/components/CartDrawer';
import PurchaseButtons from '@/components/PurchaseButtons';

interface OrderItem {
  id: number;
  title: string;
  author?: string;
  cover_path?: string | null;
  quantity: number;
  price: number;
}

interface Order {
  id: number;
  status: string;
  total: number | string;
  currency: string;
  delivery_email?: string | null;
  items: OrderItem[];
}

function SuccessInner() {
  const { clearCart } = useCart();
  const [orderId, setOrderId] = useState('');
  const [order, setOrder] = useState<Order | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [books, setBooks] = useState<CatalogBook[]>([]);
  const [error, setError] = useState('');
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('order_id') || params.get('m_payment_id') || '';
    setOrderId(id);
    // Returning from PayFast is the end of this cart's life. Clear it even if
    // the buyer backed out of the payment, so pending titles are not left in
    // the cart looking unpaid.
    if (id) clearCart();
  }, [clearCart]);

  useEffect(() => {
    if (!orderId) return;
    let cancelled = false;
    let attempts = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const load = async () => {
      try {
        const res = await api.get<Order>(`/orders/${orderId}`);
        if (cancelled) return;
        const data = res?.data;
        if (data) {
          setOrder(data);
          setStatus(data.status);
          if (data.status === 'completed') {
            getCatalog()
              .then((catalog) => {
                if (!cancelled) setBooks(Array.isArray(catalog) ? catalog : []);
              })
              .catch(() => {});
            return;
          }
          if (data.status === 'failed') return;
        }
      } catch (e: any) {
        if (cancelled) return;
        if (e?.status === 401 || e?.status === 403) {
          setError('Sign in to see your purchased books.');
          return;
        }
      }
      attempts += 1;
      if (attempts < 24) {
        timer = setTimeout(load, 2500);
      } else {
        setSlow(true);
      }
    };

    load();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [orderId]);

  const confirmed = status === 'completed';
  const failed = status === 'failed';
  const booksById = new Map<number, CatalogBook>();
  books.forEach((book) => booksById.set(book.id, book));

  return (
    <main className="wrap" style={{ maxWidth: 720, padding: '72px 0 104px' }}>
      <div
        style={{
          background: 'var(--bg-2)',
          border: '1px solid var(--line)',
          borderRadius: 16,
          padding: '38px 30px',
          textAlign: confirmed || !status ? 'center' : 'center',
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
            background: failed ? 'rgba(248,113,113,0.1)' : 'rgba(56,189,248,0.12)',
            border: failed
              ? '1px solid rgba(248,113,113,0.35)'
              : '1px solid rgba(56,189,248,0.35)',
            color: failed ? '#f87171' : 'var(--sky)',
          }}
        >
          {failed ? (
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M7 7l10 10M17 7L7 17" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
          ) : (
            <svg width="30" height="30" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M5 12.5l4.2 4.2L19 7"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          )}
        </div>

        <p
          style={{
            color: failed ? '#f87171' : 'var(--sky)',
            fontWeight: 600,
            letterSpacing: '.16em',
            textTransform: 'uppercase',
            fontSize: 12,
            marginTop: 24,
          }}
        >
          {failed ? 'Payment not completed' : confirmed ? 'Payment confirmed' : 'Payment received'}
        </p>
        <h1 style={{ font: '500 clamp(28px,4vw,40px)/1.1 var(--serif)', marginTop: 10 }}>
          {failed ? 'The payment did not go through.' : confirmed ? 'Your books are ready.' : 'Thank you for your order.'}
        </h1>

        {confirmed && order ? (
          <>
            <p style={{ color: 'var(--muted)', marginTop: 14, fontSize: 16, lineHeight: 1.65 }}>
              PayFast has confirmed your payment. Download your books below, or open My Purchases any time.
            </p>
            {order.delivery_email && (
              <p style={{ color: 'var(--muted)', marginTop: 8, fontSize: 13 }}>
                Delivery email: <b style={{ color: 'var(--text)' }}>{order.delivery_email}</b>
              </p>
            )}

            <div style={{ display: 'grid', gap: 12, marginTop: 26, textAlign: 'left' }}>
              {order.items.map((item) => {
                const catalogBook = booksById.get(item.id);
                const cover = item.cover_path || catalogBook?.cover_path;
                return (
                  <div
                    key={item.id}
                    style={{
                      display: 'flex',
                      gap: 14,
                      alignItems: 'center',
                      padding: 12,
                      borderRadius: 10,
                      border: '1px solid var(--line)',
                      background: 'rgba(255,255,255,0.015)',
                    }}
                  >
                    <div
                      style={{
                        width: 54,
                        height: 81,
                        flexShrink: 0,
                        borderRadius: 3,
                        overflow: 'hidden',
                        background: 'var(--bg)',
                        border: '1px solid var(--line)',
                      }}
                    >
                      {cover ? (
                        <img
                          src={mediaUrl(cover)}
                          alt=""
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                      ) : null}
                    </div>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ fontWeight: 600, fontSize: 14.5 }}>{item.title}</div>
                      <div style={{ color: 'var(--muted)', fontSize: 12.5, marginTop: 4 }}>
                        {item.author || catalogBook?.author || 'TICU'}
                      </div>
                      <div style={{ marginTop: 10 }}>
                        <PurchaseButtons bookId={item.id} compact />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        ) : failed ? (
          <p style={{ color: 'var(--muted)', marginTop: 14, fontSize: 16, lineHeight: 1.65 }}>
            No money was taken. You can retry the payment from your orders or purchases page.
          </p>
        ) : (
          <p style={{ color: 'var(--muted)', marginTop: 14, fontSize: 16, lineHeight: 1.65 }}>
            {slow
              ? 'PayFast is taking a little longer to confirm. Your books unlock automatically — check My Purchases in a moment.'
              : 'We are confirming your payment with PayFast. Your books unlock automatically as soon as the confirmation lands — usually within a few seconds.'}
          </p>
        )}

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
            {status && !confirmed && !failed ? ' · confirming…' : ''}
          </p>
        )}

        {error && (
          <p style={{ color: '#fca5a5', marginTop: 16, fontSize: 13.5 }}>
            {error}{' '}
            <a href={`/auth/signin?callback=/payment/success?order_id=${orderId}`} style={{ color: 'var(--sky)' }}>
              Sign in
            </a>
          </p>
        )}

        <div style={{ display: 'flex', gap: 12, marginTop: 30, flexWrap: 'wrap', justifyContent: 'center' }}>
          <a className="btn" href="/auth/purchases">
            Open My Purchases
          </a>
          <a className="btn ghost" href="/library">
            Go to library
          </a>
          {failed && (
            <a className="btn ghost" href="/auth/orders">
              Retry payment
            </a>
          )}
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
