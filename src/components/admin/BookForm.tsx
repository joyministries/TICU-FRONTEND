'use client';

import { useState } from 'react';
import { api, mediaUrl } from '@/lib/api';
import { CURRENCIES, CURRENCY_NAMES, RATES } from '@/lib/data';

export type AdminBook = {
  id?: number;
  name?: string;
  author?: string;
  description?: string;
  short_description?: string;
  format?: string;
  isbn?: string;
  page_count?: number | string;
  language?: string;
  cover_path?: string;
  file_path?: string;
  category_id?: number | string;
  is_active?: number | boolean;
  is_featured?: number | boolean;
  is_free?: number | boolean;
  prices?: Record<string, number>;
  discount_percent?: number;
  is_new?: boolean;
  new_until?: string | null;
};

type Props = {
  book: AdminBook | null;
  categories: { id: number; name: string }[];
  onClose: () => void;
  onSaved: () => void;
};

const FORMATS = ['PDF', 'EPUB', 'PDF · EPUB'];

// Every title sells for the same price; local currencies are derived from USD.
const STANDARD_USD = 8.99;
const ZERO_DECIMAL = new Set(['KES', 'NGN', 'XOF', 'XAF']);

function convertedPrice(usd: number, currency: string): string {
  const value = usd * RATES[currency as keyof typeof RATES];
  return ZERO_DECIMAL.has(currency)
    ? String(Math.round(value))
    : String(Number(value.toFixed(2)));
}

function pricesFromUsd(usdValue: string): Record<string, string> {
  const out: Record<string, string> = { USD: usdValue };
  for (const c of CURRENCIES) {
    if (c === 'USD') continue;
    out[c] = usdValue.trim() === '' ? '' : convertedPrice(Number(usdValue) || 0, c);
  }
  return out;
}

function standardPrices(): Record<string, string> {
  return pricesFromUsd(String(STANDARD_USD));
}

export default function BookForm({ book, categories, onClose, onSaved }: Props) {
  const editing = !!book?.id;
  const [form, setForm] = useState({
    name: book?.name || '',
    author: book?.author || '',
    description: book?.description || '',
    short_description: book?.short_description || '',
    format: book?.format || 'PDF',
    isbn: book?.isbn || '',
    page_count: book?.page_count != null ? String(book.page_count) : '',
    language: book?.language || 'en',
    cover_path: book?.cover_path || '',
    file_path: book?.file_path || '',
    category_id: book?.category_id != null ? String(book.category_id) : '',
    is_active: book?.is_active === undefined ? true : !!book.is_active,
    is_featured: !!book?.is_featured,
    is_free: !!book?.is_free,
    discount_percent: book?.discount_percent != null ? String(book.discount_percent) : '0',
  });

  const [prices, setPrices] = useState<Record<string, string>>(() => {
    const defaults = !book?.id ? standardPrices() : null;
    const out: Record<string, string> = {};
    for (const c of CURRENCIES) {
      const v = book?.prices?.[c];
      out[c] = v != null ? String(v) : defaults ? defaults[c] : '';
    }
    return out;
  });

  const [saving, setSaving] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [error, setError] = useState('');

  const discountPercent = Math.min(90, Math.max(0, Number(form.discount_percent) || 0));
  const usdPrice = Number(prices.USD) || 0;
  const saleUsd = Number((usdPrice * (1 - discountPercent / 100)).toFixed(2));

  const set = (k: string, v: any) => setForm((f) => ({ ...f, [k]: v }));

  const upload = async (file: File, target: 'cover_path' | 'file_path') => {
    const setBusy = target === 'cover_path' ? setUploadingCover : setUploadingFile;
    setError('');
    setBusy(true);
    try {
      const res = await api.uploadFile(file);
      set(target, res.data.url);
    } catch (e: any) {
      setError(e?.message || 'Upload failed');
    } finally {
      setBusy(false);
    }
  };

  const handleSave = async () => {
    setError('');
    if (!form.name.trim()) {
      setError('Title is required.');
      return;
    }
    const priceObj: Record<string, number> = {};
    for (const c of CURRENCIES) {
      const raw = prices[c];
      if (raw !== '' && !Number.isNaN(Number(raw))) priceObj[c] = Number(raw);
    }
    if (priceObj.USD == null && !form.is_free) {
      setError('Set at least a USD price (or mark the book free).');
      return;
    }

    const payload = {
      ...form,
      page_count: form.page_count ? Number(form.page_count) : null,
      category_id: form.category_id ? Number(form.category_id) : null,
      prices: priceObj,
      discount_percent: discountPercent,
    };

    setSaving(true);
    try {
      if (editing && book?.id) {
        await api.updateBook(book.id, payload);
      } else {
        await api.createBook(payload);
      }
      onSaved();
    } catch (e: any) {
      setError(e?.message || 'Could not save book.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="a-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="a-modal" role="dialog" aria-modal="true" aria-label={editing ? 'Edit book' : 'Add book'}>
        <div className="a-modal-head">
          <div>
            <p className="a-eyebrow">{editing ? 'Edit title' : 'New title'}</p>
            <h2 className="a-card-title" style={{ marginTop: 2 }}>{editing ? form.name || 'Edit book' : 'Add a book'}</h2>
          </div>
          <button className="a-x" onClick={onClose} aria-label="Close">✕</button>
        </div>

        <div className="a-modal-body">
          {error && <div className="a-err">{error}</div>}

          <div className="a-field">
            <label className="a-label">Title *</label>
            <input className="a-input" value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g. Habits of Grace" />
          </div>

          <div className="a-grid-2">
            <div className="a-field">
              <label className="a-label">Author</label>
              <input className="a-input" value={form.author} onChange={(e) => set('author', e.target.value)} placeholder="Author name" />
            </div>
            <div className="a-field">
              <label className="a-label">Category</label>
              <select className="a-input" value={form.category_id} onChange={(e) => set('category_id', e.target.value)}>
                <option value="">— None —</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
          </div>

          <div className="a-field">
            <label className="a-label">Short description</label>
            <input className="a-input" value={form.short_description} onChange={(e) => set('short_description', e.target.value)} placeholder="One line shown on the card" />
          </div>

          <div className="a-field">
            <label className="a-label">Full description</label>
            <textarea className="a-input" value={form.description} onChange={(e) => set('description', e.target.value)} placeholder="What the book is about" />
          </div>

          <div className="a-grid-3">
            <div className="a-field">
              <label className="a-label">Format</label>
              <select className="a-input" value={form.format} onChange={(e) => set('format', e.target.value)}>
                {FORMATS.map((f) => <option key={f} value={f}>{f}</option>)}
              </select>
            </div>
            <div className="a-field">
              <label className="a-label">Language</label>
              <input className="a-input" value={form.language} onChange={(e) => set('language', e.target.value)} placeholder="en" />
            </div>
            <div className="a-field">
              <label className="a-label">Pages</label>
              <input className="a-input" type="number" value={form.page_count} onChange={(e) => set('page_count', e.target.value)} placeholder="0" />
            </div>
          </div>

          <div className="a-field">
            <label className="a-label">ISBN</label>
            <input className="a-input" value={form.isbn} onChange={(e) => set('isbn', e.target.value)} placeholder="Optional" />
          </div>

          {/* Cover */}
          <div className="a-field">
            <label className="a-label">Cover image</label>
            <div className="a-row" style={{ alignItems: 'flex-start' }}>
              {form.cover_path
                ? <img src={mediaUrl(form.cover_path)} alt="" className="a-thumb" style={{ width: 46, height: 60 }} />
                : <div className="a-thumb" style={{ width: 46, height: 60 }} />}
              <div style={{ flex: 1 }}>
                <input className="a-input" value={form.cover_path} onChange={(e) => set('cover_path', e.target.value)} placeholder="Paste image URL or upload →" style={{ marginBottom: 8 }} />
                <input type="file" accept="image/*" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0], 'cover_path')} />
                {uploadingCover && <span className="a-hint"> Uploading…</span>}
              </div>
            </div>
          </div>

          {/* Ebook file */}
          <div className="a-field">
            <label className="a-label">Ebook file (PDF/EPUB)</label>
            <input className="a-input" value={form.file_path} onChange={(e) => set('file_path', e.target.value)} placeholder="Paste file URL or upload →" style={{ marginBottom: 8 }} />
            <input type="file" accept=".pdf,.epub,application/pdf,application/epub+zip" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0], 'file_path')} />
            {uploadingFile && <span className="a-hint"> Uploading…</span>}
          </div>

          {/* Prices */}
          <div className="a-field">
            <label className="a-label">Prices per currency</label>
            <p className="a-hint" style={{ marginBottom: 8 }}>Change the US Dollar (USD) price and every other currency is recalculated automatically using the store conversion rates. You can still fine-tune any currency afterwards.</p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10 }}>
              {CURRENCIES.map((c) => (
                <div key={c}>
                  <label className="a-hint" style={{ display: 'block', marginBottom: 3 }}>{CURRENCY_NAMES[c]}</label>
                  <input
                    className="a-input"
                    type="number"
                    step="0.01"
                    value={prices[c]}
                    onChange={(e) => {
                      const value = e.target.value;
                      if (c === 'USD') {
                        setPrices((p) => ({ ...p, ...pricesFromUsd(value) }));
                      } else {
                        setPrices((p) => ({ ...p, [c]: value }));
                      }
                    }}
                    placeholder="0.00"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="a-field">
            <label className="a-label">Discount (%)</label>
            <div className="a-row" style={{ alignItems: 'center', gap: 12 }}>
              <input
                className="a-input"
                type="number"
                min="0"
                max="90"
                step="1"
                value={form.discount_percent}
                onChange={(e) => set('discount_percent', e.target.value)}
                style={{ maxWidth: 140 }}
              />
              <span className="a-hint">Applies to every currency</span>
            </div>
            <p className="a-hint" style={{ marginTop: 6 }}>
              {discountPercent > 0 && usdPrice > 0
                ? `USD sale price: $${saleUsd.toFixed(2)} (was $${usdPrice.toFixed(2)})`
                : 'Set 0 for no discount. The charged price is always recalculated by the server.'}
            </p>
          </div>

          <div className="a-row" style={{ gap: 20, marginTop: 4 }}>
            <label className="a-row" style={{ gap: 7, cursor: 'pointer' }}>
              <input type="checkbox" checked={form.is_active} onChange={(e) => set('is_active', e.target.checked)} /> Active
            </label>
            <label className="a-row" style={{ gap: 7, cursor: 'pointer' }}>
              <input type="checkbox" checked={form.is_featured} onChange={(e) => set('is_featured', e.target.checked)} /> Featured
            </label>
            <label className="a-row" style={{ gap: 7, cursor: 'pointer' }}>
              <input type="checkbox" checked={form.is_free} onChange={(e) => set('is_free', e.target.checked)} /> Free
            </label>
          </div>
        </div>

        <div className="a-modal-foot">
          <button className="a-btn a-btn-secondary" onClick={onClose} disabled={saving}>Cancel</button>
          <button className="a-btn a-btn-primary" onClick={handleSave} disabled={saving || uploadingCover || uploadingFile}>
            {saving ? 'Saving…' : editing ? 'Save changes' : 'Create book'}
          </button>
        </div>
      </div>
    </div>
  );
}
