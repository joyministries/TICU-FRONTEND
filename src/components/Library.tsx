'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useCurrency } from '@/lib/currency-context';
import { useCart } from '@/lib/cart-context';
import { mediaUrl } from '@/lib/api';
import {
  getCachedCatalog,
  getCachedCategories,
  getCatalog,
  getCategories,
  type CatalogBook as Book,
  type CatalogCategory,
} from '@/lib/catalog';
import { formatMoney } from '@/lib/data';

export default function Library({ preview = false }: { preview?: boolean }) {
  const { currency } = useCurrency();
  const { items, addItem } = useCart();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [books, setBooks] = useState<Book[]>([]);
  const [categories, setCategories] = useState<CatalogCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const gridRef = useRef<HTMLDivElement>(null);
  const [cols, setCols] = useState(6);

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
    addItem({
      id: book.id,
      title: book.title,
      price: book.prices?.USD ?? book.price,
      currency: 'USD',
    });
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
        <div className="grid" id="grid" ref={gridRef}>
          {loading ? (
            <div className="loading">Loading books...</div>
          ) : filteredBooks.length > 0 ? (
            shownBooks.map((b) => (
              <article key={b.id} className="book">
                <Link
                  className={`cover card-link ${b.cover_path && !brokenCovers[b.id] ? 'has-cover' : `c${((b.id - 1) % 6) + 1}`}`}
                  href={`/books/${b.id}`}
                  aria-label={`View ${b.title}`}
                  title={b.description || b.short_description || b.title}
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
                  {(b.description || b.short_description) && (
                    <span className="desc-pop" aria-hidden="true">
                      <span className="desc-inner">{b.description || b.short_description}</span>
                    </span>
                  )}
                </Link>
                <div className="meta">
                  <Link className="t" href={`/books/${b.id}`}>{b.title}</Link>
                  {b.author && <div className="a">{b.author}</div>}
                  <div className="rate">
                    <i aria-hidden="true">★</i>
                    <span className="fmt">{b.format || 'PDF · EPUB'}</span>
                  </div>
                </div>
                <div className="buy">
                  <span className="price">{formatMoney(b.prices?.USD ?? b.price, currency)}</span>
                  <span className="buy-actions">
                    <Link className={`add ${preview ? 'in' : 'ghost'}`} href={`/books/${b.id}`}>
                      View
                    </Link>
                    {!preview && (
                      <button
                        className={`add ${cartIds.has(b.id) ? 'in' : ''}`}
                        onClick={() => handleAddToCart(b)}
                      >
                        {cartIds.has(b.id) ? 'In cart' : 'Add to cart'}
                      </button>
                    )}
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
        .card-link {
          display: flex;
          color: inherit;
          text-decoration: none;
        }
        .card-link:focus-visible {
          outline: 2px solid var(--ice);
          outline-offset: 3px;
        }
        .meta .t {
          display: inline-block;
          color: inherit;
          text-decoration: none;
        }
        .meta .t:hover {
          color: var(--sky);
          text-decoration: underline;
        }
        .buy-actions {
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .add.ghost {
          color: var(--muted);
          border-color: var(--line);
        }
        .add.ghost:hover {
          color: #06192b;
          background: var(--ice);
          border-color: var(--ice);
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
          margin-top: 12px;
          padding-top: 12px;
          border-top: 1px solid var(--line);
          gap: 8px;
        }
        .price {
          font: 600 20px/1 var(--serif);
          white-space: nowrap;
        }
        .add {
          height: 34px;
          padding: 0 16px;
          border-radius: 6px;
          border: 1px solid var(--sky);
          background: none;
          color: var(--sky);
          font-weight: 600;
          font-size: 14px;
          cursor: pointer;
          white-space: nowrap;
          flex-shrink: 0;
        }
        .add:hover {
          background: var(--sky);
          color: #06192b;
        }
        .add.in {
          background: var(--ice);
          border-color: var(--ice);
          color: #0a2238;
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