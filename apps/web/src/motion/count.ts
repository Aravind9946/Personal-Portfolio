/**
 * Hero numbers count up from zero (DESIGN.md §3.9). Only plain numbers count: `[N]` placeholders
 * and anything with letters stay as typed.
 */
export function parseCountTarget(text: string): { value: number; decimals: number } | null {
  const trimmed = text.trim();
  if (!/^\d+(\.\d+)?$/.test(trimmed)) return null;
  return { value: Number(trimmed), decimals: trimmed.split('.')[1]?.length ?? 0 };
}

export function formatCount(current: number, decimals: number): string {
  return current.toFixed(decimals);
}
