import { mount } from '@vue/test-utils';
import { expect, it } from 'vitest';
import EditorToolbar from '@/components/EditorToolbar.vue';

const props = {
  name: 'notes.txt',
  folder: 'docs',
  modified: true,
  busy: false,
  canSave: true,
  wrap: true,
};

it('shows the file and asks for each action', async () => {
  const wrapper = mount(EditorToolbar, { props });
  expect(wrapper.get('h1').text()).toContain('notes.txt');
  expect(wrapper.text()).toContain('docs');
  expect(wrapper.text()).toContain('Modifiche non salvate');

  for (const [id, event] of [
    ['new', 'create'],
    ['open', 'open'],
    ['save_as', 'saveAs'],
  ] as const) {
    await wrapper.get('[data-testid="actions"]').trigger('click');
    await wrapper.get(`[data-testid="${id}"]`).trigger('click');
    expect(wrapper.emitted(event), id).toHaveLength(1);
  }
  await wrapper.get('[data-testid="save"]').trigger('click');
  expect(wrapper.emitted('save')).toHaveLength(1);
  await wrapper.get('[data-testid="close"]').trigger('click');
  expect(wrapper.emitted('close')).toHaveLength(1);

  const wrap = wrapper.get('[data-testid="wrap"]');
  expect(wrap.attributes('aria-pressed')).toBe('true');
  await wrap.trigger('click');
  expect(wrapper.emitted('update:wrap')).toEqual([[false]]);
});

it('names a new file and offers only what can be done', async () => {
  const wrapper = mount(EditorToolbar, {
    props: { ...props, name: '', folder: '', modified: false, canSave: false },
  });
  expect(wrapper.get('h1').text()).toBe('Senza nome');
  expect(wrapper.get('[data-testid="save"]').attributes('disabled')).toBeDefined();
  expect(wrapper.get('[data-testid="close"]').attributes('disabled')).toBeUndefined();
  await wrapper.setProps({ busy: true });
  expect(wrapper.get('[data-testid="close"]').attributes('disabled')).toBeDefined();
});
