import { afterEach, expect, it, vi } from 'vitest';
import { pickFile, pickFolder, shell } from '@/services/nasShell';

afterEach(() => vi.restoreAllMocks());

it('returns the chosen file or nothing when the choice is cancelled', async () => {
  const pick = vi.spyOn(shell, 'pickFiles');
  pick.mockResolvedValueOnce({
    files: [{ name: 'a.txt', path: '/disk/a.txt' }],
    cancelled: false,
  });
  expect(await pickFile('/disk')).toBe('/disk/a.txt');
  expect(pick).toHaveBeenCalledWith({ directory: '/disk' });
  pick.mockResolvedValueOnce({ files: [], cancelled: true });
  expect(await pickFile()).toBeNull();
});

it('returns the chosen folder or nothing when the choice is cancelled', async () => {
  const pick = vi.spyOn(shell, 'pickFolder');
  pick.mockResolvedValueOnce({
    files: [{ name: 'docs', path: '/disk/docs', url: '/ignored' }],
    cancelled: false,
  });
  expect(await pickFolder()).toEqual({ name: 'docs', path: '/disk/docs' });
  pick.mockResolvedValueOnce({ files: [], cancelled: true });
  expect(await pickFolder('/disk')).toBeNull();
});
