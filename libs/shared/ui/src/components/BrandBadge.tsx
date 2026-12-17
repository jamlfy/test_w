import './BrandBadge.scss';
export function BrandBadge({ brand }: { brand: string }) {
  if (!brand) return null;
  return <span className={`brand-badge ${brand.toLowerCase()}`}>{brand}</span>;
}
