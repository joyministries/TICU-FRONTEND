'use client';

import { useRouter } from 'next/navigation';
import { useCart } from '@/lib/cart-context';
import { useCurrency } from '@/lib/currency-context';
import { useAuth } from '@/lib/auth-context';
import { formatMoney } from '@/lib/data';

export default function CartDrawer() {
  const { items, isOpen, setIsOpen, removeItem, updateQuantity, getTotal, clearCart } = useCart();
  const { currency } = useCurrency();
  const { isAuthenticated } = useAuth();
  const router = useRouter();

  if (!isOpen) return null;

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      setIsOpen(false);
    }
  };

  return (
    <>
      <div className="cart-overlay" onClick={handleOverlayClick} />
      <aside className="cart-drawer" role="dialog" aria-label="Shopping cart">
        <div className="cart-header">
          <h3>Your Cart ({items.length})</h3>
          <button className="close-btn" onClick={() => setIsOpen(false)} aria-label="Close cart">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
        
        {items.length === 0 ? (
          <div className="cart-empty">
            <p>Your cart is empty</p>
            <a href="/library" className="btn" onClick={() => setIsOpen(false)}>Browse books</a>
          </div>
        ) : (
          <>
            <div className="cart-items">
              {items.map(item => {
                const lineTotal = item.price * item.quantity;
                return (
                  <div key={item.id} className="cart-item">
                    <div className="cart-item-cover">
                      <div className="cover c1" style={{ width: 60, height: 90, padding: '10px 8px' }}>
                        <span className="ct" style={{ fontSize: 11 }}>{item.title}</span>
                      </div>
                    </div>
                    <div className="cart-item-details">
                      <h4>{item.title}</h4>
                      <div className="cart-item-price">{formatMoney(item.price, currency)}</div>
                    </div>
                    <div className="cart-item-controls">
                      <div className="quantity-selector">
                        <button 
                          onClick={() => updateQuantity(item.id, item.quantity - 1)}
                          aria-label="Decrease quantity"
                        >−</button>
                        <span>{item.quantity}</span>
                        <button 
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          aria-label="Increase quantity"
                        >+</button>
                      </div>
                      <div className="line-total">{formatMoney(lineTotal, currency)}</div>
                      <button 
                        className="remove-btn"
                        onClick={() => removeItem(item.id)}
                        aria-label="Remove from cart"
                      >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <polyline points="3 6 5 6 21 6" />
                          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                        </svg>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
            
            <div className="cart-footer">
              <div className="cart-summary">
                <div className="summary-row">
                  <span>Subtotal</span>
                  <span>{formatMoney(getTotal(), currency)}</span>
                </div>
                <div className="summary-row">
                  <span>VAT (16%)</span>
                  <span>{formatMoney(getTotal() * 0.16, currency)}</span>
                </div>
                <div className="summary-row total">
                  <span>Total</span>
                  <span>{formatMoney(getTotal() * 1.16, currency)}</span>
                </div>
              </div>
              <button
                className="checkout-btn"
                onClick={() => {
                  setIsOpen(false);
                  router.push(isAuthenticated ? '/checkout' : '/auth/signin?callback=/checkout');
                }}
              >
                {isAuthenticated ? 'Proceed to Checkout' : 'Sign in to checkout'}
              </button>
              <p className="cart-note">
                {isAuthenticated
                  ? 'You are signed in. Review your order at checkout.'
                  : 'Sign in or register to complete your purchase.'}
              </p>
            </div>
          </>
        )}
      </aside>

      <style jsx>{`
        .cart-overlay {
          position: fixed;
          inset: 0;
          background: rgba(0, 0, 0, 0.5);
          z-index: 40;
          animation: fadeIn 0.2s ease;
        }
        .cart-drawer {
          position: fixed;
          top: 0;
          right: 0;
          bottom: 0;
          width: 100%;
          max-width: 420px;
          background: var(--bg-2);
          border-left: 1px solid var(--line);
          z-index: 50;
          display: flex;
          flex-direction: column;
          animation: slideIn 0.3s ease;
        }
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes slideIn {
          from { transform: translateX(100%); }
          to { transform: translateX(0); }
        }
        .cart-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 20px;
          border-bottom: 1px solid var(--line);
        }
        .cart-header h3 {
          font: 600 18px/1 var(--serif);
        }
        .close-btn {
          background: none;
          border: none;
          color: var(--muted);
          cursor: pointer;
          padding: 4px;
          border-radius: 4px;
        }
        .close-btn:hover {
          color: var(--text);
          background: var(--panel);
        }
        .cart-empty {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 40px 20px;
          text-align: center;
          color: var(--muted);
        }
        .cart-empty .btn {
          margin-top: 16px;
        }
        .cart-items {
          flex: 1;
          overflow-y: auto;
          padding: 16px 20px;
        }
        .cart-item {
          display: flex;
          gap: 12px;
          padding: 12px 0;
          border-bottom: 1px solid var(--line);
        }
        .cart-item-cover {
          flex-shrink: 0;
        }
        .cart-item-cover .cover {
          box-shadow: 2px 4px 12px rgba(0,0,0,0.3);
        }
        .cart-item-details {
          flex: 1;
          min-width: 0;
        }
        .cart-item-details h4 {
          font: 600 14px/1.3 var(--serif);
          margin-bottom: 4px;
        }
        .cart-item-author {
          font-size: 12px;
          color: var(--muted);
          margin-bottom: 4px;
        }
        .cart-item-price {
          font: 600 14px/1 var(--serif);
          color: var(--sky);
        }
        .cart-item-controls {
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          gap: 8px;
        }
        .quantity-selector {
          display: flex;
          align-items: center;
          gap: 8px;
          border: 1px solid var(--line);
          border-radius: 6px;
          overflow: hidden;
        }
        .quantity-selector button {
          width: 28px;
          height: 28px;
          background: var(--panel);
          border: none;
          color: var(--text);
          font-size: 16px;
          cursor: pointer;
        }
        .quantity-selector button:hover {
          background: var(--line);
        }
        .quantity-selector span {
          min-width: 24px;
          text-align: center;
          font-weight: 600;
        }
        .line-total {
          font: 600 14px/1 var(--serif);
          color: var(--gold);
        }
        .remove-btn {
          background: none;
          border: none;
          color: var(--muted);
          cursor: pointer;
          padding: 4px;
          border-radius: 4px;
        }
        .remove-btn:hover {
          color: #ef4444;
          background: rgba(239, 68, 68, 0.1);
        }
        .cart-footer {
          padding: 20px;
          border-top: 1px solid var(--line);
          background: var(--bg);
        }
        .cart-summary {
          margin-bottom: 16px;
        }
        .summary-row {
          display: flex;
          justify-content: space-between;
          padding: 8px 0;
          font-size: 14px;
        }
        .summary-row.total {
          font: 600 18px/1 var(--serif);
          border-top: 1px solid var(--line);
          margin-top: 8px;
          padding-top: 16px;
        }
        .checkout-btn {
          width: 100%;
          height: 48px;
          background: var(--sky);
          color: #06192b;
          border: none;
          border-radius: 8px;
          font: 600 16px/1 var(--sans);
          cursor: pointer;
        }
        .checkout-btn:hover {
          background: #56aee0;
        }
        .cart-note {
          margin-top: 12px;
          font-size: 12px;
          color: var(--muted);
          text-align: center;
        }
      `}</style>
    </>
  );
}