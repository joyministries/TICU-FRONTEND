'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import AdminLayout from '@/components/admin/AdminLayout';
import { api, mediaUrl } from '@/lib/api';
import { useLiveRefresh } from '@/lib/use-live-refresh';

type Book = {
  id: number; name: string; author?: string; cover_path?: string | null;
  prices?: Record<string, number>; is_active?: number | boolean;
  discount_percent?: number; is_new?: boolean;
};

const COVER_FALLBACK =
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='38' height='50'><rect width='38' height='50' rx='3' fill='%23f0ece3'/><path d='M11 15.5A2 2 0 0 1 13 13.5h12v23H13a2 2 0 0 0-2 2z' fill='none' stroke='%239a958a' stroke-width='1.4'/><path d='M11 15.5v23' stroke='%239a958a' stroke-width='1.4'/></svg>";

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="a-card a-card-pad">
      <div className="a-stat-label">{label}</div>
      <div className="a-stat-value">{value}</div>
    </div>
  );
}

function PriceCell({ book }: { book: Book }) {
  if (book.prices?.USD == null) return <>—</>;
  const base = Number(book.prices.USD);
  const discount = Number(book.discount_percent) || 0;
  const sale = Number((base * (1 - discount / 100)).toFixed(2));
  if (discount <= 0) return <>${base.toFixed(2)}</>;
  return (
    <span style={{ display: 'inline-flex', flexDirection: 'column', gap: 2 }}>
      <s style={{ color: 'var(--a-muted)', fontSize: 11 }}>${base.toFixed(2)}</s>
      <span>${sale.toFixed(2)}</span>
    </span>
  );
}

export default function AdminDashboardPage() {
  const [books, setBooks] = useState<Book[]>([]);
  const [counts, setCounts] = useState<{ categories: number; orders: number; users: number } | null>(null);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async (showError = false) => {
    try {
      const [booksRes, catsRes] = await Promise.all([api.getAdminBooks(), api.getCategories()]);
      setBooks(booksRes.data || []);
      const [ordersRes, usersRes] = await Promise.allSettled([
        api.get<any[]>('/admin/orders'),
        api.get<any[]>('/users'),
      ]);
      const orders = ordersRes.status === 'fulfilled' && Array.isArray(ordersRes.value.data) ? ordersRes.value.data.length : 0;
      const users = usersRes.status === 'fulfilled' && Array.isArray(usersRes.value.data) ? usersRes.value.data.length : 0;
      setCounts({ categories: (catsRes.data || []).length, orders, users });
      setError('');
    } catch (e: any) {
      if (showError) setError(e?.message || 'Could not load dashboard data.');
    }
  }, []);

  useEffect(() => {
    void loadDashboard(true);
  }, [loadDashboard]);

  useLiveRefresh(() => loadDashboard(false), 10000);

  const recent = books.slice(0, 5);

  return (
    <AdminLayout>
      <div className="a-page-head">
        <div>
          <p className="a-eyebrow">Overview</p>
          <h1 className="a-title">Dashboard</h1>
          <p className="a-subtitle">Manage your catalog, categories and prices.</p>
        </div>
        <div className="a-row">
          <Link className="a-btn a-btn-secondary" href="/" target="_blank">View store</Link>
          <Link className="a-btn a-btn-primary" href="/admin/books?new=1">Add book</Link>
        </div>
      </div>

      {error && <div className="a-err">{error}</div>}

      <div className="a-stats">
        <Stat label="Books" value={books.length} />
        <Stat label="Categories" value={counts ? counts.categories : '—'} />
        <Stat label="Orders" value={counts ? counts.orders : '—'} />
        <Stat label="Users" value={counts ? counts.users : '—'} />
      </div>

      <div className="a-grid-2" style={{ alignItems: 'start' }}>
        <div className="a-card">
          <div className="a-card-head">
            <span className="a-card-title">Recent books</span>
            <Link href="/admin/books" className="a-btn a-btn-ghost a-btn-sm" style={{ marginLeft: 'auto' }}>Manage</Link>
          </div>
          {recent.length === 0 ? (
            <div className="a-empty">No books yet. Use “Add book” to create your first title.</div>
          ) : (
            <div className="a-table-scroll">
              <table className="a-table">
                <thead>
                  <tr><th></th><th>Title</th><th>Price</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {recent.map((b) => (
                    <tr key={b.id}>
                      <td style={{ width: 54 }}>
                        {b.cover_path
                          ? <img src={mediaUrl(b.cover_path)} alt="" className="a-thumb" onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = COVER_FALLBACK; }} />
                          : <div className="a-thumb" />}
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600, color: 'var(--a-ink)' }}>
                          <span>{b.name}</span>
                          {b.is_new && <span className="a-badge a-badge-warning">New</span>}
                        </div>
                        <div className="a-mono" style={{ fontSize: 11, color: 'var(--a-muted)' }}>{b.author || '—'}</div>
                      </td>
                      <td className="a-mono"><PriceCell book={b} /></td>
                      <td>
                        {b.is_active
                          ? <span className="a-badge a-badge-success">Active</span>
                          : <span className="a-badge a-badge-neutral">Hidden</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="a-card">
          <div className="a-card-head"><span className="a-card-title">Quick actions</span></div>
          <div className="a-card-pad" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <Link className="a-btn a-btn-primary" href="/admin/books?new=1">Add a new book</Link>
            <Link className="a-btn a-btn-secondary" href="/admin/sales">View sales report</Link>
            <Link className="a-btn a-btn-secondary" href="/admin/categories?new=1">Create a category</Link>
            <Link className="a-btn a-btn-secondary" href="/admin/books">Edit prices &amp; covers</Link>
            <p className="a-hint" style={{ marginTop: 6 }}>
              Prices are set per currency on each book. Upload a cover image or paste an image URL.
            </p>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
