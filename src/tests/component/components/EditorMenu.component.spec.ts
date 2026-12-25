import { mount } from '@vue/test-utils';
import { afterEach, expect, it } from 'vitest';
import EditorMenu from '@/components/EditorMenu.vue';

afterEach(() => {
  document.body.innerHTML = '';
});

function open(busy = false) {
  return mount(EditorMenu, { props: { busy }, attachTo: document.body });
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
