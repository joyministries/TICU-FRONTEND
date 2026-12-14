'use client';

import { useState } from 'react';
import { useCurrency } from '@/lib/currency-context';
import { useCart } from '@/lib/cart-context';
import { useAuth } from '@/lib/auth-context';
import { CURRENCIES } from '@/lib/data';

export default function Header() {
  const { currency, setCurrency } = useCurrency();
  const { getItemCount, setIsOpen } = useCart();
  const { user, logout, isAuthenticated } = useAuth();
  const cartCount = getItemCount();
  const [showUserMenu, setShowUserMenu] = useState(false);

  return (
    <header>
      <div className="wrap bar">
        <a className="brand" href="/">
          <img src="/logo.svg" alt="TICU" width="40" height="40" className="logo" />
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
            onChange={(e) => setCurrency(e.target.value as any)}
          >
            {CURRENCIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          
          {isAuthenticated && (
            <a
              className="link"
              href="/auth/purchases"
              style={{ color: 'var(--sky)', fontWeight: 600, fontSize: 14 }}
            >
              My Purchases
            </a>
          )}

          {isAuthenticated ? (
            <div style={{ position: 'relative' }}>
              <button
                className="link"
                onClick={() => setShowUserMenu(!showUserMenu)}
                style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px' }}
              >
                <span style={{ fontWeight: 600 }}>{user?.first_name || user?.username}</span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </button>
              
              {showUserMenu && (
                <div style={{
                  position: 'absolute',
                  top: '100%',
                  right: 0,
                  marginTop: 8,
                  background: 'var(--bg-2)',
                  border: '1px solid var(--line)',
                  borderRadius: 8,
                  boxShadow: '0 8px 24px rgba(0,0,0,0.3)',
                  minWidth: 200,
                  zIndex: 50,
                  padding: 8,
                }}>
                  <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--line)', fontSize: 14, color: 'var(--muted)' }}>
                    <div style={{ fontWeight: 600, color: 'var(--text)' }}>{user?.email}</div>
                    <div>{user?.username}</div>
                  </div>
                  {user?.role === 'admin' && (
                    <a href="/admin" style={{ display: 'block', padding: '12px 16px', color: 'var(--sky)', fontWeight: 600, fontSize: 14 }}>
                      Admin Dashboard
                    </a>
                  )}
                  <a href="/auth/account" style={{ display: 'block', padding: '12px 16px', color: 'var(--text)', fontSize: 14 }}>
                    My Account
                  </a>
                  <a href="/auth/purchases" style={{ display: 'block', padding: '12px 16px', color: 'var(--text)', fontSize: 14 }}>
                    My Purchases
                  </a>
                  <a href="/auth/orders" style={{ display: 'block', padding: '12px 16px', color: 'var(--text)', fontSize: 14 }}>
                    My Orders
                  </a>
                  <hr style={{ borderColor: 'var(--line)', margin: '8px 0' }} />
                  <button
                    onClick={() => { logout(); setShowUserMenu(false); }}
                    style={{
                      width: '100%',
                      padding: '12px 16px',
                      background: 'none',
                      border: 'none',
                      color: '#ef4444',
                      fontSize: 14,
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    Sign out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <a className="link" href="/auth/signin">Sign in</a>
          )}
          
          <button className="cart" id="cartBtn" aria-label="Cart" onClick={() => setIsOpen(true)}>
            Cart <span id="count">{cartCount}</span>
          </button>
        </div>
      </div>
    </header>
  );
}