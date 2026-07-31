import { redirect } from "next/navigation";
import { createCatalogRepository } from "@/server/repositories/catalog-repository";
import { demoProducts } from "@/data/demo-products";
import { firstSearchParam } from "@/lib/search-params";
import { MAX_PRODUCT_ID } from "@/features/catalog/domain/catalog-limits";

export const dynamic = "force-dynamic";

export default async function LegacyProductPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string | string[] }>;
}) {
  const { id } = await searchParams;
  const productId = Number(firstSearchParam(id));

  if (Number.isInteger(productId) && productId > 0 && productId <= MAX_PRODUCT_ID) {
    const repository = createCatalogRepository({ demoProducts });
    const product = await repository.findById(productId);
    if (product) redirect(`/productos/${product.slug}`);
  }

  redirect("/productos");
}
