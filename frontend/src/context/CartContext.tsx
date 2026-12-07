import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { PublicProduct } from '../types/api';

export interface CartItem {
  productId: string;
  name: string;
  categoryName: string;
  imageUrl: string | null;
  quantity: number;
  note: string;
}

interface CartContextValue {
  items: CartItem[];
  totalItems: number;
  addItem: (
    product: Pick<PublicProduct, 'id' | 'name' | 'categoryName' | 'imageUrl'>,
    quantity?: number,
    note?: string
  ) => void;
  removeItem: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  updateNote: (productId: string, note: string) => void;
  clearCart: () => void;
}

const STORAGE_KEY = 'diouan_cart_v1';

const CartContext = createContext<CartContextValue | undefined>(undefined);

function loadInitialCart(): CartItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is CartItem =>
        typeof item === 'object' &&
        item !== null &&
        typeof item.productId === 'string' &&
        typeof item.name === 'string' &&
        typeof item.quantity === 'number' &&
        item.quantity > 0
    );
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(loadInitialCart);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
  }, [items]);

  const addItem = useCallback(
    (
      product: Pick<PublicProduct, 'id' | 'name' | 'categoryName' | 'imageUrl'>,
      quantity = 1,
      note = ''
    ) => {
      const safeQty = Math.max(1, Math.min(50, Math.floor(quantity)));
      setItems((prev) => {
        const existingIndex = prev.findIndex((i) => i.productId === product.id);
        if (existingIndex >= 0) {
          const next = [...prev];
          const existing = next[existingIndex];
          next[existingIndex] = {
            ...existing,
            quantity: Math.min(50, existing.quantity + safeQty),
            note: note.trim() ? note : existing.note,
          };
          return next;
        }
        return [
          ...prev,
          {
            productId: product.id,
            name: product.name,
            categoryName: product.categoryName,
            imageUrl: product.imageUrl ?? null,
            quantity: safeQty,
            note,
          },
        ];
      });
    },
    []
  );

  const removeItem = useCallback((productId: string) => {
    setItems((prev) => prev.filter((item) => item.productId !== productId));
  }, []);

  const updateQuantity = useCallback((productId: string, quantity: number) => {
    if (quantity <= 0) {
      setItems((prev) => prev.filter((item) => item.productId !== productId));
      return;
    }
    const safeQty = Math.min(50, Math.floor(quantity));
    setItems((prev) =>
      prev.map((item) =>
        item.productId === productId ? { ...item, quantity: safeQty } : item
      )
    );
  }, []);

  const updateNote = useCallback((productId: string, note: string) => {
    setItems((prev) =>
      prev.map((item) => (item.productId === productId ? { ...item, note } : item))
    );
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const totalItems = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      totalItems,
      addItem,
      removeItem,
      updateQuantity,
      updateNote,
      clearCart,
    }),
    [items, totalItems, addItem, removeItem, updateQuantity, updateNote, clearCart]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart doit être utilisé dans un CartProvider.');
  }
  return ctx;
}
