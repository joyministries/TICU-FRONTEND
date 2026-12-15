'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import AdminLayout from '@/components/admin/AdminLayout';
import BookForm, { type AdminBook } from '@/components/admin/BookForm';
import { api, mediaUrl } from '@/lib/api';

type Category = { id: number; name: string };
type Book = AdminBook & {
  id: number;
  categories?: { id: number; name: string }[];
  purchase_count?: number;
  order_count?: number;
};

const COVER_FALLBACK =
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='38' height='50'><rect width='38' height='50' rx='3' fill='%23f0ece3'/><path d='M11 15.5A2 2 0 0 1 13 13.5h12v23H13a2 2 0 0 0-2 2z' fill='none' stroke='%239a958a' stroke-width='1.4'/><path d='M11 15.5v23' stroke='%239a958a' stroke-width='1.4'/></svg>";

function statusBadges(b: Book) {
  return (
    <span className="a-row" style={{ gap: 5, flexWrap: 'wrap' }}>
      {b.is_active
        ? <span className="a-badge a-badge-success">Active</span>
        : <span className="a-badge a-badge-neutral">Hidden</span>}
      {!!b.is_featured && <span className="a-badge a-badge-warning">Featured</span>}
      {!!b.is_free && <span className="a-badge a-badge-neutral">Free</span>}
    </span>
  );
}

export default function AdminBooksPage() {
  const [books, setBooks] = useState<Book[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Book | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [discountDrafts, setDiscountDrafts] = useState<Record<number, string>>({});
  const [savingDiscountId, setSavingDiscountId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [b, c] = await Promise.all([api.getAdminBooks(), api.getCategories()]);
      setBooks(b.data || []);
      setCategories(c.data || []);
    } catch (e: any) {
      setError(e?.message || 'Could not load books.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('new')) {
      setEditing(null);
      setShowForm(true);
    }
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return books;
    return books.filter((b) =>
      (b.name || '').toLowerCase().includes(q) ||
      (b.author || '').toLowerCase().includes(q) ||
      (b.isbn || '').toLowerCase().includes(q)
    );
  }, [books, search]);

  const openNew = () => { setEditing(null); setShowForm(true); };
  const openEdit = (b: Book) => { setEditing(b); setShowForm(true); };

  const onSaved = () => {
    setShowForm(false);
    setEditing(null);
    load();
  };

  const remove = async (b: Book) => {
    if (!window.confirm(`Delete “${b.name}”? This cannot be undone.`)) return;
    setDeletingId(b.id);
    setError('');
    try {
      await api.deleteBook(b.id);
      setBooks((prev) => prev.filter((x) => x.id !== b.id));
    } catch (e: any) {
      setError(e?.message || 'Delete failed.');
    } finally {
      setDeletingId(null);
    }
  };

  const currentDiscount = (b: Book) => Math.min(90, Math.max(0, Number(b.discount_percent) || 0));
  const draftFor = (b: Book) =>
    discountDrafts[b.id] ?? String(currentDiscount(b));

  const saveDiscount = async (b: Book) => {
    const raw = discountDrafts[b.id] ?? String(currentDiscount(b));
    const parsed = Number(raw);
    const value = Number.isFinite(parsed)
      ? Math.min(90, Math.max(0, Math.round(parsed)))
      : 0;

    setSavingDiscountId(b.id);
    setError('');
    try {
      const res = await api.updateBook(b.id, { discount_percent: value });
      setBooks((prev) =>
        prev.map((x) => (x.id === b.id ? { ...x, ...res.data } : x))
      );
      setDiscountDrafts((prev) => {
        const next = { ...prev };
        delete next[b.id];
        return next;
      });
    } catch (e: any) {
      setError(e?.message || 'Could not save the discount.');
    } finally {
      setSavingDiscountId(null);
    }
  };

  return (
    <AdminLayout>
      <div className="a-page-head">
        <div>
          <p className="a-eyebrow">Catalog</p>
          <h1 className="a-title">Books</h1>
          <p className="a-subtitle">Add titles, set prices, give a percentage discount per book, and publish to the store.</p>
        </div>
        <button className="a-btn a-btn-primary" onClick={openNew}>Add book</button>
      </div>

      {error && <div className="a-err">{error}</div>}

      <div className="a-row" style={{ marginBottom: 14, justifyContent: 'space-between' }}>
        <input
          className="a-input"
          style={{ maxWidth: 320 }}
          placeholder="Search by title, author or ISBN…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <span className="a-hint">{filtered.length} of {books.length} titles</span>
      </div>

      <p className="a-hint" style={{ marginTop: -4, marginBottom: 14 }}>
        To give a discount, type a percentage in the <strong>Discount</strong> column and press <strong>Save</strong>.
        0 means no discount; the maximum is 90%.
      </p>

      <div className="a-table-wrap">
        <div className="a-table-scroll">
          <table className="a-table">
            <thead>
              <tr>
                <th style={{ width: 54 }}></th>
                <th>Title</th>
                <th>Category</th>
                <th>Price</th>
                <th style={{ width: 170 }}>Discount</th>
                <th>Sold</th>
                <th>Status</th>
                <th style={{ width: 140 }}></th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} className="a-empty">Loading books…</td></tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="a-empty">
                    {books.length === 0
                      ? 'No books yet. Click “Add book” to create your first title.'
                      : 'No titles match your search.'}
                  </td>
                </tr>
              ) : (
                filtered.map((b) => {
                  const catNames = (b.categories && b.categories.length)
                    ? b.categories.map((c) => c.name).join(', ')
                    : categories.find((c) => c.id === Number(b.category_id))?.name || '—';
                  const usdPrice = Number(b.prices?.USD ?? 0);
                  const discount = Number(b.discount_percent) || 0;
                  const salePrice = Number((usdPrice * (1 - discount / 100)).toFixed(2));
                  return (
                    <tr key={b.id}>
                      <td>
                        {b.cover_path
                          ? <img src={mediaUrl(b.cover_path)} alt="" className="a-thumb" onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = COVER_FALLBACK; }} />
                          : <div className="a-thumb" />}
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600, color: 'var(--a-ink)' }}>
                          <span>{b.name}</span>
                          {b.is_new && <span className="a-badge a-badge-warning">New</span>}
                        </div>
                        <div className="a-mono" style={{ fontSize: 11, color: 'var(--a-muted)' }}>
                          {b.author || '—'}{b.format ? ` · ${b.format}` : ''}
                        </div>
                      </td>
                      <td>{catNames}</td>
                      <td className="a-mono">
                        {b.is_free ? (
                          'Free'
                        ) : b.prices?.USD != null ? (
                          discount > 0 ? (
                            <div>
                              <div style={{ color: 'var(--a-muted)', fontSize: 11, textDecoration: 'line-through' }}>
                                ${usdPrice.toFixed(2)}
                              </div>
                              <div>${salePrice.toFixed(2)}</div>
                              <div className="a-hint" style={{ fontSize: 10 }}>{discount}% off</div>
                            </div>
                          ) : (
                            `$${usdPrice.toFixed(2)}`
                          )
                        ) : (
                          '—'
                        )}
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <input
                            className="a-input"
                            type="number"
                            min="0"
                            max="90"
                            step="1"
                            inputMode="numeric"
                            value={draftFor(b)}
                            onChange={(e) => setDiscountDrafts((prev) => ({ ...prev, [b.id]: e.target.value }))}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                saveDiscount(b);
                              }
                            }}
                            aria-label={`Discount percent for ${b.name}`}
                            title="Type a percentage discount (0–90) and press Save."
                            disabled={savingDiscountId === b.id}
                            style={{ width: 64, padding: '5px 7px', fontSize: 12.5 }}
                          />
                          <span className="a-hint" style={{ fontSize: 11 }}>%</span>
                          <button
                            type="button"
                            className="a-btn a-btn-secondary a-btn-sm"
                            onClick={() => saveDiscount(b)}
                            disabled={savingDiscountId === b.id}
                            style={{ height: 28, padding: '0 8px', fontSize: 11.5 }}
                          >
                            {savingDiscountId === b.id ? 'Saving…' : 'Save'}
                          </button>
                        </div>
                        <div className="a-hint" style={{ fontSize: 10.5, marginTop: 3 }}>
                          {discount > 0 ? `${discount}% off` : 'No discount'}
                        </div>
                      </td>
                      <td
                        className="a-mono"
                        title={
                          b.order_count != null
                            ? `${b.order_count} completed order${b.order_count === 1 ? '' : 's'}`
                            : undefined
                        }
                      >
                        {b.purchase_count != null ? b.purchase_count : '—'}
                      </td>
                      <td>{statusBadges(b)}</td>
                      <td>
                        <div className="a-row" style={{ gap: 6, justifyContent: 'flex-end' }}>
                          <button className="a-btn a-btn-secondary a-btn-sm" onClick={() => openEdit(b)}>Edit</button>
                          <button
                            className="a-btn a-btn-ghost a-btn-sm"
                            style={{ color: 'var(--a-danger)' }}
                            disabled={deletingId === b.id}
                            onClick={() => remove(b)}
                          >
                            {deletingId === b.id ? 'Deleting…' : 'Delete'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <p className="a-hint" style={{ marginTop: 12 }}>
        Need a new category first? <Link href="/admin/categories" style={{ color: 'var(--a-navy)', fontWeight: 600 }}>Manage categories</Link>.
      </p>

      {showForm && (
        <BookForm
          book={editing}
          categories={categories}
          onClose={() => { setShowForm(false); setEditing(null); }}
          onSaved={onSaved}
        />
      )}
    </AdminLayout>
  );
}
