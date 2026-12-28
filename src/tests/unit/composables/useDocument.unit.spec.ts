import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { defineComponent, h } from 'vue';
import { useDocument } from '@/composables/useDocument';
import { createFile, FileError, readFile, replaceFile } from '@/services/files';
import { pickFile } from '@/services/nasShell';

vi.mock('@/services/nasShell', () => ({ pickFile: vi.fn() }));
vi.mock('@/services/files', async (original) => ({
  ...(await original<typeof import('@/services/files')>()),
  readFile: vi.fn(),
  replaceFile: vi.fn(),
  createFile: vi.fn(),
}));

const read = vi.mocked(readFile);
const replace = vi.mocked(replaceFile);
const create = vi.mocked(createFile);
const pick = vi.mocked(pickFile);

let wrapper: VueWrapper | undefined;

function start(search = '') {
  window.history.replaceState(null, '', `/${search}`);
  let document!: ReturnType<typeof useDocument>;
  wrapper = mount(
    defineComponent({
      setup() {
        document = useDocument();
        return () => h('i');
      },
    }),
  );
  return document;
}

async function opened(text = 'first', path = '/disk/notes.txt') {
  read.mockResolvedValueOnce({ bytes: new TextEncoder().encode(text), tag: '"1"' });
  const document = start(`?path=${encodeURIComponent(path)}`);
  await flushPromises();
  return document;
}

function written(mock: typeof replace | typeof create, call = 0) {
  return new TextDecoder().decode(mock.mock.calls[call]?.[1]);
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  wrapper?.unmount();
  wrapper = undefined;
  vi.useRealTimers();
  vi.resetAllMocks();
  sessionStorage.clear();
  window.history.replaceState(null, '', '/');
});

it('opens the file in the address and saves it in its own format', async () => {
  const document = await opened('one\r\ntwo');
  expect(document.name.value).toBe('notes.txt');
  expect(document.text.value).toBe('one\ntwo');

  document.edit('one\nthree');
  expect(document.modified.value).toBe(true);
  replace.mockResolvedValueOnce('"2"').mockResolvedValueOnce('"3"');
  await document.save();
  expect(written(replace)).toBe('one\r\nthree');
  expect(replace.mock.calls[0]?.[2]).toBe('"1"');
  expect(document.modified.value).toBe(false);
  expect(document.notice.value).toBe('saved');

  document.edit('again');
  await document.save();
  expect(replace.mock.calls[1]?.[2]).toBe('"2"');
});

it('ignores an address that is not a path of the NAS', async () => {
  start('?path=relative.txt');
  await flushPromises();
  expect(read).not.toHaveBeenCalled();
});

it('keeps the open text when another file cannot be read', async () => {
  const document = await opened();
  pick.mockResolvedValue('/disk/photo.png');
  read.mockResolvedValueOnce({ bytes: Uint8Array.from([0, 1]), tag: '"9"' });
  await document.choose();
  await flushPromises();
  expect(document.error.value).toBe('not_text');

  read.mockRejectedValueOnce(new FileError('missing'));
  await document.choose();
  await flushPromises();
  expect(document.error.value).toBe('missing');
  expect(document.text.value).toBe('first');
  expect(document.name.value).toBe('notes.txt');
});

it('changes nothing when the choice of a file is cancelled or unavailable', async () => {
  const document = await opened();
  pick.mockResolvedValueOnce(null);
  await document.choose();
  expect(pick).toHaveBeenCalledWith('/disk');
  expect(document.error.value).toBeNull();

  pick.mockRejectedValueOnce(new Error('Launcher unavailable'));
  await document.choose();
  expect(document.error.value).toBe('picker');
  expect(read).toHaveBeenCalledTimes(1);
});

it('asks before it gives up unsaved changes', async () => {
  const document = await opened();
  document.edit('mine');
  document.create();
  expect(document.discarding.value).toBe(true);
  document.keep();
  expect(document.text.value).toBe('mine');

  document.create();
  document.discard();
  expect(document.discarding.value).toBe(false);
  expect(document.text.value).toBe('');
  expect(document.name.value).toBe('');
  expect(document.modified.value).toBe(false);
});

it('offers to overwrite a file changed meanwhile', async () => {
  const document = await opened();
  document.edit('mine');
  replace.mockRejectedValueOnce(new FileError('changed'));
  await document.save();
  expect(document.conflict.value).toBe(true);
  expect(document.error.value).toBeNull();
  expect(document.modified.value).toBe(true);

  replace.mockResolvedValueOnce('"3"');
  await document.save(true);
  expect(replace.mock.calls[1]?.[2]).toBe('*');
  expect(document.conflict.value).toBe(false);
  expect(document.modified.value).toBe(false);
});

it('asks for a name the first time and stays there until the file is created', async () => {
  const document = start();
  document.edit('hello');
  await document.save();
  expect(document.naming.value).toBe(true);

  create.mockRejectedValueOnce(new FileError('exists'));
  await document.saveAs('/disk/new.txt');
  expect(document.error.value).toBe('exists');
  expect(document.naming.value).toBe(true);
  document.stopNaming();
  expect(document.error.value).toBeNull();

  document.startNaming();
  create.mockResolvedValueOnce('"1"');
  await document.saveAs('/disk/new.txt');
  expect(written(create, 1)).toBe('hello');
  expect(document.naming.value).toBe(false);
  expect(document.path.value).toBe('/disk/new.txt');
  expect(document.modified.value).toBe(false);
});

it('moves to UTF-8 when the encoding of the file lacks a character', async () => {
  read.mockResolvedValueOnce({ bytes: Uint8Array.from([0xe8]), tag: '"1"' });
  const document = start('?path=/disk/old.txt');
  await flushPromises();
  expect(document.format.value.encoding).toBe('windows-1252');
  document.edit('è →');
  replace.mockResolvedValueOnce('"2"');
  await document.save();
  expect(written(replace)).toBe('è →');
  expect(document.format.value.encoding).toBe('utf-8');
  expect(document.notice.value).toBe('converted');
});

it('keeps what is written while the file is being saved', async () => {
  const document = await opened();
  document.edit('one');
  let finish!: (tag: string) => void;
  replace.mockReturnValueOnce(new Promise((resolve) => (finish = resolve)));
  const saving = document.save();
  await document.save();
  document.edit('one two');
  finish('"2"');
  await saving;
  expect(replace).toHaveBeenCalledTimes(1);
  expect(document.modified.value).toBe(true);
  expect(document.text.value).toBe('one two');
});

it('gives up what is not saved when the application is closed', async () => {
  const document = await opened();
  document.edit('not saved');
  wrapper?.unmount();

  const again = start();
  await flushPromises();
  expect(again.opened.value).toBe(false);
  expect(again.text.value).toBe('');
  expect(again.modified.value).toBe(false);
  expect(sessionStorage.length).toBe(0);
});

it('lets the browser warn only about unsaved changes', async () => {
  const document = await opened();
  const leave = () => {
    const event = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(event);
    return event.defaultPrevented;
  };
  expect(leave()).toBe(false);
  document.edit('mine');
  expect(leave()).toBe(true);
});

it('is closed until a file or a new text is opened, and closes only once changes are given up', async () => {
  const document = start();
  expect(document.opened.value).toBe(false);
  document.create();
  expect(document.opened.value).toBe(true);
  document.close();
  expect(document.opened.value).toBe(false);

  read.mockResolvedValueOnce({ bytes: new TextEncoder().encode('kept'), tag: '"1"' });
  pick.mockResolvedValueOnce('/disk/notes.txt');
  await document.choose();
  await flushPromises();
  expect(document.opened.value).toBe(true);
  document.edit('mine');
  document.close();
  expect(document.discarding.value).toBe(true);
  expect(document.opened.value).toBe(true);
  document.discard();
  expect(document.opened.value).toBe(false);
  expect(document.path.value).toBeNull();
  expect(document.text.value).toBe('');
  expect(document.modified.value).toBe(false);
});

it('stays closed when the first file cannot be read', async () => {
  read.mockRejectedValueOnce(new FileError('not_text'));
  const document = start('?path=%2Fdisk%2Fphoto.png');
  await flushPromises();
  expect(document.opened.value).toBe(false);
  expect(document.error.value).toBe('not_text');
});
