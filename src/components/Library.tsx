'use client';

import { useState, useEffect } from 'react';
import { BOOKS, CATEGORIES, RATES, Currency, Book, formatMoney, escapeHtml } from '@/lib/data';

interface LibraryProps {
  onCartUpdate: (count: number) => void;
}

export default function Library({ onCartUpdate }: LibraryProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [currency, setCurrency] = useState<Currency>('USD');
  const [cart, setCart] = useState<Set<number>>(new Set());

  useEffect(() => {
    onCartUpdate(cart.size);
  }, [cart, onCartUpdate]);

  const filteredBooks = BOOKS.filter(
    (b) =>
      (category === 'All' || b.cat === category) &&
      (!query || `${b.t} ${b.a} ${b.cat}`.toLowerCase().includes(query.toLowerCase()))
  );

  const toggleCart = (id: number) => {
    setCart((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <>
      <section className="lib" id="library">
        <div className="lib-head">
          <h2>Our library</h2>
          <div className="chips" role="group" aria-label="Filter by category">
            {CATEGORIES.map((c) => (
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
          {filteredBooks.length > 0 ? (
            filteredBooks.map((b) => (
              <article key={b.id} className="book">
                <div className={`cover ${b.c}`}>
                  <span className="ct">{escapeHtml(b.t)}</span>
                  <span className="ca">{escapeHtml(b.a)}</span>
                </div>
                <div className="meta">
                  <div className="a">{escapeHtml(b.a)}</div>
                  <div className="rate">
                    <i aria-hidden="true">★</i>
                    {b.r.toFixed(1)}
                    <span className="fmt">{b.f}</span>
                  </div>
                </div>
                <div className="buy">
                  <span className="price">{formatMoney(b.p, currency)}</span>
                  <button
                    className={`add ${cart.has(b.id) ? 'in' : ''}`}
                    data-id={b.id}
                    onClick={() => toggleCart(b.id)}
                  >
                    {cart.has(b.id) ? 'In cart' : 'Add to cart'}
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
      `}</style>
    </>
  );
}