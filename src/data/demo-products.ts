import type { PublicCatalogProduct } from "@/features/catalog/domain/catalog-schema";
import { getPublicProductVariants } from "@/features/catalog/domain/product-variants";

const now = "2026-07-30T00:00:00.000Z";

function demoProduct(
  input: Omit<PublicCatalogProduct, "status" | "availability" | "featured" | "sourceUpdatedAt"> & {
    featured?: boolean;
  },
): PublicCatalogProduct {
  return {
    ...input,
    variants: getPublicProductVariants(input.category.slug, input.variants),
    status: "ACTIVE",
    availability: "ON_REQUEST",
    featured: input.featured ?? true,
    sourceUpdatedAt: now,
  };
}

const baseDemoProducts: PublicCatalogProduct[] = [
  demoProduct({
    id: 1,
    sku: "DEMO-APEX-GT",
    slug: "casco-apex-gt-1",
    name: "Casco Apex GT",
    description:
      "Casco para uso diario y recorridos largos. Consultá colores, tallas y disponibilidad con uno de nuestros asesores.",
    category: { slug: "cascos", name: "Cascos" },
    compareAtPriceCents: 389_500,
    badge: "OFERTA",
    variants: ["M", "L", "XL"].map((size, position) => ({
      code: size,
      label: size,
      type: "SIZE" as const,
      availability: "ON_REQUEST" as const,
      position,
    })),
    prices: [
      { tier: "REGULAR", minQuantity: 1, unitPriceCents: 349_500 },
      { tier: "DUO", minQuantity: 2, unitPriceCents: 329_500 },
      { tier: "WHOLESALE", minQuantity: 10, unitPriceCents: 299_500 },
    ],
    images: [
      {
        url: "/products/demo-motorcycle.webp",
        altText: "Casco Apex GT",
        width: 1730,
        height: 909,
        format: "webp",
        position: 0,
        contentHash: "9d47b7472618b75f04449c7d0e66a7552c54be8130417e03e57a097aca33d9c6",
      },
    ],
  }),
  demoProduct({
    id: 2,
    sku: "DEMO-URBAN-JET",
    slug: "casco-urban-jet-2",
    name: "Casco Urban Jet",
    description:
      "Una opción práctica para recorridos urbanos. La talla, el color y la existencia se confirman antes de finalizar.",
    category: { slug: "cascos", name: "Cascos" },
    compareAtPriceCents: null,
    badge: "NUEVO",
    variants: ["M", "L", "XL"].map((size, position) => ({
      code: size,
      label: size,
      type: "SIZE" as const,
      availability: "ON_REQUEST" as const,
      position,
    })),
    prices: [
      { tier: "REGULAR", minQuantity: 1, unitPriceCents: 219_500 },
      { tier: "DUO", minQuantity: 2, unitPriceCents: 204_500 },
      { tier: "WHOLESALE", minQuantity: 10, unitPriceCents: 179_500 },
    ],
    images: [
      {
        url: "/products/demo-motorcycle.webp",
        altText: "Casco urbano",
        width: 1730,
        height: 909,
        format: "webp",
        position: 0,
        contentHash: "9d47b7472618b75f04449c7d0e66a7552c54be8130417e03e57a097aca33d9c6",
      },
    ],
  }),
  demoProduct({
    id: 3,
    sku: "DEMO-STREET-PRO",
    slug: "guantes-street-pro-3",
    name: "Guantes Street Pro",
    description:
      "Guantes pensados para mejorar el agarre y la protección durante tus recorridos. Consultá las tallas disponibles.",
    category: { slug: "guantes", name: "Guantes" },
    compareAtPriceCents: 109_500,
    badge: "-18%",
    variants: ["M", "L", "XL"].map((size, position) => ({
      code: size,
      label: size,
      type: "SIZE" as const,
      availability: "ON_REQUEST" as const,
      position,
    })),
    prices: [
      { tier: "REGULAR", minQuantity: 1, unitPriceCents: 89_500 },
      { tier: "DUO", minQuantity: 2, unitPriceCents: 82_500 },
      { tier: "WHOLESALE", minQuantity: 10, unitPriceCents: 69_500 },
    ],
    images: [
      {
        url: "/products/demo-motorcycle.webp",
        altText: "Guantes Street Pro",
        width: 1730,
        height: 909,
        format: "webp",
        position: 0,
        contentHash: "9d47b7472618b75f04449c7d0e66a7552c54be8130417e03e57a097aca33d9c6",
      },
    ],
  }),
  demoProduct({
    id: 4,
    sku: "DEMO-RIDER-X2",
    slug: "intercom-rider-x2-4",
    name: "Intercom Rider X2",
    description:
      "Accesorio de comunicación para acompañar tus rutas. Un asesor confirmará compatibilidad y existencia.",
    category: { slug: "accesorios", name: "Accesorios" },
    compareAtPriceCents: null,
    badge: "MÁS BUSCADO",
    variants: [],
    prices: [
      { tier: "REGULAR", minQuantity: 1, unitPriceCents: 159_500 },
      { tier: "DUO", minQuantity: 2, unitPriceCents: 149_500 },
      { tier: "WHOLESALE", minQuantity: 10, unitPriceCents: 129_500 },
    ],
    images: [
      {
        url: "/products/demo-motorcycle.webp",
        altText: "Motociclista usando intercomunicador",
        width: 1730,
        height: 909,
        format: "webp",
        position: 0,
        contentHash: "9d47b7472618b75f04449c7d0e66a7552c54be8130417e03e57a097aca33d9c6",
      },
    ],
  }),
  demoProduct({
    id: 5,
    sku: "DEMO-CARBON-RS",
    slug: "casco-carbon-rs-5",
    name: "Casco Carbon RS",
    description:
      "Casco de línea premium para quienes buscan protección y estilo. Consultá tallas, colores y disponibilidad.",
    category: { slug: "cascos", name: "Cascos" },
    compareAtPriceCents: null,
    badge: "PREMIUM",
    variants: ["M", "L", "XL"].map((size, position) => ({
      code: size,
      label: size,
      type: "SIZE" as const,
      availability: "ON_REQUEST" as const,
      position,
    })),
    prices: [
      { tier: "REGULAR", minQuantity: 1, unitPriceCents: 429_500 },
      { tier: "DUO", minQuantity: 2, unitPriceCents: 399_500 },
      { tier: "WHOLESALE", minQuantity: 10, unitPriceCents: 349_500 },
    ],
    images: [
      {
        url: "/products/demo-motorcycle.webp",
        altText: "Casco Carbon RS",
        width: 1730,
        height: 909,
        format: "webp",
        position: 0,
        contentHash: "9d47b7472618b75f04449c7d0e66a7552c54be8130417e03e57a097aca33d9c6",
      },
    ],
  }),
  demoProduct({
    id: 6,
    sku: "DEMO-AERO-MESH",
    slug: "guantes-aero-mesh-6",
    name: "Guantes Aero Mesh",
    description:
      "Guantes ligeros para el uso cotidiano. La talla y la existencia se confirman directamente por WhatsApp.",
    category: { slug: "guantes", name: "Guantes" },
    compareAtPriceCents: null,
    badge: "NUEVO",
    variants: [],
    prices: [
      { tier: "REGULAR", minQuantity: 1, unitPriceCents: 69_500 },
      { tier: "DUO", minQuantity: 2, unitPriceCents: 64_500 },
      { tier: "WHOLESALE", minQuantity: 10, unitPriceCents: 52_500 },
    ],
    images: [
      {
        url: "/products/demo-motorcycle.webp",
        altText: "Guantes Aero Mesh",
        width: 1730,
        height: 909,
        format: "webp",
        position: 0,
        contentHash: "9d47b7472618b75f04449c7d0e66a7552c54be8130417e03e57a097aca33d9c6",
      },
    ],
  }),
  demoProduct({
    id: 7,
    sku: "DEMO-RIDER-22L",
    slug: "mochila-rider-22l-7",
    name: "Mochila Rider 22L",
    description:
      "Mochila para llevar tus artículos esenciales durante la ruta. Consultá disponibilidad y detalles.",
    category: { slug: "accesorios", name: "Accesorios" },
    compareAtPriceCents: null,
    badge: null,
    variants: [],
    prices: [
      { tier: "REGULAR", minQuantity: 1, unitPriceCents: 129_500 },
      { tier: "DUO", minQuantity: 2, unitPriceCents: 119_500 },
      { tier: "WHOLESALE", minQuantity: 10, unitPriceCents: 99_500 },
    ],
    images: [
      {
        url: "/products/demo-motorcycle.webp",
        altText: "Mochila para motociclista",
        width: 1730,
        height: 909,
        format: "webp",
        position: 0,
        contentHash: "9d47b7472618b75f04449c7d0e66a7552c54be8130417e03e57a097aca33d9c6",
      },
    ],
  }),
  demoProduct({
    id: 8,
    sku: "DEMO-NIGHTBEAM",
    slug: "luz-led-nightbeam-8",
    name: "Luz LED NightBeam",
    description:
      "Iluminación auxiliar para tu moto. Antes de comprar, confirmamos compatibilidad, instalación y existencia.",
    category: { slug: "accesorios", name: "Accesorios" },
    compareAtPriceCents: null,
    badge: null,
    variants: [],
    prices: [
      { tier: "REGULAR", minQuantity: 1, unitPriceCents: 77_500 },
      { tier: "DUO", minQuantity: 2, unitPriceCents: 71_500 },
      { tier: "WHOLESALE", minQuantity: 10, unitPriceCents: 59_500 },
    ],
    images: [
      {
        url: "/products/demo-motorcycle.webp",
        altText: "Luz LED para motocicleta",
        width: 1730,
        height: 909,
        format: "webp",
        position: 0,
        contentHash: "9d47b7472618b75f04449c7d0e66a7552c54be8130417e03e57a097aca33d9c6",
      },
    ],
  }),
];

const generatedCategories = [
  { slug: "cascos", name: "Cascos" },
  { slug: "guantes", name: "Guantes" },
  { slug: "accesorios", name: "Accesorios" },
  { slug: "repuestos", name: "Repuestos" },
] as const;
const requestedDemoSize = Number(process.env.CATALOG_DEMO_SIZE || baseDemoProducts.length);
const safeDemoSize = Number.isInteger(requestedDemoSize)
  ? Math.min(5_000, Math.max(baseDemoProducts.length, requestedDemoSize))
  : baseDemoProducts.length;

const generatedProducts: PublicCatalogProduct[] = Array.from(
  { length: safeDemoSize - baseDemoProducts.length },
  (_, index) => {
    const id = baseDemoProducts.length + index + 1;
    const category = generatedCategories[index % generatedCategories.length]!;
    const regularPrice = 50_000 + (id % 70) * 2_500;
    const hasSizes = id % 5 === 0;

    return {
      id,
      sku: `LOAD-${String(id).padStart(6, "0")}`,
      slug: `producto-carga-${id}`,
      name: `Producto de carga ${String(id).padStart(4, "0")}`,
      description: `Producto generado para validar búsqueda, paginación y carga del catálogo público en la categoría ${category.name}.`,
      category,
      status: "ACTIVE",
      availability: "ON_REQUEST",
      featured: false,
      compareAtPriceCents: null,
      badge: null,
      variants:
        hasSizes && category.slug !== "cascos"
          ? ["M", "L", "XL"].map((size, position) => ({
              code: size,
              label: size,
              type: "SIZE" as const,
              availability: "ON_REQUEST" as const,
              position,
            }))
          : [],
      prices: [
        { tier: "REGULAR", minQuantity: 1, unitPriceCents: regularPrice },
        {
          tier: "DUO",
          minQuantity: 2,
          unitPriceCents: Math.floor(regularPrice * 0.94),
        },
        {
          tier: "WHOLESALE",
          minQuantity: 10,
          unitPriceCents: Math.floor(regularPrice * 0.84),
        },
      ],
      images: [
        {
          url: "/products/demo-motorcycle.webp",
          altText: `Producto de carga ${id}`,
          width: 1730,
          height: 909,
          format: "webp",
          position: 0,
          contentHash: "9d47b7472618b75f04449c7d0e66a7552c54be8130417e03e57a097aca33d9c6",
        },
      ],
      sourceUpdatedAt: now,
    };
  },
);

export const demoProducts: PublicCatalogProduct[] = [...baseDemoProducts, ...generatedProducts];
