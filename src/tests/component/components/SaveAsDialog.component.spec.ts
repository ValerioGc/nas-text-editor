import { flushPromises, mount } from '@vue/test-utils';
import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import SaveAsDialog from '@/components/SaveAsDialog.vue';
import { pickFolder } from '@/services/nasShell';

vi.mock('@/services/nasShell', () => ({ pickFolder: vi.fn() }));
const pick = vi.mocked(pickFolder);

beforeAll(() => {
  HTMLDialogElement.prototype.showModal ??= vi.fn();
  HTMLDialogElement.prototype.close ??= vi.fn();
});
afterEach(() => pick.mockReset());

function open(props = {}) {
  return mount(SaveAsDialog, {
    props: { name: '', folder: null, busy: false, error: null, ...props },
  });
}

it('opens the choice of the folder for a text never saved', async () => {
  pick.mockResolvedValueOnce({ name: 'docs', path: '/disk/docs' });
  const wrapper = open();
  await flushPromises();
  expect(pick).toHaveBeenCalledWith(undefined);
  expect(wrapper.get('[data-testid="folder"]').text()).toBe('docs');
});

it('saves only with a valid name and a folder', async () => {
  const wrapper = open();
  await flushPromises();
  const submit = wrapper.get('button[type="submit"]');
  expect(wrapper.get('input').element.value).toBe('nuovo.txt');
  expect(wrapper.text()).toContain('Nessuna cartella scelta');
  await wrapper.get('form').trigger('submit');
  expect(wrapper.emitted('save')).toBeUndefined();

  pick.mockResolvedValueOnce({ name: 'docs', path: '/disk/docs' });
  await wrapper.get('.folder button').trigger('click');
  await flushPromises();
  expect(wrapper.get('[data-testid="folder"]').text()).toBe('docs');

  await wrapper.get('input').setValue('a/b');
  expect(wrapper.text()).toContain('Il nome non può contenere barre.');
  expect(submit.attributes('disabled')).toBeDefined();

  await wrapper.get('input').setValue(' lista.txt ');
  await wrapper.get('form').trigger('submit');
  expect(wrapper.emitted('save')).toEqual([['/disk/docs/lista.txt']]);
});

it('starts from the folder of the open file and keeps it when the choice is cancelled', async () => {
  const wrapper = open({ name: 'notes.txt', folder: { name: '', path: '/disk' } });
  expect(wrapper.get('input').element.value).toBe('notes.txt');
  expect(wrapper.text()).toContain('Cartella principale del disco');
  expect(pick).not.toHaveBeenCalled();
  pick.mockResolvedValueOnce(null);
  await wrapper.get('.folder button').trigger('click');
  await flushPromises();
  expect(pick).toHaveBeenCalledWith('/disk');
  await wrapper.get('form').trigger('submit');
  expect(wrapper.emitted('save')).toEqual([['/disk/notes.txt']]);
});

it('shows why the folder cannot be chosen or the file cannot be created', async () => {
  const wrapper = open({ error: 'exists' });
  await flushPromises();
  expect(wrapper.get('[role="alert"]').text()).toContain('esiste già');
  pick.mockRejectedValueOnce(new Error('Launcher unavailable'));
  await wrapper.get('.folder button').trigger('click');
  await flushPromises();
  expect(wrapper.get('[role="alert"]').text()).toContain('Impossibile aprire la scelta');

  await wrapper.get('dialog').trigger('cancel');
  await wrapper.get('.nas_confirm_actions button').trigger('click');
  expect(wrapper.emitted('cancel')).toHaveLength(2);
});
