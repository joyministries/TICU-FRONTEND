'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { CurrencyProvider, useCurrency } from '@/lib/currency-context';
import { CartProvider, useCart } from '@/lib/cart-context';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import CartDrawer from '@/components/CartDrawer';
import { mediaUrl } from '@/lib/api';
import { formatMoney } from '@/lib/data';
import { getCachedCatalog, getCatalog, type CatalogBook } from '@/lib/catalog';

function BookView() {
  const params = useParams<{ id: string }>();
  const id = Number(params?.id);
  const { currency } = useCurrency();
  const { items, addItem } = useCart();
  const [book, setBook] = useState<CatalogBook | null>(null);
  const [loading, setLoading] = useState(true);
  const [broken, setBroken] = useState(false);

  useEffect(() => {
    if (!Number.isFinite(id)) {
      setLoading(false);
      return;
    }
    // Paint from the shared cache immediately, then reconcile with the catalog.
    const cached = getCachedCatalog();
    const cachedMatch = cached?.find((b) => b.id === id) || null;
    if (cachedMatch) {
      setBook(cachedMatch);
      setLoading(false);
    }
    getCatalog()
      .then((list) => {
        const match = list.find((b) => b.id === id) || null;
        if (match) setBook(match);
      })
      .catch(() => {
        /* keep cached value */
      })
      .finally(() => setLoading(false));
  }, [id]);

  if (loading && !book) {
    return (
      <section style={{ paddingTop: 64, color: 'var(--muted)' }}>Loading book…</section>
    );
  }

  if (!book) {
    return (
      <section style={{ paddingTop: 64 }}>
        <p className="bv-eyebrow">TICU Library</p>
        <h1 style={{ font: '500 clamp(30px, 5vw, 46px)/1.1 var(--serif)' }}>
          Book not found
        </h1>
        <p style={{ color: 'var(--muted)', marginTop: 12 }}>
          This title may have been removed or the link is incorrect.
        </p>
        <p style={{ marginTop: 24 }}>
          <Link className="btn" href="/library">
            Back to library
          </Link>
        </p>
      </section>
    );
  }

  const inCart = items.some((item) => item.id === book.id);
  const price = book.prices?.USD ?? book.price;
  const description = book.description || book.short_description || '';

  const addToCart = () => {
    addItem({ id: book.id, title: book.title, price, currency: 'USD' });
  };

  return (
    <>
      <nav className="bv-back">
        <Link href="/library">← Back to library</Link>
      </nav>

      <section className="bv">
        <div className="bv-cover-wrap">
          {book.cover_path && !broken ? (
            <img
              className="bv-cover"
              src={mediaUrl(book.cover_path)}
              alt={book.title}
              onError={() => setBroken(true)}
            />
          ) : (
            <div className={`cover bv-fallback c${((book.id - 1) % 6) + 1}`}>
              <span className="ct">{book.title}</span>
              <span className="ca">{book.categories?.[0]?.name || 'Book'}</span>
            </div>
          )}
        </div>

        <div className="bv-info">
          <p className="bv-eyebrow">TICU Library</p>
          <h1 className="bv-title">{book.title}</h1>
          {book.author && <p className="bv-author">by {book.author}</p>}

          {book.categories && book.categories.length > 0 && (
            <div className="bv-cats">
              {book.categories.map((c) => (
                <span key={c.id} className="bv-cat">
                  {c.name}
                </span>
              ))}
            </div>
          )}

          <p className="bv-price">{formatMoney(price, currency)}</p>

          <div className="bv-actions">
            <button className={`btn ${inCart ? 'ghost' : ''}`} onClick={addToCart}>
              {inCart ? 'In cart' : 'Add to cart'}
            </button>
            <Link className="btn ghost" href="/checkout">
              Checkout
            </Link>
          </div>

          <div className="bv-desc">
            <h2>About this book</h2>
            <p>{description || 'No description has been added for this title yet.'}</p>
          </div>

          <dl className="bv-facts">
            {book.format && (
              <div>
                <dt>Format</dt>
                <dd>{book.format}</dd>
              </div>
            )}
            <div>
              <dt>Availability</dt>
              <dd>Digital download</dd>
            </div>
          </dl>
        </div>
      </section>

      <style jsx>{`
        .bv-back {
          margin-top: 28px;
          font-size: 14px;
        }
        .bv-back a {
          color: var(--muted);
          text-decoration: none;
        }
        .bv-back a:hover {
          color: var(--sky);
          text-decoration: underline;
        }
        .bv {
          display: grid;
          grid-template-columns: minmax(220px, 340px) minmax(0, 1fr);
          gap: clamp(28px, 5vw, 64px);
          align-items: start;
          margin-top: 24px;
        }
        .bv-cover-wrap {
          width: 100%;
        }
        .bv-cover {
          display: block;
          width: 100%;
          aspect-ratio: 2 / 3;
          object-fit: cover;
          border-radius: 2px 8px 8px 2px;
          box-shadow: 0 18px 40px rgba(4, 16, 28, 0.18);
        }
        .bv-fallback {
          aspect-ratio: 2 / 3;
          width: 100%;
          border-radius: 2px 8px 8px 2px;
        }
        .bv-eyebrow {
          font: 600 12px/1 var(--sans);
          letter-spacing: 0.18em;
          text-transform: uppercase;
          color: var(--sky);
          margin-bottom: 14px;
        }
        .bv-title {
          font: 500 clamp(30px, 4.4vw, 52px)/1.05 var(--serif);
          letter-spacing: -0.02em;
          margin: 0;
        }
        .bv-author {
          color: var(--muted);
          font-size: 16px;
          margin-top: 10px;
        }
        .bv-cats {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          margin-top: 18px;
        }
        .bv-cat {
          border: 1px solid var(--line);
          border-radius: 999px;
          padding: 4px 12px;
          font-size: 12px;
          color: var(--muted);
        }
        .bv-price {
          font: 600 32px/1 var(--serif);
          margin-top: 24px;
        }
        .bv-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
          margin-top: 20px;
        }
        .bv-desc {
          margin-top: 36px;
          padding-top: 24px;
          border-top: 1px solid var(--line);
        }
        .bv-desc h2 {
          font: 600 14px/1 var(--sans);
          letter-spacing: 0.12em;
          text-transform: uppercase;
          color: var(--muted);
          margin-bottom: 12px;
        }
        .bv-desc p {
          font-size: 16px;
          line-height: 1.75;
          white-space: pre-line;
          max-width: 68ch;
        }
        .bv-facts {
          display: flex;
          flex-wrap: wrap;
          gap: 28px;
          margin-top: 32px;
          padding-top: 24px;
          border-top: 1px solid var(--line);
        }
        .bv-facts dt {
          font-size: 11px;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          color: var(--muted);
          margin-bottom: 4px;
        }
        .bv-facts dd {
          font-size: 14px;
        }
        @media (max-width: 640px) {
          .bv {
            grid-template-columns: 1fr;
          }
          .bv-cover-wrap {
            max-width: 260px;
          }
        }
      `}</style>
    </>
  );
}

export default function BookPage() {
  return (
    <CurrencyProvider>
      <CartProvider>
        <Header />
        <main className="wrap">
          <BookView />
        </main>
        <Footer />
        <CartDrawer />
      </CartProvider>
    </CurrencyProvider>
  );
}
