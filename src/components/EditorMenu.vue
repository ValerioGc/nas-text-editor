<script setup lang="ts">

import { NasIcon } from '@valeriogc/nas-base-app';
import { computed, useId } from 'vue';
import moreIcon from '@/assets/icons/more.svg?url';
import newIcon from '@/assets/icons/new.svg?url';
import openIcon from '@/assets/icons/open.svg?url';
import saveAsIcon from '@/assets/icons/save-as.svg?url';
import { usePopup } from '@/composables/usePopup';
import { useI18n } from '@/i18n';
import type { SizeAction } from '@/types';

interface Props {
  busy: boolean;
  sizes: SizeAction[];
}

const props = defineProps<Props>();
const emit = defineEmits<{ create: []; open: []; resize: [size: number | null]; saveAs: [] }>();
const { t } = useI18n();
const { expanded, root, trigger, close } = usePopup();
const id = useId();

const actions = computed(() => [
  { id: 'new', label: t.value.newFile, icon: newIcon, keys: '', run: () => emit('create') },
  { id: 'open', label: t.value.open, icon: openIcon, keys: 'Ctrl+O', run: () => emit('open') },
  {
    id: 'save_as',
    label: t.value.saveAs,
    icon: saveAsIcon,
    keys: 'Ctrl+Shift+S',
    run: () => emit('saveAs'),
  },
]);

function choose(run: () => void) {
  close();
  run();
}

</script>

<template>
  <div ref="root" class="menu" @keydown.esc.stop="close(true)">
    <button
      ref="trigger"
      type="button"
      class="app_button app_button--small"
      :aria-label="t.actions"
      :title="t.actions"
      :aria-expanded="expanded"
      :aria-controls="`${id}_menu`"
      data-testid="actions"
      @click="expanded = !expanded"
    >
      <NasIcon :svg="moreIcon" />
    </button>
    <div v-if="expanded" :id="`${id}_menu`" class="menu_popup" :aria-label="t.actions">
      <button
        v-for="action in actions"
        :key="action.id"
        type="button"
        class="menu_action"
        :disabled="props.busy"
        :data-testid="action.id"
        @click="choose(action.run)"
      >
        <NasIcon :svg="action.icon" />
        <span class="menu_label">{{ action.label }}</span>
        <kbd v-if="action.keys">{{ action.keys }}</kbd>
      </button>
      <button
        v-for="action in props.sizes"
        :key="action.id"
        type="button"
        class="menu_action menu_size"
        :disabled="action.size === null"
        :data-testid="`menu_${action.id}`"
        @click="emit('resize', action.size)"
      >
        <NasIcon :svg="action.icon" />
        <span class="menu_label">{{ action.label }}</span>
      </button>
    </div>
  </div>
</template>

<style scoped lang="scss">

.menu {
  position: relative;
  display: flex;

  > [aria-expanded='true'] {
    background: $hover;
  }
}

.menu_popup {
  position: absolute;
  top: calc(100% + 6px);
  right: 0;
  z-index: 2;
  display: grid;
  min-width: 240px;
  padding: 4px;
  border: 1px solid var(--nas-border);
  border-radius: $radius;
  background: var(--nas-surface);
  box-shadow: var(--shadow);
}

.menu_action {
  @extend %fx_row_center;
  gap: $icon_gap;
  width: 100%;
  padding: 9px 10px;
  border: 0;
  border-radius: 6px;
  background: none;
  color: var(--nas-foreground);
  text-align: left;

  &:hover:not(:disabled) {
    background: $hover;
  }

  .app_icon {
    --app-icon-size: #{$icon_size};
  }
}

// Only where the toolbar has no room for them. The menu stays open to try more sizes.
@media (min-width: #{$nas_mobile_breakpoint + 1px}) {
  .menu_size {
    display: none;
  }
}

.menu_label {
  white-space: nowrap;
}

kbd {
  @extend %nas_muted_text;
  margin-left: auto;
  font-family: inherit;
  font-size: 12px;
  white-space: nowrap;
}

</style>
