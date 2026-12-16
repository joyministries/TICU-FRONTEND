'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCurrency } from '@/lib/currency-context';
import { useCart } from '@/lib/cart-context';
import { useAuth } from '@/lib/auth-context';
import { api, apiUrl, mediaUrl } from '@/lib/api';
import {
  getCachedCatalog,
  getCachedCategories,
  getCatalog,
  getCategories,
  type CatalogBook as Book,
  type CatalogCategory,
} from '@/lib/catalog';
import { formatMoney } from '@/lib/data';

type OwnedBook = {
  can_download: boolean;
  can_read_online: boolean;
  downloads_remaining?: number;
  limit_reached?: boolean;
  license_status?: string;
};

export default function Library({ preview = false }: { preview?: boolean }) {
  const { currency } = useCurrency();
  const router = useRouter();
  const { items, addItem } = useCart();
  const { user } = useAuth();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [books, setBooks] = useState<Book[]>([]);
  const [categories, setCategories] = useState<CatalogCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const gridRef = useRef<HTMLDivElement>(null);
  const [cols, setCols] = useState(6);
  const [ownedBooks, setOwnedBooks] = useState<Record<number, OwnedBook>>({});
  const [busyDownloadId, setBusyDownloadId] = useState<number | null>(null);
  const [notice, setNotice] = useState('');

  const cartIds = new Set(items.map(item => item.id));
  const [brokenCovers, setBrokenCovers] = useState<Record<number, boolean>>({});

  // Mirror the header search box so typing there filters the library.
  useEffect(() => {
    const input = document.getElementById('q') as HTMLInputElement | null;
    if (!input) return;
    const onInput = () => setQuery(input.value);
    input.addEventListener('input', onInput);
    if (input.value) setQuery(input.value);
    return () => input.removeEventListener('input', onInput);
  }, []);

  // Load once: paint cached data immediately, then revalidate in the background.
  // Hero and Library share one deduped request via lib/catalog. Search, category
  // and currency filtering are client-side, so they never trigger a refetch.
  useEffect(() => {
    const cachedBooks = getCachedCatalog();
    const cachedCategories = getCachedCategories();
    if (cachedBooks?.length) {
      setBooks(cachedBooks);
      setLoading(false);
    }
    if (cachedCategories) setCategories(cachedCategories);
    getCatalog()
      .then((data) => {
        if (data.length) setBooks(data);
      })
      .catch((error) => console.error('Failed to fetch books:', error))
      .finally(() => setLoading(false));
    getCategories()
      .then((data) => {
        if (data.length) setCategories(data);
      })
      .catch((error) => console.error('Failed to fetch categories:', error));
  }, []);

  const filteredBooks = books.filter(
    (b) =>
      (category === 'All' || b.categories?.some((c: any) => c.name === category)) &&
      (!query || `${b.title} ${b.author} ${b.description}`.toLowerCase().includes(query.toLowerCase()))
  );

  // In preview mode the landing page shows exactly two rows. Measure how many
  // columns the grid actually has so the clamp holds at every viewport width.
  useEffect(() => {
    if (!preview) return;
    const el = gridRef.current;
    if (!el) return;
    const gap = 28;
    const min = 172;
    const compute = () => {
      const width = el.clientWidth || 0;
      setCols(Math.max(1, Math.floor((width + gap) / (min + gap))));
    };
    compute();
    const ro = new ResizeObserver(compute);
    ro.observe(el);
    return () => ro.disconnect();
  }, [preview, filteredBooks.length, loading]);

  const shownBooks = preview ? filteredBooks.slice(0, cols * 2) : filteredBooks;

  const handleAddToCart = (book: Book) => {
    // Stay on the page so several books can be added before checkout.
    if (items.some((item) => item.id === book.id)) return;
    addItem({
      id: book.id,
      title: book.title,
      price: book.price,
      currency: 'USD',
    });
  };

  const refreshOwned = useCallback(async () => {
    if (preview || !user?.id) {
      setOwnedBooks({});
      return;
    }
    try {
      const res = await api.get<any[]>(`/users/${user.id}/library?limit=200`);
      const next: Record<number, OwnedBook> = {};
      for (const row of res?.data || []) {
        const id = Number(row?.book_id);
        if (!Number.isFinite(id) || !id) continue;
        next[id] = {
          can_download: Boolean(row.can_download),
          can_read_online: Boolean(row.can_read_online),
          downloads_remaining:
            row.downloads_remaining == null ? undefined : Number(row.downloads_remaining),
          limit_reached: Boolean(row.limit_reached),
          license_status: row.license_status,
        };
      }
      setOwnedBooks(next);
    } catch {
      // Ownership badges are a convenience; the server still enforces access.
    }
  }, [preview, user?.id]);

  useEffect(() => {
    refreshOwned();
    if (preview || !user?.id) return;
    const onFocus = () => refreshOwned();
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [refreshOwned, preview, user?.id]);

  const handleDownloadOwned = async (book: Book) => {
    if (!user?.id) return;
    setBusyDownloadId(book.id);
    setNotice('');
    try {
      const res = await api.get<{ pdf_url?: string }>(
        `/users/${user.id}/library/${book.id}/access?type=download`
      );
      const url = res?.data?.pdf_url;
      if (!url) throw new Error('No download link was returned for this book.');
      window.location.href = apiUrl(url);
      window.setTimeout(refreshOwned, 2500);
    } catch (e: any) {
      setNotice(e?.message || 'Could not download this book. Please try again.');
      refreshOwned();
    } finally {
      setBusyDownloadId(null);
    }
  };

  return (
    <>
      <section className="lib" id="library">
        <div className="lib-head">
          <h2>{preview ? 'Our library' : 'All titles'}</h2>
          {preview ? (
            <a className="lib-viewall" href="/library">View all books →</a>
          ) : (
            <div className="chips" role="group" aria-label="Filter by category">
              {['All', ...categories.map((c) => c.name)].map((c) => (
                <button
                  key={c}
                  className={`chip ${c === category ? 'active' : ''}`}
                  aria-pressed={c === category}
                  onClick={() => setCategory(c)}
                >
                  {c}
                </button>
              ))}
            </div>
          )}
        </div>
        {notice && !preview && (
          <div className="lib-notice" role="status">
            {notice}
          </div>
        )}
        <div className="grid" id="grid" ref={gridRef}>
          {loading ? (
            <div className="loading">Loading books...</div>
          ) : filteredBooks.length > 0 ? (
            shownBooks.map((b) => (
              <article
                key={b.id}
                className="book"
                onClick={() => router.push(`/books/${b.id}`)}
              >
                <Link
                  className={`cover card-link ${b.cover_path && !brokenCovers[b.id] ? 'has-cover' : `c${((b.id - 1) % 6) + 1}`}`}
                  href={`/books/${b.id}`}
                  aria-label={`View ${b.title}`}
                  title={b.description || b.short_description || b.title}
                  onClick={(e) => e.stopPropagation()}
                >
                  {b.cover_path && !brokenCovers[b.id] ? (
                    <img
                      src={mediaUrl(b.cover_path)}
                      alt=""
                      loading={preview ? 'eager' : 'lazy'}
                      decoding="async"
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      onError={() => setBrokenCovers((prev) => ({ ...prev, [b.id]: true }))}
                    />
                  ) : (
                    <>
                      <span className="ct">{b.title}</span>
                      <span className="ca">{b.categories?.[0]?.name || 'Book'}</span>
                    </>
                  )}
                  {b.is_new && <span className="badge-new">New</span>}
                  {b.is_discounted && Number(b.original_price) > Number(b.price) && (
                    <span className="badge-sale">
                      -{Math.round(Number(b.discount_percent) || 0)}%
                    </span>
                  )}
                  {(b.description || b.short_description) && (
                    <span className="desc-pop" aria-hidden="true">
                      <span className="desc-inner">{b.description || b.short_description}</span>
                    </span>
                  )}
                </Link>
                <div className="meta">
                  <Link className="t" href={`/books/${b.id}`} onClick={(e) => e.stopPropagation()}>{b.title}</Link>
                  <div className="a">{b.author || '\u00A0'}</div>
                  <div className="rate">
                    <i aria-hidden="true">★</i>
                    <span className="fmt">{b.format || 'PDF · EPUB'}</span>
                  </div>
                </div>
                <div className="buy">
                  <span className="price">
                    {!preview && ownedBooks[b.id] ? (
                      <>
                        <span className="owned-label">Owned</span>
                        {typeof ownedBooks[b.id].downloads_remaining === 'number' &&
                          !ownedBooks[b.id].limit_reached && (
                            <span className="owned-sub">
                              {ownedBooks[b.id].downloads_remaining} download
                              {ownedBooks[b.id].downloads_remaining === 1 ? '' : 's'} left
                            </span>
                          )}
                      </>
                    ) : (
                      <>
                        {formatMoney(b.price, currency)}
                        {b.is_discounted && Number(b.original_price) > Number(b.price) && (
                          <s className="price-was">{formatMoney(Number(b.original_price), currency)}</s>
                        )}
                      </>
                    )}
                  </span>
                  <span className="buy-actions">
                    <Link
                      className="view-btn"
                      href={`/books/${b.id}`}
                      aria-label={`View ${b.title}`}
                      title="View book"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                      <span>View</span>
                    </Link>
                    {!preview && ownedBooks[b.id] ? (
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDownloadOwned(b);
                        }}
                        disabled={
                          busyDownloadId === b.id ||
                          !ownedBooks[b.id].can_download ||
                          ownedBooks[b.id].limit_reached ||
                          ownedBooks[b.id].license_status === 'revoked'
                        }
                        aria-label={`Download ${b.title}`}
                        title={
                          ownedBooks[b.id].limit_reached
                            ? 'Download limit reached. Read online instead.'
                            : `Download ${b.title}`
                        }
                      >
                        {busyDownloadId === b.id ? (
                          <span aria-hidden="true" style={{ fontSize: 12 }}>…</span>
                        ) : (
                          <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <path d="M12 3v12" />
                            <path d="m7 10 5 5 5-5" />
                            <path d="M5 21h14" />
                          </svg>
                        )}
                      </button>
                    ) : !preview ? (
                      <button
                        type="button"
                        className={`icon-btn cart-btn ${cartIds.has(b.id) ? 'in' : ''}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleAddToCart(b);
                        }}
                        aria-label={cartIds.has(b.id) ? 'In cart' : `Add ${b.title} to cart`}
                        title={cartIds.has(b.id) ? 'In cart' : 'Add to cart'}
                      >
                        {cartIds.has(b.id) ? (
                          <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <path d="M20 6 9 17l-5-5" />
                          </svg>
                        ) : (
                          <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <circle cx="9" cy="20" r="1.4" />
                            <circle cx="18" cy="20" r="1.4" />
                            <path d="M2 3h3l2.4 12.2a1.5 1.5 0 0 0 1.5 1.2h8.4a1.5 1.5 0 0 0 1.5-1.2L21 7H6" />
                          </svg>
                        )}
                      </button>
                    ) : null}
                  </span>
                </div>
              </article>
            ))
          ) : (
            <p className="empty">No books match that search. Try a different title, author or topic.</p>
          )}
        </div>
        {preview && !loading && filteredBooks.length > 0 && (
          <div className="lib-more">
            <a className="btn" href="/library">Browse all {books.length} books</a>
          </div>
        )}
      </section>

      <style jsx>{`
        .lib-viewall {
          color: var(--sky);
          font-weight: 600;
          font-size: 14px;
          text-decoration: none;
        }
        .lib-viewall:hover {
          text-decoration: underline;
        }
        .lib-notice {
          margin: 0 0 14px;
          padding: 10px 12px;
          border: 1px solid rgba(252, 211, 77, 0.35);
          border-radius: 8px;
          background: rgba(252, 211, 77, 0.08);
          color: #fcd34d;
          font-size: 13px;
          line-height: 1.5;
        }
        .owned-label {
          color: #4ade80;
          font: 700 12px/1 var(--sans);
          letter-spacing: 0.06em;
          text-transform: uppercase;
        }
        .owned-sub {
          color: var(--muted);
          font: 500 12px/1 var(--sans);
        }
        :global(.card-link) {
          display: flex;
          color: inherit;
          text-decoration: none;
        }
        :global(.card-link:focus-visible) {
          outline: 2px solid var(--ice);
          outline-offset: 3px;
        }
        .book {
          height: 100%;
          min-width: 0;
          cursor: pointer;
        }
        :global(.book .cover) {
          position: relative;
          flex-shrink: 0;
        }
        .badge-new,
        .badge-sale {
          position: absolute;
          top: 10px;
          z-index: 2;
          padding: 5px 8px;
          border-radius: 999px;
          font: 700 10px/1 var(--sans);
          letter-spacing: 0.1em;
          text-transform: uppercase;
          pointer-events: none;
        }
        .badge-new {
          left: 10px;
          background: var(--ice);
          color: #0a2238;
        }
        .badge-sale {
          right: 10px;
          background: var(--gold);
          color: #1a1205;
        }
        .meta {
          min-width: 0;
        }
        :global(.meta .t) {
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
          min-height: 2.5em;
          color: inherit;
          text-decoration: none;
        }
        :global(.meta .t:hover) {
          color: var(--sky);
          text-decoration: underline;
        }
        .meta .a {
          min-height: 20px;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .fmt {
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .rate {
          margin-bottom: 12px;
        }
        .buy-actions {
          display: flex;
          align-items: center;
          gap: 6px;
          flex-shrink: 0;
        }
        :global(.icon-btn) {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 36px;
          height: 36px;
          padding: 0;
          border-radius: 8px;
          border: 1px solid var(--line);
          background: none;
          color: var(--sky);
          cursor: pointer;
          flex-shrink: 0;
          transition: background 0.15s ease, border-color 0.15s ease, color 0.15s ease;
        }
        :global(.icon-btn:hover) {
          background: var(--sky);
          border-color: var(--sky);
          color: #06192b;
        }
        :global(.icon-btn:focus-visible) {
          outline: 2px solid var(--ice);
          outline-offset: 2px;
        }
        :global(.icon-btn:disabled) {
          opacity: 0.45;
          cursor: not-allowed;
        }
        :global(.icon-btn:disabled:hover) {
          background: none;
          border-color: var(--line);
          color: var(--sky);
        }
        :global(.icon-btn svg) {
          width: 17px;
          height: 17px;
          display: block;
        }
        :global(.icon-btn.in) {
          background: var(--ice);
          border-color: var(--ice);
          color: #0a2238;
        }
        :global(.view-btn) {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          height: 36px;
          padding: 0 12px;
          border-radius: 8px;
          border: 1px solid var(--sky);
          background: none;
          color: var(--sky);
          font: 600 13px/1 var(--sans);
          text-decoration: none;
          white-space: nowrap;
          flex-shrink: 0;
          transition: background 0.15s ease, color 0.15s ease;
        }
        :global(.view-btn:hover) {
          background: var(--sky);
          color: #06192b;
        }
        :global(.view-btn:focus-visible) {
          outline: 2px solid var(--ice);
          outline-offset: 2px;
        }
        :global(.view-btn svg) {
          width: 15px;
          height: 15px;
          display: block;
        }
        .desc-pop {
          position: absolute;
          inset: 0;
          display: flex;
          align-items: flex-end;
          padding: 14px;
          background: linear-gradient(
            to top,
            rgba(4, 16, 28, 0.94) 0%,
            rgba(4, 16, 28, 0.82) 45%,
            rgba(4, 16, 28, 0) 100%
          );
          color: #eaf3fb;
          opacity: 0;
          transition: opacity 0.22s ease;
          pointer-events: none;
        }
        .desc-inner {
          display: -webkit-box;
          -webkit-line-clamp: 7;
          -webkit-box-orient: vertical;
          overflow: hidden;
          font-size: 12.5px;
          line-height: 1.5;
          text-shadow: 0 1px 8px rgba(0, 0, 0, 0.4);
        }
        .book:hover .desc-pop,
        .book:focus-within .desc-pop {
          opacity: 1;
        }
        .lib-more {
          display: flex;
          justify-content: center;
          margin-top: 40px;
        }
        .chip.active {
          background: var(--ice);
          border-color: var(--ice);
          color: #0a2238;
          font-weight: 600;
        }
        .buy {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-top: auto;
          padding-top: 12px;
          border-top: 1px solid var(--line);
          gap: 10px;
          min-width: 0;
        }
        .price {
          flex: 1 1 auto;
          min-width: 0;
          display: flex;
          align-items: baseline;
          flex-wrap: wrap;
          gap: 6px;
          font: 600 19px/1 var(--serif);
        }
        .price-was {
          font: 500 12px/1 var(--sans);
          color: var(--muted);
          text-decoration: line-through;
        }
        .loading {
          grid-column: 1 / -1;
          text-align: center;
          padding: 40px;
          color: var(--muted);
        }
        .cover.has-cover {
          background: none;
        }
        .cover.has-cover img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
      `}</style>
    </>
  );
}