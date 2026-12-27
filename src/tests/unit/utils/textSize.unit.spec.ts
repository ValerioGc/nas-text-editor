import { expect, it } from 'vitest';
import { DEFAULT_TEXT_SIZE, nextTextSize, readTextSize, TEXT_SIZES } from '@/utils/textSize';

it('moves one size at a time and stops at the smallest and at the largest', () => {
  expect(nextTextSize(DEFAULT_TEXT_SIZE, -1)).toBe(12);
  expect(nextTextSize(DEFAULT_TEXT_SIZE, 1)).toBe(16);
  expect(nextTextSize(TEXT_SIZES[0]!, -1)).toBeNull();
  expect(nextTextSize(TEXT_SIZES.at(-1)!, 1)).toBeNull();
});

it('reads back a size it offers and starts again from the usual one otherwise', () => {
  expect(readTextSize('24')).toBe(24);
  for (const stored of [null, '', 'large', '13', '-14', '999']) {
    expect(readTextSize(stored), String(stored)).toBe(DEFAULT_TEXT_SIZE);
  }
});
