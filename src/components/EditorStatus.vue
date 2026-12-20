<script setup lang="ts">

import { computed } from 'vue';
import { locale, useI18n } from '@/i18n';
import type { CaretPosition, FileErrorCode, Notice, TextFormat } from '@/types';

interface Props {
  caret: CaretPosition;
  characters: number;
  format: TextFormat;
  busy: boolean;
  error: FileErrorCode | null;
  notice: Notice | null;
}

const props = defineProps<Props>();
const { t } = useI18n();

const position = computed(() =>
  t.value.position
    .replace('{line}', props.caret.line.toLocaleString(locale.value))
    .replace('{column}', props.caret.column.toLocaleString(locale.value)),
);
const count = computed(() =>
  t.value.characters.replace('{count}', props.characters.toLocaleString(locale.value)),
);
const message = computed(() => {
  if (props.busy) {
    return t.value.loading;
  }
  if (props.error) {
    return t.value.errors[props.error];
  }
  return props.notice ? t.value.notices[props.notice] : '';
});

</script>

<template>
  <footer class="status">
    <p
      role="status"
      :class="['message', { app_error: props.error && !props.busy }]"
      data-testid="message"
    >
      {{ message }}
    </p>
    <span>{{ position }}</span>
    <span class="detail">{{ count }}</span>
    <span class="detail">{{ t.lineEndings[props.format.lineEnding] }}</span>
    <span class="detail">{{ t.encodings[props.format.encoding] }}</span>
  </footer>
</template>

<style scoped lang="scss">

.status {
  @extend %fx_row_center;
  @extend %nas_muted_text;
  gap: $nas_status_gap * 2;
  min-height: 32px;
  padding: 4px 16px;
  border-top: 1px solid var(--nas-border);
  background: var(--nas-surface);
  font-size: 12px;

  > span {
    flex: none;
  }
}

.message {
  flex: 1;
  min-width: 0;
  margin: 0;
}

@media (max-width: $nas_mobile_breakpoint) {
  .detail {
    display: none;
  }

  .status {
    padding: 4px 10px;
  }
}

</style>
