'use client';

import { useEffect, useState } from 'react';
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

export default function Library() {
  const { currency } = useCurrency();
  const { items, addItem } = useCart();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [books, setBooks] = useState<Book[]>([]);
  const [categories, setCategories] = useState<{ id: number; name: string }[]>([]);
  const [loading, setLoading] = useState(true);

  const cartIds = new Set(items.map(item => item.id));

  // The API filters by numeric category id; the UI selects by name.
  const selectedCategoryId =
    category === 'All' ? undefined : categories.find((c) => c.name === category)?.id;

  useEffect(() => {
    fetchCategories();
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

  const handleAddToCart = (book: Book) => {
    addItem({
      id: book.id,
      title: book.title,
      price: book.price,
      currency: book.currency,
    });
  };

  return (
    <>
      <section className="lib" id="library">
        <div className="lib-head">
          <h2>Our library</h2>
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
        </div>
        <div className="grid" id="grid">
          {loading ? (
            <div className="loading">Loading books...</div>
          ) : filteredBooks.length > 0 ? (
            filteredBooks.map((b) => (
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
                  <div className="a">{b.author}</div>
                  <div className="rate">
                    <i aria-hidden="true">★</i>
                    <span className="fmt">{b.format || 'PDF · EPUB'}</span>
                  </div>
                </div>
                <div className="buy">
                  <span className="price">{formatMoney(b.price, currency)}</span>
                  <button
                    className={`add ${cartIds.has(b.id) ? 'in' : ''}`}
                    onClick={() => handleAddToCart(b)}
                  >
                    {cartIds.has(b.id) ? 'In cart' : 'Add to cart'}
                  </button>
                </div>
              </article>
            ))
          ) : (
            <p className="empty">No books match that search. Try a different title, author or topic.</p>
          )}
        </div>
      </section>

      <style jsx>{`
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