import { mount } from '@vue/test-utils';
import { afterEach, expect, it, vi } from 'vitest';
import { nextTick } from 'vue';
import EditorText from '@/components/EditorText.vue';

function open(text = 'one\ntwo\nthree') {
  return mount(EditorText, {
    attachTo: document.body,
    props: { text, label: 'Contenuto', size: 14, wrap: true, caret: { line: 1, column: 1 } },
  });
}

afterEach(() => {
  document.body.innerHTML = '';
});

it('reports what is written and where the caret is', async () => {
  const wrapper = open();
  const area = wrapper.get('textarea');
  area.element.setSelectionRange(6, 6);
  await area.trigger('click');
  expect(wrapper.emitted('update:caret')?.at(-1)).toEqual([{ line: 2, column: 3 }]);
  area.element.setSelectionRange(4, 4);
  await area.trigger('keyup');
  expect(wrapper.emitted('update:caret')?.at(-1)).toEqual([{ line: 2, column: 1 }]);

  await area.setValue('other');
  expect(wrapper.emitted('edit')).toEqual([['other']]);
});

it('starts a newly opened text from its first line', async () => {
  const wrapper = open();
  const area = wrapper.get('textarea');
  await wrapper.setProps({ text: 'another\nfile' });
  await nextTick();
  expect(area.element.value).toBe('another\nfile');
  expect(area.element.selectionStart).toBe(0);
  expect(document.activeElement).toBe(area.element);
  expect(wrapper.emitted('update:caret')?.at(-1)).toEqual([{ line: 1, column: 1 }]);
});

it('writes a tab with the key and wraps on request', async () => {
  const command = vi.fn();
  Object.defineProperty(document, 'execCommand', { configurable: true, value: command });
  const wrapper = open();
  const area = wrapper.get('textarea');
  const back = new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, cancelable: true });
  area.element.dispatchEvent(back);
  expect(back.defaultPrevented).toBe(false);
  await area.trigger('keydown', { key: 'Tab' });
  expect(command).toHaveBeenCalledExactlyOnceWith('insertText', false, '\t');
  Reflect.deleteProperty(document, 'execCommand');

  expect(area.attributes('wrap')).toBe('soft');
  await wrapper.setProps({ wrap: false });
  expect(area.attributes('wrap')).toBe('off');
});

it('writes the text in the size it is given', async () => {
  const wrapper = open();
  const area = wrapper.get('textarea');
  expect(area.element.style.fontSize).toBe('14px');
  await wrapper.setProps({ size: 20 });
  expect(area.element.style.fontSize).toBe('20px');
});
