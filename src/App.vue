<script setup lang="ts">

import { NasConfirmDialog } from '@valeriogc/nas-base-app';
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import EditorHome from '@/components/EditorHome.vue';
import EditorStatus from '@/components/EditorStatus.vue';
import EditorToolbar from '@/components/EditorToolbar.vue';
import SaveAsDialog from '@/components/SaveAsDialog.vue';
import EditorText from '@/components/EditorText.vue';
import { useDocument } from '@/composables/useDocument';
import { useNasLauncherContext } from '@/composables/useNasLauncherContext';
import { useI18n } from '@/i18n';
import type { CaretPosition, Folder } from '@/types';
import { folderLabel, folderOf, nameOf } from '@/utils/paths';
import { readTextSize } from '@/utils/textSize';

const WRAP_KEY = 'nas-text-editor-wrap';
const SIZE_KEY = 'nas-text-editor-size';

useNasLauncherContext();
const { t } = useI18n();
const {
  busy,
  choose,
  close,
  conflict,
  create,
  discard,
  discarding,
  edit,
  error,
  format,
  keep,
  modified,
  name,
  naming,
  notice,
  opened,
  path,
  save,
  saveAs,
  startNaming,
  stopNaming,
  text,
} = useDocument();

const caret = ref<CaretPosition>({ line: 1, column: 1 });
const wrap = ref(localStorage.getItem(WRAP_KEY) !== 'off');
const size = ref(readTextSize(localStorage.getItem(SIZE_KEY)));

const canSave = computed(() => modified.value || path.value === null);
const folder = computed(() => (path.value ? folderLabel(folderOf(path.value)) : ''));
const currentFolder = computed<Folder | null>(() =>
  path.value
    ? { path: folderOf(path.value), name: folder.value ? nameOf(folderOf(path.value)) : '' }
    : null,
);
const discardMessage = computed(() =>
  t.value.discardMessage.replace('{name}', name.value || t.value.untitled),
);

watch(wrap, (value) => localStorage.setItem(WRAP_KEY, value ? 'on' : 'off'));
watch(size, (value) => localStorage.setItem(SIZE_KEY, String(value)));

function shortcut(event: KeyboardEvent) {
  if (!(event.ctrlKey || event.metaKey) || event.altKey) {
    return;
  }
  const key = event.key.toLowerCase();
  if (key !== 's' && key !== 'o') {
    return;
  }
  event.preventDefault();
  if (busy.value || naming.value || discarding.value || conflict.value) {
    return;
  }
  if (key === 'o') {
    void choose();
  } else if (!opened.value) {
    return;
  } else if (event.shiftKey) {
    startNaming();
  } else if (canSave.value) {
    void save();
  }
}

onMounted(() => window.addEventListener('keydown', shortcut));
onBeforeUnmount(() => window.removeEventListener('keydown', shortcut));

</script>

<template>
  <main class="editor app_surface">
    <template v-if="opened">
      <EditorToolbar
        v-model:size="size"
        v-model:wrap="wrap"
        :name="name"
        :folder="folder"
        :modified="modified"
        :busy="busy"
        :can-save="canSave"
        @close="close"
        @create="create"
        @open="choose"
        @save="save()"
        @save-as="startNaming"
      />

      <EditorText
        v-model:caret="caret"
        :text="text"
        :label="t.content"
        :size="size"
        :wrap="wrap"
        @edit="edit"
      />

      <EditorStatus
        :caret="caret"
        :characters="text.length"
        :format="format"
        :busy="busy"
        :error="naming ? null : error"
        :notice="notice"
      />
    </template>
    <EditorHome v-else :busy="busy" :error="error" @create="create" @open="choose" />

    <SaveAsDialog
      v-if="naming"
      :name="name"
      :folder="currentFolder"
      :busy="busy"
      :error="error"
      @cancel="stopNaming"
      @save="saveAs"
    />
    <NasConfirmDialog
      v-if="discarding"
      :title="t.discardTitle"
      :message="discardMessage"
      :cancel-label="t.cancel"
      :confirm-label="t.discard"
      testid="discard_dialog"
      @cancel="keep"
      @confirm="discard"
    />
    <NasConfirmDialog
      v-if="conflict"
      :title="t.changedTitle"
      :message="t.changedMessage"
      :cancel-label="t.cancel"
      :confirm-label="t.overwrite"
      testid="conflict_dialog"
      @cancel="conflict = false"
      @confirm="save(true)"
    />
  </main>
</template>

<style scoped lang="scss">

.editor {
  @extend %fx_column;
  height: 100dvh;
  overflow: hidden;
}

</style>
