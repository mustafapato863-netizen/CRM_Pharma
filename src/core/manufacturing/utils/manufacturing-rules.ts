export function calculateBomRequirement(input: {
  quantity: number;
  scrapPercent?: number;
}) {
  const quantity = Number(input.quantity);
  const scrapPercent = Number(input.scrapPercent ?? 0);
  if (!Number.isFinite(quantity) || quantity <= 0) return null;
  if (!Number.isFinite(scrapPercent) || scrapPercent < 0 || scrapPercent > 100) return null;
  return quantity * (1 + scrapPercent / 100);
}

export function calculateYield(input: {
  plannedQuantity: number;
  actualOutputQty: number;
  wasteQuantity: number;
}) {
  if (input.plannedQuantity <= 0) return 0;
  return (input.actualOutputQty / input.plannedQuantity) * 100;
}
