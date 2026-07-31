import type { Metadata } from "next";
import Link from "next/link";
import { Search, X } from "lucide-react";
import { ProductGrid } from "@/features/catalog/components/product-grid";
import { createCatalogRepository } from "@/server/repositories/catalog-repository";
import { demoProducts } from "@/data/demo-products";
import { firstSearchParam } from "@/lib/search-params";

export const metadata: Metadata = {
  title: "Catálogo de productos",
  description: "Explorá cascos, guantes, accesorios y repuestos para moto en Motomanía Honduras.",
  alternates: { canonical: "/productos" },
};

type ProductsPageProps = {
  searchParams: Promise<{
    q?: string | string[];
    categoria?: string | string[];
    pagina?: string | string[];
  }>;
};

function productUrl(input: { q: string; category: string; page?: number }) {
  const params = new URLSearchParams();
  if (input.q) params.set("q", input.q);
  if (input.category) params.set("categoria", input.category);
  if (input.page && input.page > 1) params.set("pagina", String(input.page));
  const query = params.toString();
  return query ? `/productos?${query}` : "/productos";
}

function paginationItems(current: number, total: number): Array<number | "ellipsis"> {
  if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1);
  const visible = new Set([1, total, current - 2, current - 1, current, current + 1, current + 2]);
  const pages = [...visible].filter((page) => page >= 1 && page <= total).sort((a, b) => a - b);
  const items: Array<number | "ellipsis"> = [];
  pages.forEach((page, index) => {
    if (index > 0 && page - pages[index - 1]! > 1) items.push("ellipsis");
    items.push(page);
  });
  return items;
}

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  const params = await searchParams;
  const query = firstSearchParam(params.q).trim().slice(0, 100);
  const category = firstSearchParam(params.categoria).trim().slice(0, 80);
  const parsedPage = Number(firstSearchParam(params.pagina) || 1);
  const page = Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  const repository = createCatalogRepository({ demoProducts });
  const [result, databaseCategories] = await Promise.all([
    repository.list({
      page,
      pageSize: 8,
      search: query || undefined,
      categorySlug: category || undefined,
    }),
    repository.listCategories(),
  ]);
  const categories = [
    { label: "Todos", slug: "" },
    ...databaseCategories.map((item) => ({
      label: item.name,
      slug: item.slug,
    })),
  ];

  return (
    <div className="catalog-page">
      <header className="catalog-page-header">
        <div className="content-shell">
          <p className="eyebrow">CATÁLOGO PAGINADO · CARGA RÁPIDA</p>
          <h1 className="display-title">
            ENCONTRÁ LO QUE
            <br />
            <em>TU MOTO NECESITA.</em>
          </h1>
          <p>
            Buscá por nombre, SKU o categoría. Mostramos resultados paginados para que todo cargue
            rápido incluso con miles de productos.
          </p>
        </div>
      </header>

      <section className="catalog-page-body content-shell" aria-label="Catálogo">
        <form className="catalog-search" action="/productos">
          <Search aria-hidden />
          <label className="sr-only" htmlFor="catalog-query">
            Buscar en el catálogo
          </label>
          <input
            id="catalog-query"
            name="q"
            type="search"
            defaultValue={query}
            placeholder="Nombre, SKU o descripción"
            maxLength={100}
          />
          {category ? <input type="hidden" name="categoria" value={category} /> : null}
          <button className="button-primary" type="submit">
            BUSCAR
          </button>
          {query ? (
            <Link
              className="catalog-clear"
              href={productUrl({ q: "", category })}
              aria-label="Limpiar búsqueda"
            >
              <X aria-hidden />
            </Link>
          ) : null}
        </form>

        <div className="catalog-toolbar">
          <nav className="catalog-filters" aria-label="Categorías">
            {categories.map((item) => (
              <Link
                key={item.slug}
                className={item.slug === category ? "active" : undefined}
                href={productUrl({ q: query, category: item.slug })}
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <p>
            <strong>{result.total.toLocaleString("es-HN")}</strong>{" "}
            {result.total === 1 ? "producto" : "productos"}
          </p>
        </div>

        <ProductGrid products={result.items} />

        {result.totalPages > 1 ? (
          <nav className="catalog-pagination" aria-label="Páginas del catálogo">
            <Link
              aria-disabled={result.page <= 1}
              tabIndex={result.page <= 1 ? -1 : undefined}
              href={productUrl({ q: query, category, page: Math.max(1, result.page - 1) })}
            >
              ← ANTERIOR
            </Link>
            <div className="pagination-numbers">
              {paginationItems(result.page, result.totalPages).map((item, index) =>
                item === "ellipsis" ? (
                  <span key={`ellipsis-${index}`} aria-hidden>
                    …
                  </span>
                ) : (
                  <Link
                    key={item}
                    href={productUrl({ q: query, category, page: item })}
                    aria-current={item === result.page ? "page" : undefined}
                    aria-label={`Página ${item}`}
                  >
                    {item}
                  </Link>
                ),
              )}
            </div>
            <Link
              aria-disabled={result.page >= result.totalPages}
              tabIndex={result.page >= result.totalPages ? -1 : undefined}
              href={productUrl({
                q: query,
                category,
                page: Math.min(result.totalPages, result.page + 1),
              })}
            >
              SIGUIENTE →
            </Link>
          </nav>
        ) : null}
      </section>
    </div>
  );
}
