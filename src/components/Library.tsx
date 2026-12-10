'use client';

import { useEffect, useRef, useState } from 'react';
import { useCurrency } from '@/lib/currency-context';
import { useCart } from '@/lib/cart-context';
import { api, mediaUrl } from '@/lib/api';
import { formatMoney } from '@/lib/data';

interface Book {
  id: number;
  title: string;
  description: string;
  price: number;
  currency: string;
  prices: Record<string, number>;
  categories: { id: number; name: string }[];
  created_at: string;
  author: string;
  short_description: string;
  file_path: string;
  cover_path: string;
  format: string;
}

export default function Library({ preview = false }: { preview?: boolean }) {
  const { currency } = useCurrency();
  const { items, addItem } = useCart();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [books, setBooks] = useState<Book[]>([]);
  const [categories, setCategories] = useState<{ id: number; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const gridRef = useRef<HTMLDivElement>(null);
  const [cols, setCols] = useState(6);

  const cartIds = new Set(items.map(item => item.id));

  // The API filters by numeric category id; the UI selects by name.
  const selectedCategoryId =
    category === 'All' ? undefined : categories.find((c) => c.name === category)?.id;

  useEffect(() => {
    fetchCategories();
  }, []);

  // Mirror the header search box so typing there filters the library.
  useEffect(() => {
    const input = document.getElementById('q') as HTMLInputElement | null;
    if (!input) return;
    const onInput = () => setQuery(input.value);
    input.addEventListener('input', onInput);
    if (input.value) setQuery(input.value);
    return () => input.removeEventListener('input', onInput);
  }, []);

  useEffect(() => {
    fetchBooks();
  }, [currency, query, category, categories]);

  const fetchBooks = async () => {
    setLoading(true);
    try {
      const response = await api.getBooks({
        currency,
        search: query || undefined,
        category_id: selectedCategoryId ? String(selectedCategoryId) : undefined,
      });
      if (response.success) {
        setBooks(response.data);
      }
    } catch (error) {
      console.error('Failed to fetch books:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await api.getCategories();
      if (response.success) {
        setCategories(response.data.map((c: any) => ({ id: c.id, name: c.name })));
      }
    } catch (error) {
      console.error('Failed to fetch categories:', error);
    }
  };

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
                <div className={`cover ${b.cover_path ? 'has-cover' : `c${((b.id - 1) % 6) + 1}`}`}>
                  {b.cover_path ? (
                    <img src={mediaUrl(b.cover_path)} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    <>
                      <span className="ct">{b.title}</span>
                      <span className="ca">{b.categories?.[0]?.name || 'Book'}</span>
                    </>
                  )}
                </div>
                <div className="meta">
                  <div className="t">{b.title}</div>
                  {b.author && <div className="a">{b.author}</div>}
                  <div className="rate">
                    <i aria-hidden="true">★</i>
                    <span className="fmt">{b.format || 'PDF · EPUB'}</span>
                  </div>
                </div>
                <div className="buy">
                  <span className="price">{formatMoney(b.prices?.USD ?? b.price, currency)}</span>
                  {preview ? (
                    <a className="add in view-link" href="/library">View</a>
                  ) : (
                    <button
                      className={`add ${cartIds.has(b.id) ? 'in' : ''}`}
                      onClick={() => handleAddToCart(b)}
                    >
                      {cartIds.has(b.id) ? 'In cart' : 'Add to cart'}
                    </button>
                  )}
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
        .view-link {
          display: inline-flex;
          align-items: center;
          justify-content: center;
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