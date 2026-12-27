<script setup lang="ts">

import { NasEmptyState, NasIcon } from '@valeriogc/nas-base-app';
import newIcon from '@/assets/icons/new.svg?url';
import openIcon from '@/assets/icons/open.svg?url';
import { useI18n } from '@/i18n';
import type { FileErrorCode } from '@/types';

interface Props {
  busy: boolean;
  error: FileErrorCode | null;
}

const props = defineProps<Props>();
const emit = defineEmits<{ create: []; open: [] }>();
const { t } = useI18n();

</script>

<template>
  <section class="home" data-testid="home">
    <NasEmptyState :title="t.homeTitle" :description="t.homeDescription">
      <template #actions>
        <button
          type="button"
          class="app_button app_button--primary"
          :disabled="props.busy"
          data-testid="home_open"
          @click="emit('open')"
        >
          <NasIcon :svg="openIcon" />
          {{ t.openFile }}
        </button>
        <button
          type="button"
          class="app_button"
          :disabled="props.busy"
          data-testid="home_new"
          @click="emit('create')"
        >
          <NasIcon :svg="newIcon" />
          {{ t.createFile }}
        </button>
      </template>
    </NasEmptyState>
    <p v-if="props.error" class="app_error" role="alert">{{ t.errors[props.error] }}</p>
  </section>
</template>

<style scoped lang="scss">

.home {
  @extend %fx_column;
  flex: 1;
  align-items: center;
  justify-content: center;
  gap: $nas_status_gap;
  min-height: 0;
  background: var(--nas-surface);

  :root[data-nas-glass='true'] & {
    background: transparent;
  }

  p {
    margin: 0;
  }

  .app_icon {
    --app-icon-size: #{$icon_size};
  }
}

</style>
