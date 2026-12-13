'use client';

import { createContext, useContext, useState, useEffect, useRef, ReactNode, useCallback } from 'react';
import { useCurrency } from './currency-context';
import { formatMoney } from '@/lib/data';

export interface CartItem {
  id: number;
  title: string;
  price: number;
  currency: string;
  quantity: number;
}

interface CartContextType {
  items: CartItem[];
  addItem: (book: { id: number; title: string; price: number; currency: string }) => void;
  removeItem: (id: number) => void;
  updateQuantity: (id: number, quantity: number) => void;
  clearCart: () => void;
  getTotal: () => number;
  getItemCount: () => number;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  synced: boolean;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const { currency } = useCurrency();
  const [items, setItems] = useState<CartItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [synced, setSynced] = useState(false);
  const itemsRef = useRef<CartItem[]>([]);

  // Load cart from localStorage on mount
  useEffect(() => {
    const savedCart = localStorage.getItem('ticu-cart');
    let loaded: CartItem[] = [];
    if (savedCart) {
      try {
        const parsed = JSON.parse(savedCart);
        if (Array.isArray(parsed)) loaded = parsed;
      } catch {
        loaded = [];
      }
    }
    itemsRef.current = loaded;
    setItems(loaded);
    setSynced(true);
  }, []);

  // Persist synchronously as well as in state. Navigating straight to checkout
  // after "Add to cart" can unmount this provider before an effect would run.
  const commit = useCallback((next: CartItem[]) => {
    itemsRef.current = next;
    setItems(next);
    try {
      localStorage.setItem('ticu-cart', JSON.stringify(next));
    } catch {
      /* storage unavailable — state still works for this page */
    }
  }, []);

  // Keep the ref aligned if items are ever replaced outside commit.
  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  const addItem = useCallback((book: { id: number; title: string; price: number; currency: string }) => {
    const prev = itemsRef.current;
    const existing = prev.find((item) => item.id === book.id);
    const next = existing
      ? prev.map((item) =>
          item.id === book.id ? { ...item, quantity: item.quantity + 1 } : item
        )
      : [
          ...prev,
          {
            id: book.id,
            title: book.title,
            price: book.price,
            currency: book.currency,
            quantity: 1,
          },
        ];
    commit(next);
  }, [commit]);

  const removeItem = useCallback((id: number) => {
    commit(itemsRef.current.filter((item) => item.id !== id));
  }, [commit]);

  const updateQuantity = useCallback((id: number, quantity: number) => {
    if (quantity <= 0) {
      commit(itemsRef.current.filter((item) => item.id !== id));
      return;
    }
    commit(itemsRef.current.map((item) => (item.id === id ? { ...item, quantity } : item)));
  }, [commit]);

  const clearCart = useCallback(() => {
    commit([]);
  }, [commit]);

  const getTotal = useCallback(() => {
    return items.reduce((total, item) => {
      // Use the price stored in the cart item (which is already in the selected currency)
      return total + item.price * item.quantity;
    }, 0);
  }, [items]);

  const getItemCount = useCallback(() => {
    return items.reduce((count, item) => count + item.quantity, 0);
  }, [items]);

  return (
    <CartContext.Provider value={{
      items,
      addItem,
      removeItem,
      updateQuantity,
      clearCart,
      getTotal,
      getItemCount,
      isOpen,
      setIsOpen,
      synced,
    }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}