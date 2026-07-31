import type { PublicCatalogProduct } from "@/features/catalog/domain/catalog-schema";
import { ProductCard } from "./product-card";

export function ProductGrid({
  products,
  emptyMessage = "No encontramos productos con esos filtros.",
}: {
  products: PublicCatalogProduct[];
  emptyMessage?: string;
}) {
  if (!products.length) {
    return (
      <div className="catalog-empty">
        <span>0</span>
        <h2>SIN RESULTADOS</h2>
        <p>{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="product-grid">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}
