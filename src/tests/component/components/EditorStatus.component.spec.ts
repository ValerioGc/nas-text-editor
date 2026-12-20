import { mount } from '@vue/test-utils';
import { expect, it } from 'vitest';
import EditorStatus from '@/components/EditorStatus.vue';

it('describes the text and the last outcome', async () => {
  const wrapper = mount(EditorStatus, {
    props: {
      caret: { line: 3, column: 7 },
      characters: 42,
      format: { encoding: 'windows-1252', lineEnding: 'crlf' },
      busy: false,
      error: null,
      notice: null,
    },
  });
  for (const text of ['Riga 3, colonna 7', '42 caratteri', 'Windows (CRLF)', 'Windows-1252']) {
    expect(wrapper.text()).toContain(text);
  }

  const message = wrapper.get('[role="status"]');
  expect(message.text()).toBe('');
  await wrapper.setProps({ notice: 'saved' });
  expect(message.text()).toBe('File salvato.');
  await wrapper.setProps({ error: 'too_large' });
  expect(message.text()).toBe('Il file supera il limite di 5 MB.');
  expect(message.classes()).toContain('app_error');
  await wrapper.setProps({ busy: true });
  expect(message.text()).toBe('Operazione in corso');
  expect(message.classes()).not.toContain('app_error');
});
