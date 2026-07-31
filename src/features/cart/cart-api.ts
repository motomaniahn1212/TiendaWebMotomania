export type ResolvedCartItem = {
  key: string;
  productId: number;
  slug: string;
  sku: string;
  name: string;
  imageUrl: string | null;
  imageAlt: string;
  variantCode: string | null;
  variantLabel: string | null;
  quantity: number;
  tier: "REGULAR" | "DUO" | "WHOLESALE" | null;
  unitPriceCents: number;
  subtotalCents: number;
  availability: string;
  valid: boolean;
  issue: string | null;
};

export type ResolvedCart = {
  items: ResolvedCartItem[];
  totalCents: number;
  totalItems: number;
  pricedAt: string;
  recommendations: Array<{
    productId: number;
    slug: string;
    name: string;
    priceCents: number;
    imageUrl: string | null;
    imageAlt: string;
  }>;
};
