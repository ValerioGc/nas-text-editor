import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createFile, errorCode, MAX_BYTES, readFile, replaceFile } from '@/services/files';

const request = vi.fn<typeof fetch>();
const bytes = new TextEncoder().encode('text');

beforeEach(() => vi.stubGlobal('fetch', request));
afterEach(() => {
  request.mockReset();
  vi.unstubAllGlobals();
});

function answer(
  status: number,
  headers: Record<string, string> = {},
  body: BodyInit | null = null,
) {
  request.mockResolvedValueOnce(new Response(body, { status, headers }));
}

it('reads a file through File Manager with the tag of its version', async () => {
  answer(200, { ETag: '"1"' }, 'text');
  const content = await readFile('/disk/a b.txt');
  expect(content.tag).toBe('"1"');
  expect(new TextDecoder().decode(content.bytes)).toBe('text');
  expect(request).toHaveBeenCalledWith(
    '/apps/nas-file-manager/api/contents?path=disk%2Fa+b.txt',
    {},
  );
});

it('replaces only the version it names', async () => {
  answer(200, { ETag: '"2"' });
  expect(await replaceFile('/disk/a.txt', bytes, '"1"')).toBe('"2"');
  expect(request.mock.calls[0]?.[1]).toEqual({
    method: 'PUT',
    headers: { 'If-Match': '"1"' },
    body: bytes,
  });
});

it('creates a file and then reads its tag', async () => {
  answer(201);
  answer(200, { ETag: '"1"' });
  expect(await createFile('/disk/a.txt', bytes)).toBe('"1"');
  expect(request.mock.calls.map(([, init]) => init?.method)).toEqual(['POST', 'HEAD']);
});

it.each([
  [403, 'forbidden'],
  [404, 'missing'],
  [409, 'exists'],
  [412, 'changed'],
  [413, 'too_large'],
  [502, 'unavailable'],
  [500, 'failed'],
  [200, 'unavailable'],
])('names the reason of an answer %i', async (status, code) => {
  answer(status);
  const reason = await readFile('/disk/a.txt').catch((error: unknown) => error);
  expect(errorCode(reason)).toBe(code);
});

it('tells a missing network and a file over the limit apart from other failures', async () => {
  request.mockRejectedValueOnce(new TypeError('network'));
  expect(errorCode(await readFile('/a').catch((error: unknown) => error))).toBe('unavailable');

  const large = new Uint8Array(MAX_BYTES + 1);
  for (const save of [replaceFile('/a', large, '*'), createFile('/a', large)]) {
    expect(errorCode(await save.catch((error: unknown) => error))).toBe('too_large');
  }
  expect(request).toHaveBeenCalledTimes(1);
  expect(errorCode(new Error('other'))).toBe('failed');
});
