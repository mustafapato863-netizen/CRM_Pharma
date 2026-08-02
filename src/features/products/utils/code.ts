export function nextProductCode(latestCode?: string | null) {
  return nextProductCodeFromCodes(latestCode ? [latestCode] : []);
}

export function nextProductCodeFromCodes(codes: readonly string[]) {
  const highest = codes.reduce((max, code) => {
    const match = code.match(/^PRD-(\d+)$/);
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);
  const next = highest + 1;
  return `PRD-${String(next).padStart(6, "0")}`;
}
