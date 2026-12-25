<script setup lang="ts">

import { vNasModal } from '@valeriogc/nas-base-app';
import { computed, onMounted, ref, useId } from 'vue';
import { useI18n } from '@/i18n';
import { pickFolder } from '@/services/nasShell';
import type { FileErrorCode, Folder } from '@/types';
import { isFileName, joinPath } from '@/utils/paths';

interface Props {
  name: string;
  folder: Folder | null;
  busy: boolean;
  error: FileErrorCode | null;
}

const props = defineProps<Props>();
const emit = defineEmits<{ cancel: []; save: [path: string] }>();
const { t } = useI18n();

const id = useId();
const name = ref(props.name || t.value.defaultName);
const folder = ref<Folder | null>(props.folder);
const pickerFailed = ref(false);

const entered = computed(() => name.value.trim());
const valid = computed(() => isFileName(entered.value));
const failure = computed(() => (pickerFailed.value ? 'picker' : props.error));

async function chooseFolder() {
  pickerFailed.value = false;
  try {
    folder.value = (await pickFolder(folder.value?.path)) ?? folder.value;
  } catch {
    pickerFailed.value = true;
  }
}

// A text never saved has no folder yet, so the choice of one opens with the dialog.
onMounted(() => {
  if (!props.folder) {
    void chooseFolder();
  }
});

function confirm() {
  if (folder.value && valid.value && !props.busy) {
    emit('save', joinPath(folder.value.path, entered.value));
  }
}

</script>

<template>
  <dialog
    v-nas-modal
    class="nas_confirm_dialog"
    :aria-labelledby="`${id}_title`"
    data-testid="save_as_dialog"
    @cancel.prevent="emit('cancel')"
  >
    <form @submit.prevent="confirm">
      <h2 :id="`${id}_title`">{{ t.saveAs }}</h2>

      <label class="app_field">
        {{ t.fileName }}
        <input v-model="name" type="text" maxlength="255" autofocus data-testid="file_name" />
      </label>
      <p v-if="entered && !valid" class="app_error">{{ t.invalidName }}</p>

      <div class="folder">
        <p>
          <span>{{ t.folder }}</span>
          <strong data-testid="folder">
            {{ folder ? folder.name || t.diskRoot : t.noFolder }}
          </strong>
        </p>
        <button type="button" class="app_button app_button--small" @click="chooseFolder">
          {{ t.chooseFolder }}
        </button>
      </div>

      <p v-if="failure" class="app_error" role="alert">{{ t.errors[failure] }}</p>

      <footer class="nas_confirm_actions">
        <button type="button" class="app_button" @click="emit('cancel')">{{ t.cancel }}</button>
        <button
          type="submit"
          class="app_button app_button--primary"
          :disabled="props.busy || !valid || !folder"
        >
          {{ t.save }}
        </button>
      </footer>
    </form>
  </dialog>
</template>

<style scoped lang="scss">

form {
  display: grid;
  gap: 16px;
}

p {
  margin: 0;
}

.folder {
  @extend %fx_between;
  gap: $nas_status_gap;

  span {
    @extend %nas_muted_text;
    display: block;
    font-size: 13px;
  }
}

</style>
