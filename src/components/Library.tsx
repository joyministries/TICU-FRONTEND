'use client';

import { useState } from 'react';
import { useCurrency } from '@/lib/currency-context';
import { useCart } from '@/lib/cart-context';
import { BOOKS, CATEGORIES, Book, formatMoney, escapeHtml, getBookPrice } from '@/lib/data';

export default function Library() {
  const { currency } = useCurrency();
  const { items, addItem, getItemCount } = useCart();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');

  const cartIds = new Set(items.map(item => item.id));

  const filteredBooks = BOOKS.filter(
    (b) =>
      (category === 'All' || b.cat === category) &&
      (!query || `${b.t} ${b.a} ${b.cat}`.toLowerCase().includes(query.toLowerCase()))
  );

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
                  <span className="price">{formatMoney(getBookPrice(b, currency), currency)}</span>
                  <button
                    className={`add ${cartIds.has(b.id) ? 'in' : ''}`}
                    onClick={() => addItem(b)}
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
      `}</style>
    </>
  );
}