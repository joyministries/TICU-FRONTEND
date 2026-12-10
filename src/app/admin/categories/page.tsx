'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import AdminLayout from '@/components/admin/AdminLayout';
import { api } from '@/lib/api';

type Category = {
  id: number;
  name: string;
  description?: string | null;
  color?: string | null;
  type?: string | null;
  sort_order?: number | null;
};

const EMPTY = { name: '', description: '', color: '#0f1b2b', type: 'general', sort_order: '0' };

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ ...EMPTY });
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const nameRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getCategories();
      setCategories(res.data || []);
    } catch (e: any) {
      setError(e?.message || 'Could not load categories.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('new')) {
      nameRef.current?.focus();
    }
  }, []);

  const reset = () => { setForm({ ...EMPTY }); setEditingId(null); };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!form.name.trim()) { setError('Category name is required.'); return; }
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        description: form.description || undefined,
        color: form.color || undefined,
        type: form.type || undefined,
        sort_order: Number(form.sort_order) || 0,
      };
      if (editingId) {
        await api.updateCategory(editingId, payload);
      } else {
        await api.createCategory(payload);
      }
      reset();
      await load();
    } catch (e: any) {
      setError(e?.message || 'Could not save category.');
    } finally {
      setSaving(false);
    }
  };

  const edit = (c: Category) => {
    setEditingId(c.id);
    setForm({
      name: c.name,
      description: c.description || '',
      color: c.color || '#0f1b2b',
      type: c.type || 'general',
      sort_order: String(c.sort_order ?? 0),
    });
    nameRef.current?.focus();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const remove = async (c: Category) => {
    if (!window.confirm(`Delete category “${c.name}”? Books keep their other categories.`)) return;
    setDeletingId(c.id);
    setError('');
    try {
      await api.deleteCategory(c.id);
      setCategories((prev) => prev.filter((x) => x.id !== c.id));
      if (editingId === c.id) reset();
    } catch (e: any) {
      setError(e?.message || 'Delete failed.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <AdminLayout>
      <div className="a-page-head">
        <div>
          <p className="a-eyebrow">Catalog</p>
          <h1 className="a-title">Categories</h1>
          <p className="a-subtitle">Group books so shoppers can browse the store.</p>
        </div>
      </div>

      {error && <div className="a-err">{error}</div>}

      <div className="a-grid-2" style={{ alignItems: 'start' }}>
        <div className="a-card">
          <div className="a-card-head">
            <span className="a-card-title">{editingId ? 'Edit category' : 'New category'}</span>
            {editingId && (
              <button className="a-btn a-btn-ghost a-btn-sm" style={{ marginLeft: 'auto' }} onClick={reset}>
                Cancel
              </button>
            )}
          </div>
          <form className="a-card-pad" onSubmit={submit}>
            <div className="a-field">
              <label className="a-label">Name *</label>
              <input
                ref={nameRef}
                className="a-input"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Faith, Business, Kids"
              />
            </div>
            <div className="a-field">
              <label className="a-label">Description</label>
              <input
                className="a-input"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Short description shown under the name"
              />
            </div>
            <div className="a-grid-2">
              <div className="a-field">
                <label className="a-label">Accent color</label>
                <div className="a-row">
                  <input
                    type="color"
                    value={form.color}
                    onChange={(e) => setForm({ ...form, color: e.target.value })}
                    style={{ width: 40, height: 36, padding: 2, border: '1px solid var(--a-line)', borderRadius: 8, background: '#fff' }}
                  />
                  <input
                    className="a-input a-mono"
                    value={form.color}
                    onChange={(e) => setForm({ ...form, color: e.target.value })}
                  />
                </div>
              </div>
              <div className="a-field">
                <label className="a-label">Sort order</label>
                <input
                  className="a-input"
                  type="number"
                  value={form.sort_order}
                  onChange={(e) => setForm({ ...form, sort_order: e.target.value })}
                />
              </div>
            </div>
            <button className="a-btn a-btn-primary" type="submit" disabled={saving} style={{ width: '100%' }}>
              {saving ? 'Saving…' : editingId ? 'Save changes' : 'Create category'}
            </button>
          </form>
        </div>

        <div className="a-table-wrap">
          <div className="a-table-scroll">
            <table className="a-table">
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Type</th>
                  <th>Order</th>
                  <th style={{ width: 130 }}></th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={4} className="a-empty">Loading categories…</td></tr>
                ) : categories.length === 0 ? (
                  <tr><td colSpan={4} className="a-empty">No categories yet. Create one on the left.</td></tr>
                ) : (
                  categories.map((c) => (
                    <tr key={c.id}>
                      <td>
                        <div className="a-row" style={{ gap: 9 }}>
                          <span
                            aria-hidden
                            style={{
                              width: 12, height: 12, borderRadius: 3, flexShrink: 0,
                              background: c.color || '#0f1b2b',
                              border: '1px solid rgba(0,0,0,.08)',
                            }}
                          />
                          <div>
                            <div style={{ fontWeight: 600, color: 'var(--a-ink)' }}>{c.name}</div>
                            {c.description && (
                              <div style={{ fontSize: 11.5, color: 'var(--a-muted)' }}>{c.description}</div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="a-mono" style={{ fontSize: 11.5 }}>{c.type || 'general'}</td>
                      <td className="a-mono">{c.sort_order ?? 0}</td>
                      <td>
                        <div className="a-row" style={{ gap: 6, justifyContent: 'flex-end' }}>
                          <button className="a-btn a-btn-secondary a-btn-sm" onClick={() => edit(c)}>Edit</button>
                          <button
                            className="a-btn a-btn-ghost a-btn-sm"
                            style={{ color: 'var(--a-danger)' }}
                            disabled={deletingId === c.id}
                            onClick={() => remove(c)}
                          >
                            {deletingId === c.id ? '…' : 'Delete'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
