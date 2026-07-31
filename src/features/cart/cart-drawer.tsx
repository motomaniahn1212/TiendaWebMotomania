"use client";

import Link from "next/link";
import Image from "next/image";
import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { whatsappUrl } from "@/config/site";
import { formatHnl } from "@/lib/currency";
import type { ResolvedCart } from "@/features/cart/cart-api";
import { useCart } from "@/features/cart/cart-provider";

const emptyCart: ResolvedCart = {
  items: [],
  totalCents: 0,
  totalItems: 0,
  pricedAt: "",
  recommendations: [],
};

type CartResolution = {
  requestKey: string;
  cart: ResolvedCart;
  error: string;
};

const emptyResolution: CartResolution = {
  requestKey: "",
  cart: emptyCart,
  error: "",
};

export function CartDrawer() {
  const { lines, isOpen, closeCart, setQuantity, removeLine, clear } = useCart();
  const [resolution, setResolution] = useState<CartResolution>(emptyResolution);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const requestKey = JSON.stringify(lines);
  const isCurrentResolution = resolution.requestKey === requestKey;
  const resolved = isCurrentResolution ? resolution.cart : emptyCart;
  const error = isCurrentResolution ? resolution.error : "";
  const loading = isOpen && lines.length > 0 && !isCurrentResolution;
  const closeAndReset = useCallback(() => {
    setResolution(emptyResolution);
    closeCart();
  }, [closeCart]);

  useEffect(() => {
    if (!isOpen) return;
    closeButtonRef.current?.focus();
    const backgroundElements = Array.from(
      document.querySelectorAll<HTMLElement>(
        "body > .skip-link, body > .utility-bar, body > .site-header, body > .mobile-navigation, body > main, body > footer, body > .assistant-root",
      ),
    );
    const previousStates = backgroundElements.map((element) => ({
      element,
      inert: element.inert,
      ariaHidden: element.getAttribute("aria-hidden"),
    }));
    for (const element of backgroundElements) {
      element.inert = true;
      element.setAttribute("aria-hidden", "true");
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        closeAndReset();
        return;
      }
      if (event.key !== "Tab") return;

      const drawer = closeButtonRef.current?.closest<HTMLElement>(".cart-drawer");
      const focusable = drawer
        ? Array.from(
            drawer.querySelectorAll<HTMLElement>(
              'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
            ),
          )
        : [];
      if (!focusable.length) return;

      const first = focusable.at(0);
      const last = focusable.at(-1);
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      for (const state of previousStates) {
        state.element.inert = state.inert;
        if (state.ariaHidden === null) state.element.removeAttribute("aria-hidden");
        else state.element.setAttribute("aria-hidden", state.ariaHidden);
      }
    };
  }, [closeAndReset, isOpen]);

  useEffect(() => {
    if (!isOpen || lines.length === 0) return;

    const controller = new AbortController();

    fetch("/api/catalog/cart", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lines }),
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("No se pudo actualizar el carrito.");
        return (await response.json()) as ResolvedCart;
      })
      .then((cart) => setResolution({ requestKey, cart, error: "" }))
      .catch((caught: unknown) => {
        if (caught instanceof DOMException && caught.name === "AbortError") return;
        setResolution({
          requestKey,
          cart: emptyCart,
          error: "No pudimos verificar los precios. Probá de nuevo en un momento.",
        });
      });

    return () => controller.abort();
    // requestKey representa exactamente el carrito que debe recalcularse.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, requestKey]);

  const checkoutUrl = useMemo(() => {
    const validItems = resolved.items.filter((item) => item.valid);
    if (!validItems.length) return "";

    const detail = validItems.map(
      (item) =>
        `• ${item.quantity} × ${item.name}${item.variantLabel ? ` (${item.variantLabel})` : ""} — ${formatHnl(item.subtotalCents)}`,
    );
    return whatsappUrl(
      [
        "Hola Motomanía, quiero cotizar este carrito:",
        "",
        ...detail,
        "",
        `Total estimado: ${formatHnl(resolved.totalCents)}`,
        "Por favor confirmen existencia, precio final y envío.",
      ].join("\n"),
    );
  }, [resolved]);

  if (!isOpen) return null;

  return (
    <div className="cart-layer">
      <button
        className="drawer-backdrop"
        type="button"
        aria-label="Cerrar carrito"
        onClick={closeAndReset}
      />
      <aside className="cart-drawer" role="dialog" aria-modal="true" aria-labelledby="cart-title">
        <header className="drawer-header">
          <div>
            <p>LISTO PARA COTIZAR</p>
            <h2 id="cart-title">Tu carrito</h2>
          </div>
          <button
            ref={closeButtonRef}
            className="icon-button"
            type="button"
            aria-label="Cerrar carrito"
            onClick={closeAndReset}
          >
            <X aria-hidden />
          </button>
        </header>

        <div className="drawer-content" aria-live="polite" aria-busy={loading}>
          {lines.length === 0 ? (
            <div className="empty-cart">
              <ShoppingBag aria-hidden />
              <h3>Tu próxima ruta empieza acá.</h3>
              <p>Agregá productos y te preparamos el mensaje para WhatsApp.</p>
              <Link className="button-primary" href="/productos" onClick={closeAndReset}>
                VER PRODUCTOS
              </Link>
            </div>
          ) : (
            <>
              {loading && !resolved.items.length ? (
                <p className="cart-loading">Verificando precios actuales…</p>
              ) : null}
              {error ? <p className="cart-error">{error}</p> : null}
              <div className="cart-lines">
                {resolved.items.map((item) => (
                  <article
                    className={item.valid ? "cart-line" : "cart-line invalid"}
                    key={item.key}
                  >
                    <div className="cart-line-image">
                      {item.imageUrl ? (
                        <picture>
                          <img
                            src={item.imageUrl}
                            alt={item.imageAlt}
                            width={86}
                            height={86}
                            loading="lazy"
                            decoding="async"
                          />
                        </picture>
                      ) : (
                        <span>MM</span>
                      )}
                    </div>
                    <div className="cart-line-copy">
                      {item.slug ? (
                        <Link href={`/productos/${item.slug}`} onClick={closeAndReset}>
                          <h3>{item.name}</h3>
                        </Link>
                      ) : (
                        <h3>{item.name}</h3>
                      )}
                      <p>
                        {item.variantLabel ? `Opción: ${item.variantLabel} · ` : ""}
                        {item.sku}
                      </p>
                      {item.issue ? <small>{item.issue}</small> : null}
                      {item.valid ? <strong>{formatHnl(item.unitPriceCents)} c/u</strong> : null}
                      <div className="cart-line-actions">
                        <div className="cart-mini-stepper">
                          <button
                            type="button"
                            aria-label={`Reducir ${item.name}`}
                            onClick={() => setQuantity(item.key, item.quantity - 1)}
                          >
                            <Minus aria-hidden />
                          </button>
                          <span>{item.quantity}</span>
                          <button
                            type="button"
                            aria-label={`Aumentar ${item.name}`}
                            onClick={() => setQuantity(item.key, item.quantity + 1)}
                          >
                            <Plus aria-hidden />
                          </button>
                        </div>
                        <button
                          className="remove-line"
                          type="button"
                          aria-label={`Eliminar ${item.name}`}
                          onClick={() => removeLine(item.key)}
                        >
                          <Trash2 aria-hidden />
                        </button>
                      </div>
                    </div>
                    {item.valid ? (
                      <strong className="cart-line-subtotal">
                        {formatHnl(item.subtotalCents)}
                      </strong>
                    ) : null}
                  </article>
                ))}
              </div>
              {resolved.recommendations.length ? (
                <section
                  className="cart-recommendations"
                  aria-labelledby="cart-recommendations-title"
                >
                  <h3 id="cart-recommendations-title">CLIENTES TAMBIÉN COMBINARON CON</h3>
                  <div>
                    {resolved.recommendations.map((product) => (
                      <Link
                        key={product.productId}
                        href={`/productos/${product.slug}`}
                        onClick={closeAndReset}
                      >
                        {product.imageUrl ? (
                          <Image
                            src={product.imageUrl}
                            alt={product.imageAlt}
                            width={54}
                            height={54}
                            loading="lazy"
                          />
                        ) : (
                          <i aria-hidden>MM</i>
                        )}
                        <span>
                          {product.name}
                          <strong>Desde {formatHnl(product.priceCents)} →</strong>
                        </span>
                      </Link>
                    ))}
                  </div>
                </section>
              ) : null}
            </>
          )}
        </div>

        {lines.length ? (
          <footer className="drawer-footer">
            <button className="clear-cart" type="button" onClick={clear}>
              Vaciar carrito
            </button>
            <div className="cart-total">
              <span>TOTAL ESTIMADO</span>
              <strong>{formatHnl(resolved.totalCents)}</strong>
            </div>
            <p>No se cobra en esta web. Un asesor confirmará existencia, precio y envío.</p>
            {checkoutUrl && !error && !loading ? (
              <a
                className="button-primary checkout-button"
                href={checkoutUrl}
                target="_blank"
                rel="noreferrer"
              >
                FINALIZAR POR WHATSAPP ↗
              </a>
            ) : (
              <button className="button-primary checkout-button" type="button" disabled>
                {loading ? "ACTUALIZANDO…" : "REVISÁ EL CARRITO"}
              </button>
            )}
          </footer>
        ) : null}
      </aside>
    </div>
  );
}
