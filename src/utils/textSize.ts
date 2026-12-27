/** Sizes of the text in pixels, from the smallest to the largest */
export const TEXT_SIZES: readonly number[] = [10, 12, 14, 16, 18, 20, 24, 28, 32];

export const DEFAULT_TEXT_SIZE = 14;

/** The size next to the current one, or null when there is none in that direction */
export function nextTextSize(size: number, direction: -1 | 1): number | null {
  return TEXT_SIZES[TEXT_SIZES.indexOf(size) + direction] ?? null;
}

export function readTextSize(stored: string | null): number {
  const size = Number(stored);
  return TEXT_SIZES.includes(size) ? size : DEFAULT_TEXT_SIZE;
}
