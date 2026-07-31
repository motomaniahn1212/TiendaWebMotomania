import type { MetadataRoute } from "next";
import { siteConfig } from "@/config/site";
import { createCatalogRepository } from "@/server/repositories/catalog-repository";
import { demoProducts } from "@/data/demo-products";

export const revalidate = 900;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const repository = createCatalogRepository({ demoProducts });
  const products = await repository.listSitemapEntries();

  return [
    {
      url: siteConfig.url,
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${siteConfig.url}/productos`,
      changeFrequency: "hourly",
      priority: 0.9,
    },
    ...products.map((product) => ({
      url: `${siteConfig.url}/productos/${product.slug}`,
      lastModified: product.sourceUpdatedAt,
      changeFrequency: "daily" as const,
      priority: 0.8,
    })),
  ];
}
