"use client";

import { Check, Minus, Plus, ShoppingBag } from "lucide-react";
import { useMemo, useState } from "react";
import type { PublicCatalogProduct } from "@/features/catalog/domain/catalog-schema";
import { priceForQuantity, tierLabel } from "@/features/catalog/domain/pricing";
import { useCart } from "@/features/cart/cart-provider";
import { availableProductQuantity } from "@/features/cart/cart-validation";
import { whatsappUrl } from "@/config/site";
import { formatHnl } from "@/lib/currency";

export function ProductPurchasePanel({ product }: { product: PublicCatalogProduct }) {
  const { lines, addLine, openCart } = useCart();
  const variants = useMemo(
    () => [...product.variants].sort((left, right) => left.position - right.position),
    [product.variants],
  );
  const [variant, setVariant] = useState(variants.length === 1 ? (variants[0]?.code ?? "") : "");
  const [quantity, setQuantity] = useState(1);
  const [status, setStatus] = useState("");
  const existingQuantity = availableProductQuantity(product, lines);
  const price = priceForQuantity(product, existingQuantity + quantity);
  const selectedVariant = variants.find((item) => item.code === variant);
  const productAvailable = product.availability !== "UNAVAILABLE";
  const canAdd =
    productAvailable &&
    (variants.length === 0 ||
      Boolean(selectedVariant && selectedVariant.availability !== "UNAVAILABLE"));

  function addToCart() {
    if (!canAdd) {
      setStatus("Elegí una opción antes de agregar el producto.");
      return;
    }

    addLine({
      productId: product.id,
      quantity,
      variant: selectedVariant?.code,
    });
    setStatus(`${quantity} ${quantity === 1 ? "unidad agregada" : "unidades agregadas"}.`);
    openCart();
  }

  const productQuestion = whatsappUrl(
    [
      `Hola, me interesa ${product.name}.`,
      `SKU: ${product.sku}.`,
      selectedVariant ? `Opción: ${selectedVariant.label}.` : "",
      "¿Me confirman existencia y precio final?",
    ]
      .filter(Boolean)
      .join("\n"),
  );

  return (
    <section className="purchase-panel" aria-labelledby="purchase-title">
      <div className="product-detail-meta">
        <span>{product.category.name}</span>
        <span>SKU {product.sku}</span>
      </div>
      <h1 id="purchase-title">{product.name}</h1>
      <p className="product-description">{product.description}</p>

      <div className="product-live-price" aria-live="polite">
        <span>{tierLabel(price?.tier || "REGULAR")}</span>
        <strong>{formatHnl(price?.unitPriceCents || 0)}</strong>
        <small>
          por unidad · precio según {existingQuantity + quantity} en total para este producto
        </small>
      </div>

      <div className="price-tier-list" aria-label="Precios por cantidad">
        {[...product.prices]
          .sort((left, right) => left.minQuantity - right.minQuantity)
          .map((tier) => (
            <div key={tier.tier} className={tier.tier === price?.tier ? "active" : undefined}>
              <span>{tier.minQuantity === 1 ? "1 unidad" : `${tier.minQuantity}+ unidades`}</span>
              <strong>{formatHnl(tier.unitPriceCents)} c/u</strong>
            </div>
          ))}
      </div>

      {variants.length ? (
        <fieldset className="variant-picker">
          <legend>Elegí una opción</legend>
          <div>
            {variants.map((item) => {
              const disabled = item.availability === "UNAVAILABLE";
              return (
                <label
                  key={item.code}
                  className={variant === item.code ? "selected" : undefined}
                  aria-disabled={disabled}
                >
                  <input
                    type="radio"
                    name="variant"
                    value={item.code}
                    checked={variant === item.code}
                    disabled={disabled}
                    onChange={(event) => {
                      setVariant(event.target.value);
                      setStatus("");
                    }}
                  />
                  {variant === item.code ? <Check aria-hidden /> : null}
                  <span>{item.label}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
      ) : null}

      <div className="purchase-controls">
        <div className="quantity-control" aria-label="Cantidad">
          <button
            type="button"
            aria-label="Reducir cantidad"
            onClick={() => setQuantity((current) => Math.max(1, current - 1))}
          >
            <Minus aria-hidden />
          </button>
          <span aria-live="polite">{quantity}</span>
          <button
            type="button"
            aria-label="Aumentar cantidad"
            onClick={() => setQuantity((current) => Math.min(99, current + 1))}
          >
            <Plus aria-hidden />
          </button>
        </div>
        <button
          className="button-primary purchase-button"
          type="button"
          disabled={!canAdd}
          onClick={addToCart}
        >
          AGREGAR AL CARRITO <ShoppingBag aria-hidden />
        </button>
      </div>

      <p className="purchase-status" aria-live="polite">
        {status ||
          (!productAvailable
            ? "Este producto no está disponible para agregar al carrito."
            : !canAdd
              ? "Elegí una opción disponible para continuar."
              : "")}
      </p>
      <p className="availability-note">
        El precio, color y existencia final se confirman con un asesor antes de comprar.
      </p>
      <a className="product-whatsapp-link" href={productQuestion} target="_blank" rel="noreferrer">
        CONSULTAR ESTE PRODUCTO POR WHATSAPP ↗
      </a>
    </section>
  );
}
