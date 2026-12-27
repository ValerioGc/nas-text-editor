import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import App from '@/App.vue';
import { FileError, readFile, replaceFile } from '@/services/files';
import { pickFile } from '@/services/nasShell';

vi.mock('@/services/nasShell', async (original) => ({
  ...(await original<typeof import('@/services/nasShell')>()),
  pickFile: vi.fn(),
}));
vi.mock('@/services/files', async (original) => ({
  ...(await original<typeof import('@/services/files')>()),
  readFile: vi.fn(),
  replaceFile: vi.fn(),
}));

const read = vi.mocked(readFile);
const replace = vi.mocked(replaceFile);
let wrapper: VueWrapper;

beforeAll(() => {
  HTMLDialogElement.prototype.showModal ??= vi.fn();
  HTMLDialogElement.prototype.close ??= vi.fn();
});

beforeEach(async () => {
  window.history.replaceState(null, '', '/?path=/disk/docs/notes.txt');
  read.mockResolvedValue({ bytes: new TextEncoder().encode('hello'), tag: '"1"' });
  wrapper = mount(App, { attachTo: document.body });
  await flushPromises();
});

afterEach(() => {
  wrapper.unmount();
  vi.resetAllMocks();
  sessionStorage.clear();
  localStorage.clear();
  window.history.replaceState(null, '', '/');
});

const find = (id: string) => wrapper.find(`[data-testid="${id}"]`);

async function press(key: string, modifiers: KeyboardEventInit = { ctrlKey: true }) {
  const event = new KeyboardEvent('keydown', { key, cancelable: true, ...modifiers });
  window.dispatchEvent(event);
  await flushPromises();
  return event.defaultPrevented;
}

it('opens, edits and saves a file', async () => {
  expect(wrapper.get('h1').text()).toBe('notes.txt');
  expect(wrapper.text()).toContain('docs');
  expect(find('save').attributes('disabled')).toBeDefined();
  expect(await press('s')).toBe(true);
  expect(replace).not.toHaveBeenCalled();

  await find('text').setValue('hello there');
  expect(wrapper.text()).toContain('11 caratteri');
  replace.mockResolvedValue('"2"');
  await find('save').trigger('click');
  await flushPromises();
  expect(find('message').text()).toBe('File salvato.');
  expect(find('save').attributes('disabled')).toBeDefined();
});

it('follows the shortcuts and leaves the other keys to the browser', async () => {
  expect(await press('s', {})).toBe(false);
  expect(await press('p')).toBe(false);
  expect(await press('s', { ctrlKey: true, altKey: true })).toBe(false);

  await press('o', { metaKey: true });
  expect(pickFile).toHaveBeenCalledWith('/disk/docs');

  await find('text').setValue('changed');
  replace.mockResolvedValue('"2"');
  await press('s');
  expect(replace).toHaveBeenCalledTimes(1);

  await press('S', { ctrlKey: true, shiftKey: true });
  expect(find('save_as_dialog').exists()).toBe(true);
  expect(find('folder').text()).toBe('docs');
  await press('o');
  expect(pickFile).toHaveBeenCalledTimes(1);
});

it('asks before losing changes and before overwriting those of others', async () => {
  await find('text').setValue('mine');
  await find('actions').trigger('click');
  await find('new').trigger('click');
  expect(find('discard_dialog').text()).toContain('notes.txt');
  await find('discard_dialog').get('button').trigger('click');
  expect(find('discard_dialog').exists()).toBe(false);

  replace.mockRejectedValueOnce(new FileError('changed'));
  await find('save').trigger('click');
  await flushPromises();
  const conflict = find('conflict_dialog');
  expect(conflict.text()).toContain('File modificato altrove');
  replace.mockResolvedValueOnce('"3"');
  await conflict.get('.app_button--primary').trigger('click');
  await flushPromises();
  expect(replace).toHaveBeenLastCalledWith('/disk/docs/notes.txt', expect.anything(), '*');
  expect(find('conflict_dialog').exists()).toBe(false);
});

it('remembers whether long lines wrap', async () => {
  await find('wrap').trigger('click');
  expect(find('text').attributes('wrap')).toBe('off');
  wrapper.unmount();
  wrapper = mount(App, { attachTo: document.body });
  await flushPromises();
  expect(find('text').attributes('wrap')).toBe('off');
});

it('remembers the size of the text', async () => {
  const area = () => find('text').element as HTMLElement;
  expect(area().style.fontSize).toBe('14px');
  await find('text_larger').trigger('click');
  await find('text_larger').trigger('click');
  await find('text_smaller').trigger('click');
  expect(area().style.fontSize).toBe('16px');
  wrapper.unmount();
  wrapper = mount(App, { attachTo: document.body });
  await flushPromises();
  expect(area().style.fontSize).toBe('16px');
});

it('starts on a page that opens a file or creates one, and goes back there on closing', async () => {
  wrapper.unmount();
  window.history.replaceState(null, '', '/');
  wrapper = mount(App, { attachTo: document.body });
  await flushPromises();
  expect(find('home').exists()).toBe(true);
  expect(find('text').exists()).toBe(false);
  expect(await press('s')).toBe(true);
  expect(find('save_as_dialog').exists()).toBe(false);

  await find('home_new').trigger('click');
  expect(find('home').exists()).toBe(false);
  expect(wrapper.get('h1').text()).toBe('Senza nome');
  await find('close').trigger('click');
  expect(find('home').exists()).toBe(true);

  vi.mocked(pickFile).mockResolvedValueOnce('/disk/docs/notes.txt');
  await find('home_open').trigger('click');
  await flushPromises();
  expect(wrapper.get('h1').text()).toBe('notes.txt');
});

it('asks before closing a file with unsaved changes', async () => {
  await find('text').setValue('mine');
  await find('close').trigger('click');
  expect(find('discard_dialog').text()).toContain('notes.txt');
  await find('discard_dialog').get('button').trigger('click');
  expect(find('home').exists()).toBe(false);
  expect(find('text').element).toHaveProperty('value', 'mine');

  await find('close').trigger('click');
  await find('discard_dialog').get('.app_button--primary').trigger('click');
  expect(find('discard_dialog').exists()).toBe(false);
  expect(find('home').exists()).toBe(true);
  expect(sessionStorage.length).toBe(0);
});

it('shows on the start page why a file did not open', async () => {
  wrapper.unmount();
  window.history.replaceState(null, '', '/');
  read.mockRejectedValueOnce(new FileError('not_text'));
  wrapper = mount(App, { attachTo: document.body });
  vi.mocked(pickFile).mockResolvedValueOnce('/disk/photo.png');
  await press('o');
  expect(find('home').get('[role="alert"]').text()).toBe('Il file non contiene testo.');
});
