'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { api, mediaUrl } from '@/lib/api';
import { getCatalog, type CatalogBook } from '@/lib/catalog';
import { initiatePayFast, submitPayFastForm } from '@/lib/payfast';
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
  created_at: string;
  delivery_email?: string | null;
  email_resend_count?: number;
  items: OrderItem[];
}

function money(value: number | string, currency: string) {
  const amount = Number(value || 0);
  try {
    return new Intl.NumberFormat('en', {
      style: 'currency',
      currency: currency || 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency || 'USD'} ${amount.toFixed(2)}`;
  }
}

export function PurchasesPageContent() {
  const { user, loading: authLoading } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [books, setBooks] = useState<CatalogBook[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [payingId, setPayingId] = useState<number | null>(null);
  const [cancellingId, setCancellingId] = useState<number | null>(null);
  const [resendingId, setResendingId] = useState<number | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError('');
    try {
      const [ordersRes, catalog] = await Promise.all([
        api.get<Order[]>(`/orders?user_id=${user.id}`),
        getCatalog().catch(() => [] as CatalogBook[]),
      ]);
      setOrders(Array.isArray(ordersRes?.data) ? ordersRes.data : []);
      setBooks(Array.isArray(catalog) ? catalog : []);
    } catch (e: any) {
      setError(e?.message || 'Could not load your purchases.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!authLoading) load();
  }, [authLoading, load]);

  const booksById = useMemo(() => {
    const map = new Map<number, CatalogBook>();
    books.forEach((book) => map.set(book.id, book));
    return map;
  }, [books]);

  const completed = orders.filter((order) => order.status === 'completed');
  const pending = orders.filter((order) => order.status === 'pending');

  const pay = async (order: Order) => {
    setPayingId(order.id);
    setError('');
    setNotice('');
    try {
      const form = await initiatePayFast(order.id);
      submitPayFastForm(form);
    } catch (e: any) {
      setError(e?.message || 'Could not start the PayFast payment. Please try again.');
    } finally {
      setPayingId(null);
    }
  };

  const cancel = async (order: Order) => {
    if (!window.confirm(`Cancel order #${order.id}? The books will be removed from this order.`)) {
      return;
    }
    setCancellingId(order.id);
    setError('');
    setNotice('');
    try {
      await api.post(`/orders/${order.id}/cancel`, {});
      setNotice(`Order #${order.id} was cancelled.`);
      await load();
    } catch (e: any) {
      setError(e?.message || 'Could not cancel this order. Please try again.');
    } finally {
      setCancellingId(null);
    }
  };

  const resend = async (order: Order) => {
    if (Number(order.email_resend_count || 0) >= 1) {
      setNotice('Email resend limit reached. You can only resend this purchase email once.');
      return;
    }
    setResendingId(order.id);
    setError('');
    setNotice('');
    try {
      const res = await api.post<{ sent?: boolean }>(`/orders/${order.id}/resend-email`, {});
      if (res?.success) {
        setOrders((prev) =>
          prev.map((row) =>
            row.id === order.id
              ? { ...row, email_resend_count: Number(row.email_resend_count || 0) + 1 }
              : row
          )
        );
        setNotice(`Email sent to ${order.delivery_email || user?.email || 'your inbox'}.`);
      } else {
        setNotice(
          (res as any)?.error ||
            'Email delivery is not configured yet. Your books are still available here.'
        );
      }
    } catch (e: any) {
      if (e?.code === 'EMAIL_RESEND_LIMIT_REACHED') {
        setOrders((prev) =>
          prev.map((row) =>
            row.id === order.id ? { ...row, email_resend_count: 1 } : row
          )
        );
      }
      setNotice(e?.message || 'The email could not be sent. Your books are still available here.');
    } finally {
      setResendingId(null);
    }
  };

  if (authLoading) {
    return <p style={{ color: 'var(--muted)', marginTop: 40 }}>Loading your purchases…</p>;
  }

  if (!user) {
    return (
      <div style={{ marginTop: 40 }}>
        <h1 style={{ font: '600 32px/1 var(--serif)', marginBottom: 8 }}>My Purchases</h1>
        <p style={{ color: 'var(--muted)' }}>
          Please{' '}
          <a href="/auth/signin?callback=/auth/purchases" style={{ color: 'var(--sky)' }}>
            sign in
          </a>{' '}
          to see the books you own.
        </p>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 960, marginTop: 40, marginBottom: 80 }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          gap: 16,
          flexWrap: 'wrap',
        }}
      >
        <div>
          <p
            style={{
              color: 'var(--sky)',
              fontWeight: 600,
              letterSpacing: '.16em',
              textTransform: 'uppercase',
              fontSize: 11.5,
            }}
          >
            Library
          </p>
          <h1 style={{ font: '600 34px/1.05 var(--serif)', margin: '8px 0' }}>My Purchases</h1>
          <p style={{ color: 'var(--muted)' }}>
            Download or read every book you have paid for.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn ghost"
            onClick={load}
            disabled={loading}
            style={{ opacity: loading ? 0.6 : 1, cursor: loading ? 'wait' : 'pointer' }}
          >
            {loading ? 'Refreshing…' : 'Refresh'}
          </button>
          <a className="btn" href="/library">
            Browse library
          </a>
        </div>
      </div>

      {error && (
        <div
          style={{
            marginTop: 22,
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
      {notice && (
        <div
          style={{
            marginTop: 22,
            padding: '12px 16px',
            borderRadius: 8,
            background: 'rgba(56,189,248,0.1)',
            border: '1px solid rgba(56,189,248,0.35)',
            color: 'var(--sky)',
            fontSize: 14,
          }}
        >
          {notice}
        </div>
      )}

      {loading && orders.length === 0 ? (
        <p style={{ color: 'var(--muted)', padding: '40px 0' }}>Loading purchases…</p>
      ) : completed.length === 0 ? (
        <div
          style={{
            marginTop: 28,
            padding: '40px 28px',
            borderRadius: 12,
            border: '1px dashed var(--line)',
            background: 'var(--bg-2)',
            textAlign: 'center',
          }}
        >
          <p style={{ color: 'var(--text)', fontWeight: 600 }}>No purchased books yet</p>
          <p style={{ color: 'var(--muted)', marginTop: 8, fontSize: 14 }}>
            Once a payment is confirmed, the books appear here with download links.
          </p>
          <a className="btn" href="/library" style={{ marginTop: 20, display: 'inline-flex' }}>
            Browse the library
          </a>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 26, marginTop: 30 }}>
          {completed.map((order) => (
            <section
              key={order.id}
              style={{
                background: 'var(--bg-2)',
                border: '1px solid var(--line)',
                borderRadius: 14,
                padding: '20px 22px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: 14,
                  flexWrap: 'wrap',
                  borderBottom: '1px solid var(--line)',
                  paddingBottom: 14,
                }}
              >
                <div>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                    <h2 style={{ font: '600 19px/1 var(--serif)' }}>Order #{order.id}</h2>
                    <span
                      style={{
                        fontSize: 10.5,
                        fontWeight: 700,
                        letterSpacing: '.08em',
                        textTransform: 'uppercase',
                        color: '#4ade80',
                        background: 'rgba(74,222,128,0.1)',
                        border: '1px solid rgba(74,222,128,0.35)',
                        padding: '4px 8px',
                        borderRadius: 999,
                      }}
                    >
                      paid
                    </span>
                  </div>
                  <p style={{ color: 'var(--muted)', fontSize: 12.5, marginTop: 7 }}>
                    {order.created_at ? new Date(order.created_at).toLocaleDateString() : '—'}
                    {order.delivery_email ? ` · delivery email ${order.delivery_email}` : ''}
                  </p>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                  <span style={{ font: '600 16px/1 var(--serif)' }}>
                    {money(order.total, order.currency)}
                  </span>
                  <Link
                    className="btn ghost"
                    href={`/auth/receipts/${order.id}`}
                    style={{ height: 34, padding: '0 12px', fontSize: 12.5 }}
                  >
                    Receipt
                  </Link>
                  <button
                    type="button"
                    className="btn ghost"
                    onClick={() => resend(order)}
                    disabled={
                      resendingId === order.id || Number(order.email_resend_count || 0) >= 1
                    }
                    title={
                      Number(order.email_resend_count || 0) >= 1
                        ? 'Purchase email resend limit reached (one resend per order).'
                        : 'You can resend this purchase email once.'
                    }
                    style={{
                      height: 34,
                      padding: '0 12px',
                      fontSize: 12.5,
                      opacity:
                        resendingId === order.id || Number(order.email_resend_count || 0) >= 1
                          ? 0.6
                          : 1,
                      cursor:
                        resendingId === order.id
                          ? 'wait'
                          : Number(order.email_resend_count || 0) >= 1
                            ? 'not-allowed'
                            : 'pointer',
                    }}
                  >
                    {resendingId === order.id
                      ? 'Sending…'
                      : Number(order.email_resend_count || 0) >= 1
                        ? 'Email resent'
                        : 'Email again'}
                  </button>
                </div>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
                  gap: 14,
                  marginTop: 18,
                }}
              >
                {order.items.map((item) => {
                  const catalogBook = booksById.get(item.id);
                  const cover = item.cover_path || catalogBook?.cover_path;
                  return (
                    <article
                      key={`${order.id}-${item.id}`}
                      style={{
                        display: 'flex',
                        gap: 12,
                        padding: 12,
                        borderRadius: 10,
                        border: '1px solid var(--line)',
                        background: 'rgba(255,255,255,0.015)',
                      }}
                    >
                      <div
                        style={{
                          width: 58,
                          height: 87,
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
                        <div
                          style={{
                            fontWeight: 600,
                            color: 'var(--text)',
                            fontSize: 14,
                            lineHeight: 1.35,
                          }}
                        >
                          {item.title}
                        </div>
                        <div style={{ color: 'var(--muted)', fontSize: 12, marginTop: 4 }}>
                          {item.author || catalogBook?.author || 'TICU'}
                        </div>
                        <div style={{ marginTop: 10 }}>
                          <PurchaseButtons bookId={item.id} compact />
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      {pending.length > 0 && (
        <section style={{ marginTop: 34 }}>
          <h2 style={{ font: '600 22px/1.1 var(--serif)', marginBottom: 12 }}>Awaiting payment</h2>
          <div style={{ display: 'grid', gap: 12 }}>
            {pending.map((order) => (
              <div
                key={order.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 14,
                  flexWrap: 'wrap',
                  background: 'var(--bg-2)',
                  border: '1px solid var(--line)',
                  borderRadius: 10,
                  padding: '14px 16px',
                }}
              >
                <div>
                  <div style={{ fontWeight: 600 }}>Order #{order.id}</div>
                  <div style={{ color: 'var(--muted)', fontSize: 12.5, marginTop: 4 }}>
                    {order.items.map((item) => item.title).join(', ')}
                    {order.delivery_email ? ` · ${order.delivery_email}` : ''}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => pay(order)}
                    disabled={payingId === order.id || cancellingId === order.id}
                    style={{
                      opacity: payingId === order.id ? 0.6 : 1,
                      cursor: payingId === order.id ? 'wait' : 'pointer',
                    }}
                  >
                    {payingId === order.id ? 'Opening PayFast…' : 'Complete payment'}
                  </button>
                  <button
                    type="button"
                    className="btn ghost"
                    onClick={() => cancel(order)}
                    disabled={payingId === order.id || cancellingId === order.id}
                    style={{
                      opacity: cancellingId === order.id ? 0.6 : 1,
                      cursor: cancellingId === order.id ? 'wait' : 'pointer',
                    }}
                  >
                    {cancellingId === order.id ? 'Cancelling…' : 'Cancel order'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
