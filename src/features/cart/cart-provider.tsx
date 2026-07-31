"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  CART_STORAGE_KEY,
  readCartFromStorage,
  type CartLine,
  type StoredCart,
} from "./cart-storage";
import { cartLineKey } from "./cart-types";

type AddLine = Pick<CartLine, "productId" | "variant"> & { quantity?: number };

type CartContextValue = {
  lines: CartLine[];
  totalItems: number;
  isReady: boolean;
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addLine: (line: AddLine) => void;
  setQuantity: (key: string, quantity: number) => void;
  removeLine: (key: string) => void;
  clear: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<StoredCart>({ version: 3, lines: [] });
  const [isReady, setIsReady] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const openerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    let active = true;
    const storedCart = readCartFromStorage(window.localStorage);

    queueMicrotask(() => {
      if (!active) return;
      setCart(storedCart);
      setIsReady(true);
    });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!isReady) return;
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  }, [cart, isReady]);

  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key === CART_STORAGE_KEY) setCart(readCartFromStorage(window.localStorage));
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  useEffect(() => {
    document.body.dataset.overlayOpen = isOpen ? "true" : "false";
    return () => {
      delete document.body.dataset.overlayOpen;
    };
  }, [isOpen]);

  const addLine = useCallback((incoming: AddLine) => {
    setCart((current) => {
      const key = cartLineKey(incoming);
      const quantity = Math.max(1, Math.min(99, incoming.quantity || 1));
      const found = current.lines.find((line) => cartLineKey(line) === key);
      const lines = found
        ? current.lines.map((line) =>
            cartLineKey(line) === key
              ? { ...line, quantity: Math.min(99, line.quantity + quantity) }
              : line,
          )
        : current.lines.length >= 100
          ? current.lines
          : [...current.lines, { ...incoming, quantity }];
      return { version: 3, lines };
    });
  }, []);

  const setQuantity = useCallback((key: string, quantity: number) => {
    setCart((current) => ({
      version: 3,
      lines:
        quantity <= 0
          ? current.lines.filter((line) => cartLineKey(line) !== key)
          : current.lines.map((line) =>
              cartLineKey(line) === key
                ? { ...line, quantity: Math.min(99, Math.floor(quantity)) }
                : line,
            ),
    }));
  }, []);

  const removeLine = useCallback((key: string) => setQuantity(key, 0), [setQuantity]);
  const openCart = useCallback(() => {
    openerRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setIsOpen(true);
  }, []);
  const closeCart = useCallback(() => {
    setIsOpen(false);
    window.requestAnimationFrame(() => openerRef.current?.focus());
  }, []);

  const value = useMemo<CartContextValue>(
    () => ({
      lines: cart.lines,
      totalItems: cart.lines.reduce((sum, line) => sum + line.quantity, 0),
      isReady,
      isOpen,
      openCart,
      closeCart,
      addLine,
      setQuantity,
      removeLine,
      clear: () => setCart({ version: 3, lines: [] }),
    }),
    [addLine, cart.lines, closeCart, isOpen, isReady, openCart, removeLine, setQuantity],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const value = useContext(CartContext);
  if (!value) throw new Error("useCart debe usarse dentro de CartProvider");
  return value;
}
