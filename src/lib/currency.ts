export function formatHnl(valueMinor: number) {
  return new Intl.NumberFormat("es-HN", {
    style: "currency",
    currency: "HNL",
    maximumFractionDigits: valueMinor % 100 === 0 ? 0 : 2,
  }).format(valueMinor / 100);
}
