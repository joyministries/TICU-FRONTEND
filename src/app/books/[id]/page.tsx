'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { CurrencyProvider, useCurrency } from '@/lib/currency-context';
import { CartProvider, useCart } from '@/lib/cart-context';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import CartDrawer from '@/components/CartDrawer';
import PurchaseButtons from '@/components/PurchaseButtons';
import { api, mediaUrl } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { formatMoney } from '@/lib/data';
import { getCachedCatalog, getCatalog, type CatalogBook } from '@/lib/catalog';

function BookView() {
  const params = useParams<{ id: string }>();
  const id = Number(params?.id);
  const { currency } = useCurrency();
  const { user } = useAuth();
  const { items, addItem } = useCart();
  const [book, setBook] = useState<CatalogBook | null>(null);
  const [loading, setLoading] = useState(true);
  const [broken, setBroken] = useState(false);
  const [ownership, setOwnership] = useState<{
    owned: boolean;
    can_download: boolean;
    can_read_online: boolean;
  } | null>(null);
  const [tab, setTab] = useState<'summary' | 'read'>('summary');
  const [sample, setSample] = useState<string | null>(null);
  const [sampleStatus, setSampleStatus] = useState<'idle' | 'loading' | 'ready' | 'missing'>('idle');
  const loadedSampleFor = useRef<number | null>(null);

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

  // Load the sample pages lazily when the reader opens the "Read more" tab.
  useEffect(() => {
    if (tab !== 'read' || !book?.id) return;
    if (loadedSampleFor.current === book.id) return;
    loadedSampleFor.current = book.id;
    setSample(null);
    setSampleStatus('loading');
    fetch(`/samples/${book.id}.txt`)
      .then((res) => {
        if (!res.ok) throw new Error('missing');
        return res.text();
      })
      .then((text) => {
        setSample(text);
        setSampleStatus('ready');
      })
      .catch(() => setSampleStatus('missing'));
  }, [tab, book?.id]);

  // If the signed-in member already owns this book, replace "Add to cart"
  // with the actual download/read actions.
  useEffect(() => {
    if (!user?.id || !book?.id) {
      setOwnership(null);
      return;
    }
    let cancelled = false;
    api
      .get<{ owned: boolean; can_download: boolean; can_read_online: boolean }>(
        `/users/${user.id}/library/check/${book.id}`
      )
      .then((res) => {
        if (!cancelled) setOwnership(res?.data ?? null);
      })
      .catch(() => {
        if (!cancelled) setOwnership(null);
      });
    return () => {
      cancelled = true;
    };
  }, [user?.id, book?.id]);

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
  const price = Number(book.price ?? book.prices?.USD ?? 0);
  const originalPrice = Number(book.original_price ?? book.prices?.USD ?? price);
  const hasDiscount = !!book.is_discounted && originalPrice > price;
  const description = book.description || book.short_description || '';

  const addToCart = () => {
    if (inCart) return;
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
          <div className="bv-kicker">
            <p className="bv-eyebrow">TICU Library</p>
            {book.is_new && <span className="bv-new">New arrival</span>}
          </div>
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

          <p className="bv-price">
            {formatMoney(price, currency)}
            {hasDiscount && <s>{formatMoney(originalPrice, currency)}</s>}
            {hasDiscount && (
              <span className="bv-off">
                {Math.round(Number(book.discount_percent) || 0)}% off
              </span>
            )}
          </p>

          <div className="bv-actions">
            {ownership?.owned && ownership.can_download ? (
              <>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '7px 12px',
                    borderRadius: 999,
                    border: '1px solid rgba(74,222,128,0.35)',
                    background: 'rgba(74,222,128,0.1)',
                    color: '#4ade80',
                    fontSize: 12,
                    fontWeight: 700,
                    letterSpacing: '.06em',
                    textTransform: 'uppercase',
                  }}
                >
                  Owned
                </span>
                <PurchaseButtons bookId={book.id} />
              </>
            ) : ownership?.owned ? (
              <>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '7px 12px',
                    borderRadius: 999,
                    border: '1px solid rgba(248,113,113,0.35)',
                    background: 'rgba(248,113,113,0.1)',
                    color: '#f87171',
                    fontSize: 12,
                    fontWeight: 700,
                    letterSpacing: '.06em',
                    textTransform: 'uppercase',
                  }}
                >
                  Payment pending
                </span>
                <Link className="btn" href="/auth/orders">
                  Complete payment
                </Link>
              </>
            ) : (
              <button
                className={`btn ${inCart ? 'ghost' : ''}`}
                onClick={addToCart}
                disabled={inCart}
              >
                {inCart ? 'In cart' : 'Add to cart'}
              </button>
            )}
          </div>

          <div className="bv-tabs" role="tablist" aria-label="Book details">
            <button
              type="button"
              role="tab"
              id="tab-summary"
              aria-selected={tab === 'summary'}
              aria-controls="panel-summary"
              className={`bv-tab ${tab === 'summary' ? 'active' : ''}`}
              onClick={() => setTab('summary')}
            >
              Summary
            </button>
            <button
              type="button"
              role="tab"
              id="tab-read"
              aria-selected={tab === 'read'}
              aria-controls="panel-read"
              className={`bv-tab ${tab === 'read' ? 'active' : ''}`}
              onClick={() => setTab('read')}
            >
              Read more
            </button>
          </div>

          {tab === 'summary' ? (
            <div
              className="bv-panel bv-backcover"
              id="panel-summary"
              role="tabpanel"
              aria-labelledby="tab-summary"
            >
              <p className="bv-backcover-label">Back cover</p>
              <p className="bv-summary">
                {description || 'No description has been added for this title yet.'}
              </p>
              <button type="button" className="bv-readmore-link" onClick={() => setTab('read')}>
                Read a few pages
                <span aria-hidden="true"> →</span>
              </button>
            </div>
          ) : (
            <div className="bv-panel" id="panel-read" role="tabpanel" aria-labelledby="tab-read">
              <p className="bv-sample-label">Sample · first few pages</p>
              {sampleStatus === 'loading' && <p className="bv-sample-note">Loading sample…</p>}
              {sampleStatus === 'missing' && (
                <p className="bv-sample-note">A sample isn’t available for this title yet.</p>
              )}
              {sampleStatus === 'ready' && sample && (
                <div className="bv-sample-text">{sample}</div>
              )}
            </div>
          )}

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
        .bv-kicker {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 10px;
          margin-bottom: 14px;
        }
        .bv-eyebrow {
          font: 600 12px/1 var(--sans);
          letter-spacing: 0.18em;
          text-transform: uppercase;
          color: var(--sky);
          margin: 0;
        }
        .bv-new {
          display: inline-flex;
          align-items: center;
          padding: 5px 9px;
          border-radius: 999px;
          background: var(--ice);
          color: #0a2238;
          font: 700 10px/1 var(--sans);
          letter-spacing: 0.1em;
          text-transform: uppercase;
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
          display: flex;
          align-items: baseline;
          flex-wrap: wrap;
          gap: 10px;
          font: 600 32px/1 var(--serif);
          margin-top: 24px;
        }
        .bv-price s {
          font: 500 17px/1 var(--sans);
          color: var(--muted);
          text-decoration: line-through;
        }
        .bv-off {
          display: inline-flex;
          align-items: center;
          padding: 5px 9px;
          border-radius: 999px;
          background: var(--gold);
          color: #1a1205;
          font: 700 10px/1 var(--sans);
          letter-spacing: 0.08em;
          text-transform: uppercase;
        }
        .bv-actions {
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
          margin-top: 20px;
        }
        .bv-tabs {
          display: flex;
          gap: 24px;
          margin-top: 36px;
          border-bottom: 1px solid var(--line);
        }
        .bv-tab {
          appearance: none;
          background: none;
          border: none;
          border-bottom: 2px solid transparent;
          margin-bottom: -1px;
          padding: 12px 0;
          font: 600 12px/1 var(--sans);
          letter-spacing: 0.12em;
          text-transform: uppercase;
          color: var(--muted);
          cursor: pointer;
          transition: color 0.15s ease, border-color 0.15s ease;
        }
        .bv-tab:hover {
          color: var(--text);
        }
        .bv-tab.active {
          color: var(--text);
          border-bottom-color: var(--sky);
        }
        .bv-tab:focus-visible {
          outline: 2px solid var(--ice);
          outline-offset: 3px;
        }
        .bv-panel {
          padding-top: 24px;
        }
        .bv-backcover-label,
        .bv-sample-label {
          font: 600 11px/1 var(--sans);
          letter-spacing: 0.14em;
          text-transform: uppercase;
          color: var(--sky);
          margin-bottom: 14px;
        }
        .bv-summary {
          font: 400 clamp(18px, 2vw, 22px)/1.6 var(--serif);
          max-width: 58ch;
          white-space: pre-line;
          color: var(--text);
        }
        .bv-readmore-link {
          appearance: none;
          background: none;
          border: none;
          padding: 0;
          margin-top: 22px;
          font: 600 14px/1 var(--sans);
          color: var(--sky);
          cursor: pointer;
        }
        .bv-readmore-link:hover {
          text-decoration: underline;
        }
        .bv-sample-note {
          color: var(--muted);
          font-size: 15px;
        }
        .bv-sample-text {
          white-space: pre-line;
          font: 400 15.5px/1.75 var(--sans);
          max-width: 70ch;
          color: var(--text);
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
