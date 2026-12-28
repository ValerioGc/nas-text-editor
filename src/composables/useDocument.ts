import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { createFile, errorCode, FileError, readFile, replaceFile } from '@/services/files';
import { pickFile } from '@/services/nasShell';
import type { FileErrorCode, Notice, TextFormat } from '@/types';
import { folderOf, nameOf } from '@/utils/paths';
import { decodeText, encodeText, NEW_FORMAT } from '@/utils/textFormat';

/** The file being edited, with everything that reads, writes or replaces it */
export function useDocument() {
  const path = ref<string | null>(null);
  const text = ref('');
  const format = ref<TextFormat>({ ...NEW_FORMAT });
  const modified = ref(false);
  const busy = ref(false);
  const error = ref<FileErrorCode | null>(null);
  const notice = ref<Notice | null>(null);
  const conflict = ref(false);
  const naming = ref(false);
  /** A file or a new text is on screen, otherwise the start page offers to open or create one. */
  const opened = ref(false);
  const waiting = ref<(() => void) | null>(null);

  const name = computed(() => (path.value ? nameOf(path.value) : ''));
  const discarding = computed(() => waiting.value !== null);

  let tag = '';

  function show(next: { path: string | null; tag: string; text: string; format: TextFormat }) {
    path.value = next.path;
    tag = next.tag;
    text.value = next.text;
    format.value = next.format;
    modified.value = false;
    opened.value = true;
  }

  function edit(value: string) {
    text.value = value;
    modified.value = true;
    notice.value = null;
  }

  async function run(work: () => Promise<void>) {
    if (busy.value) {
      return;
    }
    busy.value = true;
    error.value = null;
    notice.value = null;
    try {
      await work();
    } catch (reason) {
      error.value = errorCode(reason);
    } finally {
      busy.value = false;
    }
  }

  function load(file: string) {
    return run(async () => {
      const content = await readFile(file);
      const decoded = decodeText(content.bytes);
      if (!decoded) {
        throw new FileError('not_text');
      }
      const { text: value, ...read } = decoded;
      show({ path: file, tag: content.tag, text: value, format: read });
    });
  }

  /** Runs what replaces the text at once, or after the unsaved changes are given up. */
  function leaving(action: () => void) {
    if (modified.value) {
      waiting.value = action;
    } else {
      action();
    }
  }

  function discard() {
    const action = waiting.value;
    waiting.value = null;
    action?.();
  }

  function keep() {
    waiting.value = null;
  }

  function create() {
    leaving(() => {
      error.value = null;
      notice.value = null;
      show({ path: null, tag: '', text: '', format: { ...NEW_FORMAT } });
    });
  }

  function close() {
    leaving(() => {
      error.value = null;
      notice.value = null;
      show({ path: null, tag: '', text: '', format: { ...NEW_FORMAT } });
      opened.value = false;
    });
  }

  async function choose() {
    let chosen: string | null = null;
    await run(async () => {
      chosen = await pickFile(path.value ? folderOf(path.value) : undefined).catch(() => {
        throw new FileError('picker');
      });
    });
    const file = chosen;
    if (file !== null) {
      leaving(() => void load(file));
    }
  }

  /** Writes the text with `write` and takes the file it names as the one being edited. */
  async function store(file: string, write: (bytes: Uint8Array<ArrayBuffer>) => Promise<string>) {
    const content = text.value;
    let written = format.value;
    let bytes = encodeText(content, written);
    const converted = bytes === null;
    if (bytes === null) {
      written = { ...written, encoding: 'utf-8' };
      bytes = encodeText(content, written) ?? new Uint8Array();
    }

    tag = await write(bytes);
    path.value = file;
    format.value = written;
    modified.value = text.value !== content;
    notice.value = converted ? 'converted' : 'saved';
  }

  async function save(overwrite = false) {
    const file = path.value;
    if (file === null) {
      naming.value = true;
      return;
    }
    conflict.value = false;
    await run(() => store(file, (bytes) => replaceFile(file, bytes, overwrite ? '*' : tag)));
    if (error.value === 'changed') {
      error.value = null;
      conflict.value = true;
    }
  }

  async function saveAs(file: string) {
    await run(() => store(file, (bytes) => createFile(file, bytes)));
    if (error.value === null) {
      naming.value = false;
    }
  }

  function startNaming() {
    error.value = null;
    naming.value = true;
  }

  function stopNaming() {
    error.value = null;
    naming.value = false;
  }

  function warnBeforeLeaving(event: BeforeUnloadEvent) {
    if (modified.value) {
      event.preventDefault();
    }
  }

  onMounted(() => {
    window.addEventListener('beforeunload', warnBeforeLeaving);
    const linked = new URLSearchParams(window.location.search).get('path');
    if (linked?.startsWith('/') && linked.length <= 2048) {
      void load(linked);
    }
  });

  onBeforeUnmount(() => {
    window.removeEventListener('beforeunload', warnBeforeLeaving);
  });

  return {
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
  };
}
