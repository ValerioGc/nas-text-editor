import type { FileContent, FileErrorCode } from '@/types';

/** Largest file the editor opens or saves, the same limit as File Manager */
export const MAX_BYTES = 5 * 1024 * 1024;

/** File Manager reads and writes the files, so this application needs no access to the disks. */
const FILE_MANAGER = '/apps/nas-file-manager/api';

const STATUS_ERRORS: Record<number, FileErrorCode> = {
  403: 'forbidden',
  404: 'missing',
  409: 'exists',
  412: 'changed',
  413: 'too_large',
  502: 'unavailable',
  503: 'unavailable',
};

export class FileError extends Error {
  constructor(readonly code: FileErrorCode) {
    super(code);
    this.name = 'FileError';
  }
}

export function errorCode(reason: unknown): FileErrorCode {
  return reason instanceof FileError ? reason.code : 'failed';
}

async function ask(endpoint: string, path: string, init: RequestInit = {}): Promise<Response> {
  const query = new URLSearchParams({ path: path.replace(/^\/+/, '') });
  const response = await fetch(`${FILE_MANAGER}/${endpoint}?${query}`, init).catch(() => {
    throw new FileError('unavailable');
  });
  if (!response.ok) {
    throw new FileError(STATUS_ERRORS[response.status] ?? 'failed');
  }
  return response;
}

/** The tag of the version read or written. An answer without it does not come from File Manager. */
function tagOf(response: Response): string {
  const tag = response.headers.get('ETag');
  if (!tag) {
    throw new FileError('unavailable');
  }
  return tag;
}

function checkSize(bytes: Uint8Array) {
  if (bytes.length > MAX_BYTES) {
    throw new FileError('too_large');
  }
}

export async function readFile(path: string): Promise<FileContent> {
  const response = await ask('contents', path);
  return { tag: tagOf(response), bytes: new Uint8Array(await response.arrayBuffer()) };
}

/** Replaces the version named by `tag`, or any version with `*`, and returns the new tag. */
export async function replaceFile(
  path: string,
  bytes: Uint8Array<ArrayBuffer>,
  tag: string,
): Promise<string> {
  checkSize(bytes);
  return tagOf(
    await ask('contents', path, { method: 'PUT', headers: { 'If-Match': tag }, body: bytes }),
  );
}

/** Creates a file without replacing an existing one, and returns its tag. */
export async function createFile(path: string, bytes: Uint8Array<ArrayBuffer>): Promise<string> {
  checkSize(bytes);
  await ask('uploads', path, { method: 'POST', body: bytes });
  return tagOf(await ask('contents', path, { method: 'HEAD' }));
}
