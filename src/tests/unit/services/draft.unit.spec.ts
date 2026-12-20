import { afterEach, expect, it, vi } from 'vitest';
import { clearDraft, readDraft, storeDraft } from '@/services/draft';
import type { Draft } from '@/types';

const draft: Draft = {
  path: '/disk/notes.txt',
  tag: '"1"',
  text: 'draft',
  encoding: 'utf-8',
  lineEnding: 'lf',
};

afterEach(() => {
  vi.restoreAllMocks();
  sessionStorage.clear();
});

it('gives back the text kept until it is cleared', () => {
  expect(readDraft()).toBeNull();
  storeDraft(draft);
  expect(readDraft()).toEqual(draft);
  storeDraft({ ...draft, path: null });
  expect(readDraft()?.path).toBeNull();
  clearDraft();
  expect(readDraft()).toBeNull();
});

it.each(['{', '1', '{"path":1}', '{"path":null,"tag":"","text":""}'])(
  'ignores a damaged draft (%s)',
  (stored) => {
    sessionStorage.setItem('nas-text-editor-draft', stored);
    expect(readDraft()).toBeNull();
  },
);

it('drops the older draft when the browser has no room for the new one', () => {
  storeDraft(draft);
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('quota');
  });
  storeDraft({ ...draft, text: 'too long' });
  expect(readDraft()).toBeNull();
});
