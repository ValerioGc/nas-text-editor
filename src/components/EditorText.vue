<script setup lang="ts">

import { nextTick, ref, watch } from 'vue';
import type { CaretPosition } from '@/types';

interface Props {
  text: string;
  label: string;
  size: number;
  wrap: boolean;
}

const props = defineProps<Props>();
const emit = defineEmits<{ edit: [text: string] }>();
const caret = defineModel<CaretPosition>('caret', { required: true });
const area = ref<HTMLTextAreaElement | null>(null);

function locate() {
  const { value = '', selectionStart = 0 } = area.value ?? {};
  let line = 1;
  let start = 0;
  for (
    let next = value.indexOf('\n');
    next !== -1 && next < selectionStart;
    next = value.indexOf('\n', start)
  ) {
    line += 1;
    start = next + 1;
  }
  caret.value = { line, column: selectionStart - start + 1 };
}

function changed() {
  emit('edit', area.value?.value ?? '');
  locate();
}

/** Replaces the selection with a tab, as a browser command so that it can be undone. */
function insertTab() {
  document.execCommand('insertText', false, '\t');
}

function begin() {
  if (area.value) {
    area.value.setSelectionRange(0, 0);
    area.value.scrollTop = 0;
    area.value.scrollLeft = 0;
    area.value.focus();
  }
  locate();
}

watch(
  () => props.text,
  async (text) => {
    if (text !== area.value?.value) {
      await nextTick();
      begin();
    }
  },
);

</script>

<template>
  <textarea
    ref="area"
    class="text app_scroll"
    :style="{ fontSize: `${props.size}px` }"
    :value="props.text"
    :aria-label="props.label"
    :wrap="props.wrap ? 'soft' : 'off'"
    autocapitalize="off"
    autocomplete="off"
    spellcheck="false"
    data-testid="text"
    @input="changed"
    @keydown.tab.exact.prevent="insertTab"
    @keyup="locate"
    @click="locate"
    @select="locate"
  ></textarea>
</template>

<style scoped lang="scss">

.text {
  flex: 1;
  width: 100%;
  min-height: 0;
  padding: 14px 16px;
  border: 0;
  background: var(--nas-surface);
  color: $foreground;
  font-family: ui-monospace, 'Cascadia Mono', 'DejaVu Sans Mono', Menlo, Consolas, monospace;
  line-height: 1.55;
  resize: none;
  tab-size: 4;

  :root[data-nas-glass='true'] & {
    background: transparent;
  }

  // The caret already shows where the keyboard writes.
  &:focus-visible {
    outline: none;
  }
}

</style>
