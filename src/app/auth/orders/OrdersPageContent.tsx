'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { api } from '@/lib/api';
import { initiatePayFast, submitPayFastForm } from '@/lib/payfast';

interface OrderItem {
  id: number;
  title: string;
  quantity: number;
  price: number;
}

interface Order {
  id: number;
  status: string;
  total: number | string;
  currency: string;
  created_at: string;
  payment_method?: string;
  delivery_email?: string | null;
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

function statusStyle(status: string) {
  if (status === 'completed') return { color: '#4ade80', border: 'rgba(74,222,128,0.35)', bg: 'rgba(74,222,128,0.1)' };
  if (status === 'failed') return { color: '#f87171', border: 'rgba(248,113,113,0.35)', bg: 'rgba(248,113,113,0.1)' };
  if (status === 'refunded') return { color: '#c084fc', border: 'rgba(192,132,252,0.35)', bg: 'rgba(192,132,252,0.1)' };
  if (status === 'cancelled') return { color: '#94a3b8', border: 'rgba(148,163,184,0.35)', bg: 'rgba(148,163,184,0.1)' };
  return { color: 'var(--sky)', border: 'rgba(56,189,248,0.35)', bg: 'rgba(56,189,248,0.1)' };
}

export function OrdersPageContent() {
  const { user, loading: authLoading } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [payingId, setPayingId] = useState<number | null>(null);
  const [cancellingId, setCancellingId] = useState<number | null>(null);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError('');
    try {
      const res = await api.get<Order[]>(`/orders?user_id=${user.id}`);
      setOrders(Array.isArray(res?.data) ? res.data : []);
    } catch (e: any) {
      setError(e?.message || 'Could not load your orders.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!authLoading) load();
  }, [authLoading, load]);

  const pay = async (order: Order) => {
    setPayingId(order.id);
    setError('');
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
    try {
      await api.post(`/orders/${order.id}/cancel`, {});
      await load();
    } catch (e: any) {
      setError(e?.message || 'Could not cancel this order. Please try again.');
    } finally {
      setCancellingId(null);
    }
  };

  if (authLoading) {
    return (
      <div className="wrap" style={{ maxWidth: 800, marginTop: 40, color: 'var(--muted)' }}>
        Loading your orders…
      </div>
    );
  }

  if (!user) {
    return (
      <div className="wrap" style={{ maxWidth: 800, marginTop: 40 }}>
        <h1 style={{ font: '600 32px/1 var(--serif)', marginBottom: 8 }}>My Orders</h1>
        <p style={{ color: 'var(--muted)' }}>
          Please <a href="/auth/signin?callback=/auth/orders" style={{ color: 'var(--sky)' }}>sign in</a> to see your orders.
        </p>
      </div>
    );
  }

  return (
    <div className="wrap" style={{ maxWidth: 800, marginTop: 40, marginBottom: 80 }}>
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ font: '600 32px/1 var(--serif)', marginBottom: 8 }}>My Orders</h1>
          <p style={{ color: 'var(--muted)' }}>View and track your order history.</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button
            type="button"
            className="btn ghost"
            onClick={load}
            disabled={loading}
            style={{ opacity: loading ? 0.6 : 1, cursor: loading ? 'wait' : 'pointer' }}
          >
            {loading ? 'Refreshing…' : 'Refresh'}
          </button>
          <a className="btn ghost" href="/auth/purchases">My Purchases</a>
          <a className="btn" href="/library">Browse library</a>
        </div>
      </div>

      {error && (
        <div
          style={{
            marginTop: 24,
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

      {loading && orders.length === 0 ? (
        <p style={{ color: 'var(--muted)', padding: '40px 0' }}>Loading orders…</p>
      ) : orders.length === 0 ? (
        <div
          style={{
            marginTop: 28,
            padding: '36px 28px',
            borderRadius: 12,
            border: '1px dashed var(--line)',
            background: 'var(--bg-2)',
            textAlign: 'center',
          }}
        >
          <p style={{ color: 'var(--text)', fontWeight: 600 }}>No orders yet</p>
          <p style={{ color: 'var(--muted)', marginTop: 8, fontSize: 14 }}>
            Add a book from the library and it will show up here.
          </p>
          <a className="btn" href="/library" style={{ marginTop: 20, display: 'inline-flex' }}>
            Browse the library
          </a>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 14, marginTop: 28 }}>
          {orders.map((order) => {
            const badge = statusStyle(order.status);
            const items = Array.isArray(order.items) ? order.items : [];
            const pending = order.status === 'pending';
            return (
              <article
                key={order.id}
                style={{
                  background: 'var(--bg-2)',
                  border: '1px solid var(--line)',
                  borderRadius: 12,
                  padding: '18px 20px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                      <h2 style={{ font: '600 18px/1 var(--serif)' }}>Order #{order.id}</h2>
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          letterSpacing: '.08em',
                          textTransform: 'uppercase',
                          color: badge.color,
                          background: badge.bg,
                          border: `1px solid ${badge.border}`,
                          padding: '4px 8px',
                          borderRadius: 999,
                        }}
                      >
                        {order.status}
                      </span>
                    </div>
                    <p style={{ color: 'var(--muted)', fontSize: 13, marginTop: 8 }}>
                      {order.created_at ? new Date(order.created_at).toLocaleString() : '—'}
                      {' · '}
                      {items.length} {items.length === 1 ? 'title' : 'titles'}
                    </p>
                    {order.delivery_email && (
                      <p style={{ color: 'var(--muted)', fontSize: 12.5, marginTop: 4 }}>
                        Delivery: <span style={{ color: 'var(--text)' }}>{order.delivery_email}</span>
                      </p>
                    )}
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ font: '600 18px/1 var(--serif)' }}>{money(order.total, order.currency)}</div>
                    {pending && (
                      <div
                        style={{
                          display: 'flex',
                          gap: 8,
                          justifyContent: 'flex-end',
                          flexWrap: 'wrap',
                          marginTop: 10,
                        }}
                      >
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
                          {payingId === order.id ? 'Opening PayFast…' : 'Pay now'}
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
                    )}
                    {order.status === 'completed' && (
                      <div
                        style={{
                          display: 'flex',
                          gap: 8,
                          justifyContent: 'flex-end',
                          flexWrap: 'wrap',
                          marginTop: 10,
                        }}
                      >
                        <Link className="btn ghost" href={`/auth/receipts/${order.id}`}>
                          Receipt
                        </Link>
                        <a className="btn ghost" href="/auth/purchases">
                          Open books
                        </a>
                      </div>
                    )}
                  </div>
                </div>

                {items.length > 0 && (
                  <ul style={{ listStyle: 'none', padding: 0, margin: '14px 0 0', borderTop: '1px solid var(--line)' }}>
                    {items.map((item, index) => (
                      <li
                        key={`${order.id}-${item.id}-${index}`}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          gap: 12,
                          padding: '10px 0',
                          borderBottom: index === items.length - 1 ? 'none' : '1px solid var(--line)',
                          fontSize: 14,
                          color: 'var(--muted)',
                        }}
                      >
                        <span>
                          {item.title}
                          {item.quantity > 1 ? ` × ${item.quantity}` : ''}
                        </span>
                        <span style={{ color: 'var(--text)', whiteSpace: 'nowrap' }}>
                          {money(item.price * (item.quantity || 1), order.currency)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
