"use client";

import Link from "next/link";
import { Minus, Plus } from "lucide-react";
import type { PublicCatalogProduct } from "@/features/catalog/domain/catalog-schema";
import { priceForQuantity } from "@/features/catalog/domain/pricing";
import { formatHnl } from "@/lib/currency";
import { useCart } from "@/features/cart/cart-provider";
import { CatalogImage } from "@/features/catalog/components/catalog-image";
import { availableProductQuantity } from "@/features/cart/cart-validation";

export function ProductCard({ product }: { product: PublicCatalogProduct }) {
  const { lines, addLine, setQuantity } = useCart();
  const quantity = availableProductQuantity(product, lines);
  const currentPrice = priceForQuantity(product, Math.max(1, quantity));
  const regularPrice = product.prices.find((price) => price.tier === "REGULAR");
  const requiresVariant = product.variants.length > 0;
  const hasAvailableVariant = product.variants.some(
    (variant) => variant.availability !== "UNAVAILABLE",
  );
  const canAdd =
    product.availability !== "UNAVAILABLE" && (!requiresVariant || hasAvailableVariant);
  const hasImage = product.images.length > 0;

  return (
    <article className="product-card">
      <Link
        className="product-card-link"
        href={`/productos/${product.slug}`}
        aria-label={`Ver ${product.name}`}
      >
        <div className="product-card-media">
          {hasImage ? (
            <CatalogImage
              images={product.images}
              sizes="(max-width: 700px) 50vw, (max-width: 1100px) 33vw, 25vw"
            />
          ) : (
            <span className="product-placeholder">MOTOMANÍA</span>
          )}
          {product.badge ? <span className="product-badge">{product.badge}</span> : null}
        </div>
        <div className="product-card-copy">
          <div className="product-card-meta">
            <span>{product.category.name}</span>
            <span>VER PRODUCTO →</span>
          </div>
          <h3>{product.name}</h3>
          <div className="product-card-price">
            <strong>
              {formatHnl((quantity ? currentPrice : regularPrice)?.unitPriceCents || 0)}
            </strong>
            {product.compareAtPriceCents ? (
              <del>{formatHnl(product.compareAtPriceCents)}</del>
            ) : null}
          </div>
          <span className={`availability${canAdd ? "" : " unavailable"}`}>
            <i aria-hidden />
            {quantity
              ? `${quantity} ${quantity === 1 ? "unidad" : "unidades"} en tu carrito`
              : canAdd
                ? "Disponible para cotizar"
                : "No disponible"}
          </span>
        </div>
      </Link>

      <div className="product-card-action">
        {requiresVariant && canAdd ? (
          <Link className="quick-add-button choose-variant" href={`/productos/${product.slug}`}>
            ELEGIR OPCIÓN
          </Link>
        ) : quantity ? (
          <div className="card-stepper" aria-label={`Cantidad de ${product.name}`}>
            <button
              type="button"
              aria-label={`Reducir ${product.name}`}
              onClick={() => setQuantity(`${product.id}:`, quantity - 1)}
            >
              <Minus aria-hidden />
            </button>
            <span aria-live="polite">{quantity}</span>
            <button
              type="button"
              aria-label={`Aumentar ${product.name}`}
              onClick={() => addLine({ productId: product.id })}
            >
              <Plus aria-hidden />
            </button>
          </div>
        ) : (
          <button
            className="quick-add-button"
            type="button"
            disabled={!canAdd}
            onClick={() => addLine({ productId: product.id })}
          >
            {canAdd ? "AGREGAR" : "NO DISPONIBLE"} {canAdd ? <Plus aria-hidden /> : null}
          </button>
        )}
      </div>
    </article>
  );
}
