export function formatNumber(n: number): string {
  if (n >= 10_000_000) return (n / 10_000_000).toFixed(1).replace(/\.0$/, '') + 'Cr';
  if (n >= 100_000) return (n / 100_000).toFixed(1).replace(/\.0$/, '') + 'L';
  if (n >= 1_000) return (n / 1_000).toFixed(1).replace(/\.0$/, '') + 'K';
  return n.toLocaleString('en-IN');
}
