import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Check, PackageCheck, ShieldCheck } from "lucide-react";
import { unstable_cache } from "next/cache";
import { notFound } from "next/navigation";
import { ProductGrid } from "@/features/catalog/components/product-grid";
import { ProductPurchasePanel } from "@/features/catalog/components/product-purchase-panel";
import { createCatalogRepository } from "@/server/repositories/catalog-repository";
import { demoProducts } from "@/data/demo-products";
import { siteConfig } from "@/config/site";
import { serializeJsonLd } from "@/lib/json-ld";
import { CatalogImage } from "@/features/catalog/components/catalog-image";
import { catalogImagePositions, largestCatalogImage } from "@/features/catalog/domain/images";

export const revalidate = 300;

type ProductPageProps = {
  params: Promise<{ slug: string }>;
};

const getProduct = unstable_cache(
  async (slug: string) => {
    const repository = createCatalogRepository({ demoProducts });
    return repository.findBySlug(slug);
  },
  ["catalog-product"],
  { revalidate: 300, tags: ["catalog"] },
);

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProduct(slug);

  if (!product) {
    return { title: "Producto no encontrado" };
  }

  const description = product.description.slice(0, 155);
  const primaryImage = largestCatalogImage(product.images);

  return {
    title: product.name,
    description,
    alternates: { canonical: `/productos/${product.slug}` },
    openGraph: {
      type: "website",
      title: product.name,
      description,
      images: primaryImage ? [{ url: primaryImage.url, alt: primaryImage.altText }] : undefined,
    },
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const product = await getProduct(slug);

  if (!product) notFound();

  const repository = createCatalogRepository({ demoProducts });
  const relatedResult = await repository.list({
    categorySlug: product.category.slug,
    page: 1,
    pageSize: 5,
  });
  const related = relatedResult.items.filter((item) => item.id !== product.id).slice(0, 4);
  const galleryPositions = catalogImagePositions(product.images).slice(0, 4);
  const regularPrice =
    product.prices.find((price) => price.tier === "REGULAR")?.unitPriceCents || 0;

  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    sku: product.sku,
    description: product.description,
    image: galleryPositions
      .map((position) => largestCatalogImage(product.images, position)?.url)
      .filter((url): url is string => Boolean(url)),
    category: product.category.name,
    brand: { "@type": "Brand", name: siteConfig.shortName },
    offers: {
      "@type": "Offer",
      priceCurrency: "HNL",
      price: (regularPrice / 100).toFixed(2),
      url: `${siteConfig.url}/productos/${product.slug}`,
      availability:
        product.availability === "UNAVAILABLE"
          ? "https://schema.org/OutOfStock"
          : "https://schema.org/InStock",
    },
  };

  return (
    <div className="product-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(productJsonLd) }}
      />

      <div className="content-shell product-breadcrumb">
        <Link href="/productos">
          <ArrowLeft aria-hidden /> Volver al catálogo
        </Link>
        <span aria-hidden>/</span>
        <Link href={`/productos?categoria=${product.category.slug}`}>{product.category.name}</Link>
      </div>

      <div className="content-shell product-detail-grid">
        <section className="product-gallery" aria-label={`Imágenes de ${product.name}`}>
          {galleryPositions.length ? (
            galleryPositions.map((position, index) => (
              <div key={position} className="product-gallery-image">
                <CatalogImage
                  images={product.images}
                  position={position}
                  sizes="(max-width: 900px) 100vw, 55vw"
                  eager={index === 0}
                />
                {index === 0 && product.badge ? (
                  <span className="product-badge">{product.badge}</span>
                ) : null}
              </div>
            ))
          ) : (
            <div className="product-gallery-image">
              <span className="product-placeholder">MOTOMANÍA</span>
            </div>
          )}
        </section>

        <aside>
          <ProductPurchasePanel product={product} />
        </aside>
      </div>

      <section className="product-assurances">
        <div className="content-shell">
          <article>
            <ShieldCheck aria-hidden />
            <span>
              <strong>ASESORÍA ANTES DE COMPRAR</strong>
              Confirmamos talla y compatibilidad.
            </span>
          </article>
          <article>
            <PackageCheck aria-hidden />
            <span>
              <strong>ENVÍOS A TODA HONDURAS</strong>
              Coordinamos entrega por WhatsApp.
            </span>
          </article>
          <article>
            <Check aria-hidden />
            <span>
              <strong>PRECIO ACTUALIZADO</strong>
              Recalculamos el nivel por cantidad.
            </span>
          </article>
        </div>
      </section>

      {related.length ? (
        <section className="related-products catalog-section">
          <div className="content-shell">
            <div className="section-heading">
              <div>
                <p className="eyebrow">SEGUÍ EQUIPÁNDOTE</p>
                <h2 className="display-title">
                  TAMBIÉN PODRÍA
                  <br />
                  <em>INTERESARTE.</em>
                </h2>
              </div>
            </div>
            <ProductGrid products={related} />
          </div>
        </section>
      ) : null}
    </div>
  );
}
