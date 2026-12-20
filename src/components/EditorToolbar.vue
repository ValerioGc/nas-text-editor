<script setup lang="ts">

import { NasIcon } from '@valeriogc/nas-base-app';
import { computed } from 'vue';
import newIcon from '@/assets/icons/new.svg?url';
import openIcon from '@/assets/icons/open.svg?url';
import saveAsIcon from '@/assets/icons/save-as.svg?url';
import saveIcon from '@/assets/icons/save.svg?url';
import wrapIcon from '@/assets/icons/wrap.svg?url';
import { useI18n } from '@/i18n';

interface Props {
  name: string;
  folder: string;
  modified: boolean;
  busy: boolean;
  canSave: boolean;
}

const props = defineProps<Props>();
const emit = defineEmits<{ create: []; open: []; save: []; saveAs: [] }>();
const wrap = defineModel<boolean>('wrap', { required: true });
const { t } = useI18n();

const actions = computed(() => [
  { id: 'new', label: t.value.newFile, icon: newIcon, run: () => emit('create') },
  { id: 'open', label: t.value.open, icon: openIcon, run: () => emit('open') },
  { id: 'save_as', label: t.value.saveAs, icon: saveAsIcon, run: () => emit('saveAs') },
]);

</script>

<template>
  <header class="toolbar">
    <div class="document">
      <h1 :title="props.name">
        {{ props.name || t.untitled }}
        <span v-if="props.modified" class="modified" :title="t.modified">
          <span class="sr_only">{{ t.modified }}</span>
        </span>
      </h1>
      <p v-if="props.folder" :title="props.folder">{{ props.folder }}</p>
    </div>

    <div class="actions">
      <button
        type="button"
        class="app_button app_button--small"
        :aria-pressed="wrap"
        :aria-label="t.wrap"
        :title="t.wrap"
        data-testid="wrap"
        @click="wrap = !wrap"
      >
        <NasIcon :svg="wrapIcon" />
      </button>
      <button
        v-for="action in actions"
        :key="action.id"
        type="button"
        class="app_button app_button--small"
        :disabled="props.busy"
        :aria-label="action.label"
        :title="action.label"
        :data-testid="action.id"
        @click="action.run"
      >
        <NasIcon :svg="action.icon" />
        <span class="label">{{ action.label }}</span>
      </button>
      <button
        type="button"
        class="app_button app_button--small app_button--primary"
        :disabled="props.busy || !props.canSave"
        :aria-label="t.save"
        :title="t.save"
        data-testid="save"
        @click="emit('save')"
      >
        <NasIcon :svg="saveIcon" />
        <span class="label">{{ t.save }}</span>
      </button>
    </div>
  </header>
</template>

<style scoped lang="scss">

.toolbar {
  @extend %fx_between;
  gap: $nas_status_gap;
  padding: 10px 16px;
  border-bottom: 1px solid var(--nas-border);
  background: var(--nas-surface);
}

.document {
  min-width: 0;

  h1,
  p {
    @extend %text_ellipsis;
    margin: 0;
  }

  h1 {
    font-size: 15px;
  }

  p {
    @extend %nas_muted_text;
    font-size: 12px;
  }
}

.modified {
  display: inline-block;
  width: 8px;
  height: 8px;
  margin-left: 6px;
  border-radius: 50%;
  background: $accent;
}

.actions {
  @extend %fx_row_center;
  flex: none;
  align-items: stretch;
  gap: 6px;

  .app_icon {
    --app-icon-size: #{$icon_size};
  }
}

@media (max-width: $nas_mobile_breakpoint) {
  .label {
    display: none;
  }

  .toolbar {
    padding: 8px 10px;
  }
}

</style>
