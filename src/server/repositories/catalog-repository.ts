import "server-only";

import { isLocalDemoCatalogAllowed } from "@/config/production-environment";
import type {
  Availability,
  PublicCatalogProduct,
} from "../../features/catalog/domain/catalog-schema";
import { publicCatalogProductSchema } from "../../features/catalog/domain/catalog-schema";
import { MAX_PRODUCT_ID } from "../../features/catalog/domain/catalog-limits";
import { getPublicProductVariants } from "../../features/catalog/domain/product-variants";
import { getPrismaClient } from "../database/client";
import { Prisma, type PrismaClient } from "../../generated/prisma/client";

export interface CatalogListQuery {
  page?: number;
  pageSize?: number;
  search?: string;
  categorySlug?: string;
  featured?: boolean;
  availability?: Availability;
}

export interface CatalogListResult {
  items: PublicCatalogProduct[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface CatalogSitemapEntry {
  slug: string;
  sourceUpdatedAt: string;
}

export interface CatalogCategory {
  slug: string;
  name: string;
}

export interface CatalogRepository {
  list(query?: CatalogListQuery): Promise<CatalogListResult>;
  findBySlug(slug: string): Promise<PublicCatalogProduct | null>;
  findById(id: number): Promise<PublicCatalogProduct | null>;
  findByIds(ids: readonly number[]): Promise<PublicCatalogProduct[]>;
  searchForAssistant(query: string, limit?: number): Promise<PublicCatalogProduct[]>;
  listCategories(): Promise<CatalogCategory[]>;
  listSitemapEntries(): Promise<CatalogSitemapEntry[]>;
}

interface ProductRecord {
  id: number;
  sku: string;
  slug: string;
  name: string;
  description: string;
  status: "ACTIVE" | "INACTIVE";
  availability: Availability;
  featured: boolean;
  compareAtPriceCents: number | null;
  badge: string | null;
  sourceUpdatedAt: Date;
  category: {
    slug: string;
    name: string;
  };
  variants: Array<{
    code: string;
    label: string;
    type: "SIZE" | "COLOR" | "OTHER";
    availability: Availability;
    position: number;
  }>;
  prices: Array<{
    tier: "REGULAR" | "DUO" | "WHOLESALE";
    minQuantity: number;
    unitPriceCents: number;
  }>;
  images: Array<{
    url: string;
    altText: string;
    width: number;
    height: number;
    format: "webp" | "avif";
    position: number;
    contentHash: string;
  }>;
}

const productRelations: Prisma.ProductInclude = {
  category: {
    select: {
      slug: true,
      name: true,
    },
  },
  variants: {
    orderBy: [{ position: "asc" }, { code: "asc" }],
    select: {
      code: true,
      label: true,
      type: true,
      availability: true,
      position: true,
    },
  },
  prices: {
    orderBy: {
      minQuantity: "asc",
    },
    select: {
      tier: true,
      minQuantity: true,
      unitPriceCents: true,
    },
  },
  images: {
    orderBy: [{ position: "asc" }, { width: "asc" }, { format: "asc" }],
    select: {
      url: true,
      altText: true,
      width: true,
      height: true,
      format: true,
      position: true,
      contentHash: true,
    },
  },
};

const productListRelations: Prisma.ProductInclude = {
  ...productRelations,
  images: {
    take: 6,
    orderBy: [{ position: "asc" }, { width: "asc" }, { format: "asc" }],
    select: {
      url: true,
      altText: true,
      width: true,
      height: true,
      format: true,
      position: true,
      contentHash: true,
    },
  },
};

function toPublicProduct(record: ProductRecord): PublicCatalogProduct {
  return publicCatalogProductSchema.parse({
    id: record.id,
    sku: record.sku,
    slug: record.slug,
    name: record.name,
    description: record.description,
    category: record.category,
    status: record.status,
    availability: record.availability,
    featured: record.featured,
    compareAtPriceCents: record.compareAtPriceCents,
    badge: record.badge,
    variants: getPublicProductVariants(record.category.slug, record.variants),
    prices: record.prices,
    images: record.images,
    sourceUpdatedAt: record.sourceUpdatedAt.toISOString(),
  });
}

function normalizeListQuery(
  query: CatalogListQuery = {},
): Required<Pick<CatalogListQuery, "page" | "pageSize" | "search" | "categorySlug">> &
  Pick<CatalogListQuery, "featured" | "availability"> {
  const page = Number.isInteger(query.page) ? Math.max(1, query.page ?? 1) : 1;
  const requestedPageSize = Number.isInteger(query.pageSize) ? (query.pageSize ?? 24) : 24;

  return {
    page,
    pageSize: Math.min(48, Math.max(1, requestedPageSize)),
    search: query.search?.trim().slice(0, 160) ?? "",
    categorySlug: query.categorySlug?.trim().slice(0, 96) ?? "",
    featured: query.featured,
    availability: query.availability,
  };
}

export class PrismaCatalogRepository implements CatalogRepository {
  constructor(private readonly client: PrismaClient = getPrismaClient()) {}

  private async listSearch(
    normalized: ReturnType<typeof normalizeListQuery>,
  ): Promise<CatalogListResult> {
    const search = normalized.search;
    const booleanSearch =
      search
        .normalize("NFD")
        .replace(/\p{Diacritic}/gu, "")
        .match(/[\p{L}\p{N}]{2,}/gu)
        ?.slice(0, 8)
        .map((term) => `${term}*`)
        .join(" ") ?? "__motomania_no_match__";
    const conditions: Prisma.Sql[] = [
      Prisma.sql`p.status = 'ACTIVE'`,
      Prisma.sql`(
        p.sku = ${search}
        OR p.sku LIKE CONCAT(${search}, '%')
        OR MATCH(p.sku, p.name, p.description)
          AGAINST (${booleanSearch} IN BOOLEAN MODE)
        OR c.slug LIKE CONCAT(${search}, '%')
        OR c.name LIKE CONCAT(${search}, '%')
      )`,
    ];
    if (normalized.categorySlug) {
      conditions.push(Prisma.sql`c.slug = ${normalized.categorySlug}`);
    }
    if (normalized.featured !== undefined) {
      conditions.push(Prisma.sql`p.featured = ${normalized.featured}`);
    }
    if (normalized.availability) {
      conditions.push(Prisma.sql`p.availability = ${normalized.availability}`);
    }
    const where = Prisma.join(conditions, " AND ");
    const offset = (normalized.page - 1) * normalized.pageSize;
    const [countRows, idRows] = await this.client.$transaction([
      this.client.$queryRaw<Array<{ total: bigint | number | string }>>(
        Prisma.sql`
          SELECT COUNT(*) AS total
          FROM Product AS p
          INNER JOIN Category AS c ON c.id = p.categoryId
          WHERE ${where}
        `,
      ),
      this.client.$queryRaw<Array<{ id: number }>>(
        Prisma.sql`
          SELECT p.id
          FROM Product AS p
          INNER JOIN Category AS c ON c.id = p.categoryId
          WHERE ${where}
          ORDER BY p.featured DESC, p.name ASC, p.id ASC
          LIMIT ${normalized.pageSize}
          OFFSET ${offset}
        `,
      ),
    ]);
    const ids = idRows.map((row) => Number(row.id));
    const records =
      ids.length === 0
        ? []
        : await this.client.product.findMany({
            where: {
              id: { in: ids },
              status: "ACTIVE",
            },
            include: productListRelations,
          });
    const order = new Map(ids.map((id, index) => [id, index]));
    records.sort(
      (left, right) =>
        (order.get(left.id) ?? Number.MAX_SAFE_INTEGER) -
        (order.get(right.id) ?? Number.MAX_SAFE_INTEGER),
    );
    const total = Number(countRows[0]?.total ?? 0);

    return {
      items: records.map((record) => toPublicProduct(record as unknown as ProductRecord)),
      page: normalized.page,
      pageSize: normalized.pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / normalized.pageSize)),
    };
  }

  async list(query: CatalogListQuery = {}): Promise<CatalogListResult> {
    const normalized = normalizeListQuery(query);
    if (normalized.search) {
      return this.listSearch(normalized);
    }
    const where = {
      status: "ACTIVE" as const,
      ...(normalized.categorySlug ? { category: { slug: normalized.categorySlug } } : {}),
      ...(normalized.featured === undefined ? {} : { featured: normalized.featured }),
      ...(normalized.availability ? { availability: normalized.availability } : {}),
    };

    const [total, records] = await this.client.$transaction([
      this.client.product.count({ where }),
      this.client.product.findMany({
        where,
        include: productListRelations,
        orderBy: [{ featured: "desc" }, { name: "asc" }, { id: "asc" }],
        skip: (normalized.page - 1) * normalized.pageSize,
        take: normalized.pageSize,
      }),
    ]);

    return {
      items: records.map((record) => toPublicProduct(record as unknown as ProductRecord)),
      page: normalized.page,
      pageSize: normalized.pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / normalized.pageSize)),
    };
  }

  async findBySlug(slug: string): Promise<PublicCatalogProduct | null> {
    const record = await this.client.product.findFirst({
      where: {
        slug,
        status: "ACTIVE",
      },
      include: productRelations,
    });
    return record ? toPublicProduct(record as unknown as ProductRecord) : null;
  }

  async findById(id: number): Promise<PublicCatalogProduct | null> {
    if (!Number.isInteger(id) || id <= 0 || id > MAX_PRODUCT_ID) {
      return null;
    }
    const record = await this.client.product.findFirst({
      where: {
        id,
        status: "ACTIVE",
      },
      include: productRelations,
    });
    return record ? toPublicProduct(record as unknown as ProductRecord) : null;
  }

  async findByIds(ids: readonly number[]): Promise<PublicCatalogProduct[]> {
    const uniqueIds = [
      ...new Set(
        ids.filter((id) => Number.isInteger(id) && id > 0 && id <= MAX_PRODUCT_ID).slice(0, 100),
      ),
    ];
    if (uniqueIds.length === 0) {
      return [];
    }
    const records = await this.client.product.findMany({
      where: {
        id: { in: uniqueIds },
        status: "ACTIVE",
      },
      include: productRelations,
      orderBy: { id: "asc" },
    });
    return records.map((record) => toPublicProduct(record as unknown as ProductRecord));
  }

  async searchForAssistant(query: string, limit = 10): Promise<PublicCatalogProduct[]> {
    const safeLimit = Math.min(10, Math.max(1, Math.trunc(limit)));
    const result = await this.list({
      page: 1,
      pageSize: safeLimit,
      search: query,
    });
    return result.items.slice(0, safeLimit);
  }

  async listCategories(): Promise<CatalogCategory[]> {
    return this.client.category.findMany({
      where: {
        products: {
          some: { status: "ACTIVE" },
        },
      },
      select: {
        slug: true,
        name: true,
      },
      orderBy: { name: "asc" },
    });
  }

  async listSitemapEntries(): Promise<CatalogSitemapEntry[]> {
    const entries = await this.client.product.findMany({
      where: { status: "ACTIVE" },
      select: {
        slug: true,
        sourceUpdatedAt: true,
      },
      orderBy: { id: "asc" },
    });
    return entries.map((entry) => ({
      slug: entry.slug,
      sourceUpdatedAt: entry.sourceUpdatedAt.toISOString(),
    }));
  }
}

export class MemoryCatalogRepository implements CatalogRepository {
  private readonly products: PublicCatalogProduct[];

  constructor(products: readonly PublicCatalogProduct[]) {
    this.products = products.map((product) => publicCatalogProductSchema.parse(product));
  }

  async list(query: CatalogListQuery = {}): Promise<CatalogListResult> {
    const normalized = normalizeListQuery(query);
    const search = normalized.search.toLocaleLowerCase("es-HN");
    const filtered = this.products
      .filter((product) => product.status === "ACTIVE")
      .filter(
        (product) => !normalized.categorySlug || product.category.slug === normalized.categorySlug,
      )
      .filter(
        (product) => normalized.featured === undefined || product.featured === normalized.featured,
      )
      .filter(
        (product) => !normalized.availability || product.availability === normalized.availability,
      )
      .filter((product) => {
        if (!search) {
          return true;
        }
        return [product.sku, product.name, product.description, product.category.name].some(
          (value) => value.toLocaleLowerCase("es-HN").includes(search),
        );
      })
      .sort(
        (left, right) =>
          Number(right.featured) - Number(left.featured) ||
          left.name.localeCompare(right.name, "es-HN") ||
          left.id - right.id,
      );
    const start = (normalized.page - 1) * normalized.pageSize;

    return {
      items: filtered.slice(start, start + normalized.pageSize),
      page: normalized.page,
      pageSize: normalized.pageSize,
      total: filtered.length,
      totalPages: Math.max(1, Math.ceil(filtered.length / normalized.pageSize)),
    };
  }

  async findBySlug(slug: string): Promise<PublicCatalogProduct | null> {
    return (
      this.products.find((product) => product.slug === slug && product.status === "ACTIVE") ?? null
    );
  }

  async findById(id: number): Promise<PublicCatalogProduct | null> {
    return (
      this.products.find((product) => product.id === id && product.status === "ACTIVE") ?? null
    );
  }

  async findByIds(ids: readonly number[]): Promise<PublicCatalogProduct[]> {
    const requested = new Set(
      ids.filter((id) => Number.isInteger(id) && id > 0 && id <= MAX_PRODUCT_ID).slice(0, 100),
    );
    return this.products
      .filter((product) => product.status === "ACTIVE" && requested.has(product.id))
      .sort((left, right) => left.id - right.id);
  }

  async searchForAssistant(query: string, limit = 10): Promise<PublicCatalogProduct[]> {
    const result = await this.list({ search: query });
    return result.items.slice(0, Math.min(10, Math.max(1, Math.trunc(limit))));
  }

  async listCategories(): Promise<CatalogCategory[]> {
    const categories = new Map<string, CatalogCategory>();
    for (const product of this.products) {
      if (product.status === "ACTIVE") {
        categories.set(product.category.slug, product.category);
      }
    }
    return [...categories.values()].sort((left, right) =>
      left.name.localeCompare(right.name, "es-HN"),
    );
  }

  async listSitemapEntries(): Promise<CatalogSitemapEntry[]> {
    return this.products
      .filter((product) => product.status === "ACTIVE")
      .sort((left, right) => left.id - right.id)
      .map((product) => ({
        slug: product.slug,
        sourceUpdatedAt: product.sourceUpdatedAt,
      }));
  }
}

const memoryRepositoryCache = new WeakMap<object, MemoryCatalogRepository>();

export function createCatalogRepository(options: {
  demoProducts: readonly PublicCatalogProduct[];
  environment?: NodeJS.ProcessEnv;
}): CatalogRepository {
  const environment = options.environment ?? process.env;
  if (!environment.DATABASE_URL) {
    if (
      !isLocalDemoCatalogAllowed({
        CATALOG_ALLOW_DEMO: environment.CATALOG_ALLOW_DEMO,
        NEXT_PUBLIC_SITE_URL: environment.NEXT_PUBLIC_SITE_URL,
      })
    ) {
      throw new Error(
        "Falta DATABASE_URL. El catálogo demo requiere CATALOG_ALLOW_DEMO=true y una URL local.",
      );
    }
    const cacheKey = options.demoProducts as object;
    const cached = memoryRepositoryCache.get(cacheKey);
    if (cached) return cached;
    const repository = new MemoryCatalogRepository(options.demoProducts);
    memoryRepositoryCache.set(cacheKey, repository);
    return repository;
  }
  return new PrismaCatalogRepository();
}
