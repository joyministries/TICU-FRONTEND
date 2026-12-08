'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { api } from '@/lib/api';

export default function OrdersPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/auth/signin?callback=/auth/orders');
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    if (user) {
      fetchOrders();
    }
  }, [user]);

  const fetchOrders = async () => {
    try {
      const response = await api.get(`/external/purchase?user_id=${user.id}`);
      if (response.success) {
        setOrders(response.data);
      }
    } catch (err: any) {
      setError('Failed to load orders');
    } finally {
      setLoading(false);
    }
  };

  if (authLoading || (!user && !authLoading)) {
    return <div style={{ padding: 40, textAlign: 'center', color: 'var(--muted)' }}>Loading...</div>;
  }

  if (!user) return null;

  return (
    <main className="wrap" style={{ maxWidth: 800, marginTop: 40, marginBottom: 80 }}>
      <div style={{ marginBottom: 32 }}>
        <h1 style={{ font: '600 32px/1 var(--serif)', marginBottom: 8 }}>My Orders</h1>
        <p style={{ color: 'var(--muted)' }}>View and track your order history</p>
      </div>

      {loading ? (
        <p style={{ color: 'var(--muted)', textAlign: 'center', padding: 40 }}>Loading orders...</p>
      ) : error ? (
        <p style={{ color: '#ef4444', textAlign: 'center', padding: 40 }}>{error}</p>
      ) : orders.length === 0 ? (
        <div style={{ textAlign: 'center', padding: 60, color: 'var(--muted)' }}>
          <p style={{ fontSize: 18, marginBottom: 16 }}>No orders yet</p>
          <p style={{ marginBottom: 24 }}>When you make a purchase, it will appear here.</p>
          <a href="/" className="btn">Browse books</a>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {orders.map((order: any) => (
            <div key={order.id} style={{ background: 'var(--bg-2)', border: '1px solid var(--line)', borderRadius: 12, padding: 24 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16, marginBottom: 16 }}>
                <div>
                  <span style={{ font: '600 18px/1 var(--serif)' }}>Order #{order.id}</span>
                  <span style={{ marginLeft: 12, padding: '4px 10px', borderRadius: 6, fontSize: 12, fontWeight: 600,
                    background: order.status === 'completed' ? 'rgba(16,185,129,0.2)' : 
                          order.status === 'pending' ? 'rgba(245,158,11,0.2)' : 'rgba(239,68,68,0.2)',
                    color: order.status === 'completed' ? '#10b981' : 
                          order.status === 'pending' ? '#f59e0b' : '#ef4444'
                  }}>
                    {order.status}
                  </span>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ font: '600 22px/1 var(--serif)', color: 'var(--sky)' }}>
                    {new Intl.NumberFormat('en', { style: 'currency', currency: order.currency }).format(order.total)}
                  </div>
                  <div style={{ fontSize: 13, color: 'var(--muted)', marginTop: 4 }}>
                    Placed {new Date(order.created_at).toLocaleDateString()}
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
                {order.items?.map((item: any) => (
                  <div key={item.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', background: 'var(--bg)', border: '1px solid var(--line)', borderRadius: 8 }}>
                    <span style={{ font: '500 14px/1 var(--serif)' }}>{item.title}</span>
                    <span style={{ color: 'var(--muted)', fontSize: 14 }}>× {item.quantity}</span>
                    <span style={{ font: '600 14px/1 var(--serif)', color: 'var(--sky)' }}>
                      {new Intl.NumberFormat('en', { style: 'currency', currency: order.currency }).format(item.line_total || item.price * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>
              <div style={{ borderTop: '1px solid var(--line)', paddingTop: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ fontSize: 14, color: 'var(--muted)' }}>
                  {order.status === 'completed' && <span style={{ color: '#10b981' }}>✓ Completed</span>}
                  {order.status === 'pending' && <span style={{ color: '#f59e0b' }}>⏳ Awaiting payment</span>}
                  {order.status === 'failed' && <span style={{ color: '#ef4444' }}>✗ Failed</span>}
                </div>
                <div style={{ display: 'flex', gap: 12, fontSize: 14 }}>
                  <span>{new Intl.NumberFormat('en', { style: 'currency', currency: order.currency }).format(order.total)}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div style={{ textAlign: 'center', padding: 60, color: 'var(--muted)' }}>
          <p style={{ fontSize: 18, marginBottom: 16 }}>No orders yet</p>
          <p style={{ marginBottom: 24 }}>When you make a purchase, it will appear here.</p>
          <a href="/" className="btn">Browse books</a>
        </div>
      )}
    </main>
  );
}