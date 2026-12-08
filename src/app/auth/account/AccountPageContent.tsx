'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { api } from '@/lib/api';

function getStatusStyles(status: string) {
  const styles: Record<string, { background: string; color: string }> = {
    completed: { background: 'rgba(16,185,129,0.2)', color: '#10b981' },
    pending: { background: 'rgba(245,158,11,0.2)', color: '#f59e0b' },
    failed: { background: 'rgba(239,68,68,0.2)', color: '#ef4444' },
  };
  return styles[status] || styles.pending;
}

function formatCurrency(amount: number, currency: string) {
  return new Intl.NumberFormat('en', { style: 'currency', currency }).format(amount);
}

export function AccountPageContent() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/auth/signin?callback=/auth/account');
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    if (user) {
      fetchOrders();
    }
  }, [user]);

  const fetchOrders = async () => {
    if (!user) return;
    try {
      const response = await api.get<any[]>(`/external/purchase?user_id=${user.id}`);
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
        <h1 style={{ font: '600 32px/1 var(--serif)', marginBottom: 8 }}>My Account</h1>
        <p style={{ color: 'var(--muted)' }}>Manage your account and view order history</p>
      </div>

      <section style={{ marginBottom: 40 }}>
        <h2 style={{ font: '600 20px/1 var(--serif)', marginBottom: 16 }}>Account Information</h2>
        <div style={{ background: 'var(--bg-2)', border: '1px solid var(--line)', borderRadius: 12, padding: 24 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
            <div>
              <label style={{ display: 'block', fontSize: 12, color: 'var(--muted)', marginBottom: 4, textTransform: 'uppercase' }}>Name</label>
              <p style={{ font: '600 16px/1 var(--serif)' }}>{user.first_name} {user.last_name}</p>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, color: 'var(--muted)', marginBottom: 4, textTransform: 'uppercase' }}>Username</label>
              <p style={{ font: '600 16px/1 var(--serif)' }}>{user.username}</p>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, color: 'var(--muted)', marginBottom: 4, textTransform: 'uppercase' }}>Email</label>
              <p style={{ font: '600 16px/1 var(--serif)' }}>{user.email}</p>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, color: 'var(--muted)', marginBottom: 4, textTransform: 'uppercase' }}>Member since</label>
              <p style={{ font: '600 16px/1 var(--serif)' }}>{new Date(user.created_at).toLocaleDateString()}</p>
            </div>
          </div>
        </div>
      </section>

      <section>
        <h2 style={{ font: '600 20px/1 var(--serif)', marginBottom: 16 }}>Order History</h2>
        {loading ? (
          <p style={{ color: 'var(--muted)', textAlign: 'center', padding: 40 }}>Loading orders...</p>
        ) : error ? (
          <p style={{ color: '#ef4444', textAlign: 'center', padding: 40 }}>{error}</p>
        ) : orders.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 40, color: 'var(--muted)' }}>
            <p>No orders yet</p>
            <a href="/" className="btn" style={{ display: 'inline-block', marginTop: 16 }}>Browse books</a>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {orders.map((order: any) => {
              const statusStyle = getStatusStyles(order.status);
              
              return (
                <div key={order.id} style={{ background: 'var(--bg-2)', border: '1px solid var(--line)', borderRadius: 12, padding: 20 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 12 }}>
                    <div>
                      <span style={{ font: '600 16px/1 var(--serif)' }}>Order #{order.id}</span>
                      <span style={{ marginLeft: 12, padding: '4px 8px', borderRadius: 4, fontSize: 12, fontWeight: 600, ...statusStyle }}>
                        {order.status}
                      </span>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ font: '600 18px/1 var(--serif)', color: 'var(--sky)' }}>
                        {new Intl.NumberFormat('en', { style: 'currency', currency: order.currency }).format(order.total)}
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--muted)' }}>
                        {new Date(order.created_at).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {order.items?.map((item: any) => (
                      <span key={item.id} style={{ padding: '4px 12px', background: 'var(--bg)', border: '1px solid var(--line)', borderRadius: 4, fontSize: 14 }}>
                        {item.title} × {item.quantity}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}