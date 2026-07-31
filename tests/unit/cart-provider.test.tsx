import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { CART_STORAGE_KEY, cartLineKey } from "@/features/cart/cart-schema";
import { CartProvider, useCart } from "@/features/cart/cart-provider";

function CartHarness() {
  const cart = useCart();
  return (
    <div>
      <output aria-label="estado">
        {JSON.stringify({
          lines: cart.lines,
          totalItems: cart.totalItems,
          isReady: cart.isReady,
          isOpen: cart.isOpen,
        })}
      </output>
      <button type="button" onClick={() => cart.addLine({ productId: 10, variant: "M" })}>
        Agregar M
      </button>
      <button
        type="button"
        onClick={() => cart.addLine({ productId: 10, variant: "L", quantity: 2 })}
      >
        Agregar L
      </button>
      <button
        type="button"
        onClick={() => cart.setQuantity(cartLineKey({ productId: 10, variant: "M" }), 0)}
      >
        Quitar M
      </button>
      <button type="button" onClick={cart.openCart}>
        Abrir
      </button>
      <button type="button" onClick={cart.closeCart}>
        Cerrar
      </button>
      <button type="button" onClick={cart.clear}>
        Vaciar
      </button>
    </div>
  );
}

function readState() {
  return JSON.parse(screen.getByLabelText("estado").textContent || "{}") as {
    lines: Array<{ productId: number; variant?: string; quantity: number }>;
    totalItems: number;
    isReady: boolean;
    isOpen: boolean;
  };
}

describe("CartProvider", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("hidrata, agrupa la misma variante y mantiene variantes separadas", async () => {
    render(
      <CartProvider>
        <CartHarness />
      </CartProvider>,
    );

    await waitFor(() => expect(readState().isReady).toBe(true));
    fireEvent.click(screen.getByRole("button", { name: "Agregar M" }));
    fireEvent.click(screen.getByRole("button", { name: "Agregar M" }));
    fireEvent.click(screen.getByRole("button", { name: "Agregar L" }));

    expect(readState()).toMatchObject({
      totalItems: 4,
      lines: [
        { productId: 10, variant: "M", quantity: 2 },
        { productId: 10, variant: "L", quantity: 2 },
      ],
    });

    await waitFor(() =>
      expect(JSON.parse(window.localStorage.getItem(CART_STORAGE_KEY) || "{}")).toMatchObject({
        version: 3,
        lines: [
          { productId: 10, variant: "M", quantity: 2 },
          { productId: 10, variant: "L", quantity: 2 },
        ],
      }),
    );
  });

  it("recupera persistencia, elimina líneas y vacía el carrito", async () => {
    window.localStorage.setItem(
      CART_STORAGE_KEY,
      JSON.stringify({
        version: 3,
        lines: [{ productId: 10, variant: "M", quantity: 3 }],
      }),
    );
    render(
      <CartProvider>
        <CartHarness />
      </CartProvider>,
    );

    await waitFor(() => expect(readState().totalItems).toBe(3));
    fireEvent.click(screen.getByRole("button", { name: "Quitar M" }));
    expect(readState().lines).toEqual([]);

    fireEvent.click(screen.getByRole("button", { name: "Agregar L" }));
    fireEvent.click(screen.getByRole("button", { name: "Vaciar" }));
    expect(readState()).toMatchObject({ lines: [], totalItems: 0 });
  });

  it("expone el estado de overlay para bloquear el fondo", async () => {
    render(
      <CartProvider>
        <CartHarness />
      </CartProvider>,
    );
    await waitFor(() => expect(readState().isReady).toBe(true));

    fireEvent.click(screen.getByRole("button", { name: "Abrir" }));
    expect(document.body).toHaveAttribute("data-overlay-open", "true");

    fireEvent.click(screen.getByRole("button", { name: "Cerrar" }));
    expect(document.body).toHaveAttribute("data-overlay-open", "false");
  });

  it("sincroniza cambios válidos recibidos desde otra pestaña", async () => {
    render(
      <CartProvider>
        <CartHarness />
      </CartProvider>,
    );
    await waitFor(() => expect(readState().isReady).toBe(true));

    const stored = {
      version: 3 as const,
      lines: [{ productId: 15, quantity: 2 }],
    };
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(stored));
    act(() => {
      window.dispatchEvent(
        new StorageEvent("storage", {
          key: CART_STORAGE_KEY,
          newValue: JSON.stringify(stored),
        }),
      );
    });

    await waitFor(() => expect(readState().totalItems).toBe(2));
  });
});
