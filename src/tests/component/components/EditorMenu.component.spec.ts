import { mount } from '@vue/test-utils';
import { afterEach, expect, it } from 'vitest';
import EditorMenu from '@/components/EditorMenu.vue';

afterEach(() => {
  document.body.innerHTML = '';
});

const sizes = [
  { id: 'text_smaller', label: 'Riduci testo', icon: 'smaller.svg', size: null },
  { id: 'text_larger', label: 'Ingrandisci testo', icon: 'larger.svg', size: 12 },
];

function open(busy = false) {
  return mount(EditorMenu, { props: { busy, sizes }, attachTo: document.body });
}

it('lists the actions on a file with their shortcuts and closes after one is chosen', async () => {
  const wrapper = open();
  const trigger = wrapper.get('[data-testid="actions"]');
  expect(trigger.attributes('aria-label')).toBe('Altre azioni');
  expect(trigger.attributes('aria-expanded')).toBe('false');
  expect(wrapper.find('[data-testid="open"]').exists()).toBe(false);

  await trigger.trigger('click');
  expect(trigger.attributes('aria-expanded')).toBe('true');
  expect(wrapper.get('[data-testid="new"]').text()).toBe('Nuovo');
  expect(wrapper.get('[data-testid="new"]').find('kbd').exists()).toBe(false);
  expect(wrapper.get('[data-testid="open"] .menu_label').text()).toBe('Apri');
  expect(wrapper.get('[data-testid="open"] kbd').text()).toBe('Ctrl+O');
  expect(wrapper.get('[data-testid="save_as"] .menu_label').text()).toBe('Salva con nome');
  expect(wrapper.get('[data-testid="save_as"] kbd').text()).toBe('Ctrl+Shift+S');

  await wrapper.get('[data-testid="open"]').trigger('click');
  expect(wrapper.emitted('open')).toHaveLength(1);
  expect(wrapper.find('[data-testid="open"]').exists()).toBe(false);
  wrapper.unmount();
});

it('changes the size of the text and stays open to go on', async () => {
  const wrapper = open();
  await wrapper.get('[data-testid="actions"]').trigger('click');
  const smaller = wrapper.get<HTMLButtonElement>('[data-testid="menu_text_smaller"]');
  const larger = wrapper.get('[data-testid="menu_text_larger"]');
  expect(smaller.element.disabled).toBe(true);
  expect(larger.text()).toBe('Ingrandisci testo');
  await larger.trigger('click');
  await larger.trigger('click');
  expect(wrapper.emitted('resize')).toEqual([[12], [12]]);
  wrapper.unmount();
});

it('closes with Escape, giving the focus back, and with a click outside', async () => {
  const wrapper = open();
  const trigger = wrapper.get('[data-testid="actions"]');
  await trigger.trigger('click');
  await wrapper.get('[data-testid="new"]').trigger('keydown', { key: 'Escape' });
  expect(wrapper.find('[data-testid="new"]').exists()).toBe(false);
  expect(document.activeElement).toBe(trigger.element);

  await trigger.trigger('click');
  await wrapper.get('[data-testid="new"]').trigger('pointerdown');
  expect(wrapper.find('[data-testid="new"]').exists()).toBe(true);
  document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
  await wrapper.vm.$nextTick();
  expect(wrapper.find('[data-testid="new"]').exists()).toBe(false);
  wrapper.unmount();
});

it('offers no action while an operation is running', async () => {
  const wrapper = open(true);
  await wrapper.get('[data-testid="actions"]').trigger('click');
  for (const id of ['new', 'open', 'save_as']) {
    expect(wrapper.get(`[data-testid="${id}"]`).attributes('disabled'), id).toBeDefined();
  }
  wrapper.unmount();
});
