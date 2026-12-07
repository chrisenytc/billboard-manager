export function visitCountLabel(count: number) {
  const value = count.toLocaleString("en-US");
  return count === 1 ? `${value} visit` : `${value} visits`;
}
