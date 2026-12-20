import { createNasShell } from '@valeriogc/nas-base-app';
import type { Folder } from '@/types';

/** Single bridge to the launcher shared by the whole app */
export const shell = createNasShell();

/** Asks for a file of the NAS. Returns null when the choice is cancelled. */
export async function pickFile(directory?: string): Promise<string | null> {
  const { files } = await shell.pickFiles({ directory });
  return files[0]?.path ?? null;
}

/** Asks for a folder of the NAS. Returns null when the choice is cancelled. */
export async function pickFolder(directory?: string): Promise<Folder | null> {
  const { files } = await shell.pickFolder(directory);
  return files[0] ? { name: files[0].name, path: files[0].path } : null;
}
