import type { Draft } from '@/types';

const KEY = 'nas-text-editor-draft';

function isDraft(value: unknown): value is Draft {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const draft = value as Record<string, unknown>;
  return (
    (draft.path === null || typeof draft.path === 'string') &&
    ['tag', 'text', 'encoding', 'lineEnding'].every((key) => typeof draft[key] === 'string')
  );
}

/**
 * Keeps the unsaved text for the life of the browser tab, since the launcher closes an application
 * without asking it.
 */
export function storeDraft(draft: Draft): void {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(draft));
  } catch {
    sessionStorage.removeItem(KEY);
  }
}

export function readDraft(): Draft | null {
  try {
    const draft: unknown = JSON.parse(sessionStorage.getItem(KEY) ?? 'null');
    return isDraft(draft) ? draft : null;
  } catch {
    return null;
  }
}

export function clearDraft(): void {
  sessionStorage.removeItem(KEY);
}
