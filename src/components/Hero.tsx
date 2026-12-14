'use client';

import { useEffect, useState } from 'react';
import { mediaUrl } from '@/lib/api';
import { getCachedCatalog, getCatalog, type CatalogBook as Book } from '@/lib/catalog';

export default function Hero() {
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const [brokenCovers, setBrokenCovers] = useState<Record<number, boolean>>({});

  useEffect(() => {
    const cached = getCachedCatalog();
    if (cached?.length) {
      setBooks(cached.slice(0, 3));
      setLoading(false);
    }
    getCatalog()
      .then((data) => setBooks(data.slice(0, 3)))
      .catch((error) => console.error('Failed to fetch featured books:', error))
      .finally(() => setLoading(false));
  }, []);

  return (
    <section className="hero">
      <div>
        <h1>Books for your faith, your studies and your everyday life.</h1>
        <p>
          Every title is chosen to help you grow. Pay once with PayFast and your download lands in your inbox straight away.
        </p>
        <div className="cta">
          <a className="btn" href="/library">Browse the library</a>
          <a className="btn ghost" href="#about">About TICU</a>
        </div>
      </div>
      <div className="stage" aria-hidden="true">
        {loading ? (
          <>
            <div className="cover c2"><span className="ct">Loading...</span><span className="ca"></span></div>
            <div className="cover c1"><span className="ct">Loading...</span><span className="ca"></span></div>
            <div className="cover c3"><span className="ct">Loading...</span><span className="ca"></span></div>
          </>
        ) : books.length > 0 ? (
          books.map((book, index) => (
            <div
              key={book.id}
              className={`cover c${(index % 6) + 1}${book.cover_path && !brokenCovers[book.id] ? ' has-cover' : ''}`}
            >
              {book.cover_path && !brokenCovers[book.id] ? (
                <img
                  src={mediaUrl(book.cover_path)}
                  alt=""
                  loading="eager"
                  decoding="async"
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  onError={() => setBrokenCovers((prev) => ({ ...prev, [book.id]: true }))}
                />
              ) : (
                <>
                  <span className="ct">{book.title}</span>
                  <span className="ca">{book.author}</span>
                </>
              )}
            </div>
          ))
        ) : (
          <>
            <div className="cover c2"><span className="ct">Anele and the Moon</span><span className="ca">Busi Mthembu</span></div>
            <div className="cover c1"><span className="ct">Habits of Grace</span><span className="ca">Joy Mwangi</span></div>
            <div className="cover c3"><span className="ct">Maths Made Easy</span><span className="ca">Pieter van Wyk</span></div>
          </>
        )}
      </div>
    </section>
  );
}
