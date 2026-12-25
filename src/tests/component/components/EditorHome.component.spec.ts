import { mount } from '@vue/test-utils';
import { expect, it } from 'vitest';
import EditorHome from '@/components/EditorHome.vue';

it('offers to open a file or create a new one', async () => {
  const wrapper = mount(EditorHome, { props: { busy: false, error: null } });
  expect(wrapper.get('h2').text()).toBe('Nessun file aperto');
  expect(wrapper.text()).toContain('aprire un file del NAS oppure crearne uno nuovo');
  expect(wrapper.find('[role="alert"]').exists()).toBe(false);

  await wrapper.get('[data-testid="home_open"]').trigger('click');
  await wrapper.get('[data-testid="home_new"]').trigger('click');
  expect(wrapper.emitted('open')).toHaveLength(1);
  expect(wrapper.emitted('create')).toHaveLength(1);
});

it('shows why a file did not open and waits for the running operation', () => {
  const wrapper = mount(EditorHome, { props: { busy: true, error: 'not_text' } });
  expect(wrapper.get('[role="alert"]').text()).toBe('Il file non contiene testo.');
  expect(wrapper.get('[data-testid="home_open"]').attributes('disabled')).toBeDefined();
  expect(wrapper.get('[data-testid="home_new"]').attributes('disabled')).toBeDefined();
});
