import { mount } from '@vue/test-utils';
import { expect, it } from 'vitest';
import EditorToolbar from '@/components/EditorToolbar.vue';

const props = {
  name: 'notes.txt',
  folder: 'docs',
  modified: true,
  busy: false,
  canSave: true,
  size: 14,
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

it('changes the size of the text up to its limits, before the wrap', async () => {
  const wrapper = mount(EditorToolbar, { props });
  const smaller = wrapper.get<HTMLButtonElement>('[data-testid="text_smaller"]');
  const larger = wrapper.get<HTMLButtonElement>('[data-testid="text_larger"]');
  const order = wrapper.findAll('.actions > button').map((item) => item.attributes('data-testid'));
  expect(order.slice(0, 3)).toEqual(['text_smaller', 'text_larger', 'wrap']);

  await smaller.trigger('click');
  await larger.trigger('click');
  expect(wrapper.emitted('update:size')).toEqual([[12], [14]]);

  await wrapper.setProps({ size: 10 });
  expect([smaller.element.disabled, larger.element.disabled]).toEqual([true, false]);
  await wrapper.setProps({ size: 32 });
  expect([smaller.element.disabled, larger.element.disabled]).toEqual([false, true]);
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
