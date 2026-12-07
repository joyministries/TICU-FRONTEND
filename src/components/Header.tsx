'use client';

import { useState, useEffect } from 'react';
import { Currency, RATES } from '@/lib/data';

export default function Header({ cartCount, onCartClick }: { cartCount: number; onCartClick: () => void }) {
  const [currency, setCurrency] = useState<Currency>('USD');

  return (
    <header>
      <div className="wrap bar">
        <a className="brand" href="#">
          <div className="seal" aria-hidden="true">TICU</div>
          <div>
            <b>TICU Online Store</b>
            <small>Team Impact Christian University</small>
          </div>
        </a>
        <label className="search">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input id="q" type="search" placeholder="Search by title, author or topic" aria-label="Search books" />
        </label>
        <div className="tools">
          <select
            id="cur"
            aria-label="Currency"
            value={currency}
            onChange={(e) => setCurrency(e.target.value as Currency)}
          >
            {Object.keys(RATES).map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <a className="link" href="#">Sign in</a>
          <button className="cart" id="cartBtn" aria-label="Cart" onClick={onCartClick}>
            Cart <span id="count">{cartCount}</span>
          </button>
        </div>
      </div>
    </header>
  );
}