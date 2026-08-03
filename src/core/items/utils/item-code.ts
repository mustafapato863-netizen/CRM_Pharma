export function nextCoreItemCode(codes: string[]) {
  const numbers = codes
    .map((code) => code.match(/^ITEM-(\d+)$/i)?.[1])
    .filter(Boolean)
    .map((value) => Number(value));
  const next = Math.max(0, ...numbers) + 1;
  return `ITEM-${String(next).padStart(6, "0")}`;
}
