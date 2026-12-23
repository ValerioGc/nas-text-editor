import { expect, it } from 'vitest';
import { folderLabel, folderOf, isFileName, joinPath, nameOf } from '@/utils/paths';

it('splits and joins the logical paths of the NAS', () => {
  expect(nameOf('/disk/docs/notes.txt')).toBe('notes.txt');
  expect(folderOf('/disk/docs/notes.txt')).toBe('/disk/docs');
  expect(folderOf('/notes.txt')).toBe('/');
  expect(joinPath('/disk/docs', 'a.txt')).toBe('/disk/docs/a.txt');
  expect(joinPath('/', 'a.txt')).toBe('/a.txt');
  expect(joinPath('/disk/docs//', 'a.txt')).toBe('/disk/docs/a.txt');
});

it('shows a folder without the identifier of its disk', () => {
  expect(folderLabel('/0b1c-uuid/docs/2026')).toBe('docs / 2026');
  expect(folderLabel('/0b1c-uuid')).toBe('');
});

it('accepts only the names a file can have', () => {
  expect(isFileName('notes.txt')).toBe(true);
  for (const name of ['', '.', '..', 'a/b', 'a\\b', 'a\0b', 'a'.repeat(256)]) {
    expect(isFileName(name), name).toBe(false);
  }
});
