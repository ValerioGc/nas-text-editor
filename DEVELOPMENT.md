# Development of nas-text-editor

The Vue/TypeScript UI is in `src/`; the Rust/Axum backend is in `backend/axum/`. The shared scripts are in the library `@valeriogc/nas-base-app`; manifest and version are in `nas-app.json`, `package.json` and the Cargo metadata. `src/assets/logo.svg` is the source of the logo and the UI icons are in `src/assets/icons/`.

## Conventions

Use the Composition API with `<script setup lang="ts">`, imports through the `@/` alias, scoped SFC styles, CSS names with `_` and UI texts in the catalogues `src/i18n/locales/en.ts` and `it.ts`. Code, method names, test descriptions, this document and the README are in English. The NAS theme comes from the context of the iframe; palette, SCSS partials, bridge, icons and confirmation dialogs come from `@valeriogc/nas-base-app`. `src/services/nasShell.ts` holds the only instance of the bridge and `src/composables/useNasLauncherContext.ts` binds it to the catalogue of the app.

## Files

The application has no access to the disks. `src/services/files.ts` calls File Manager on the origin of the launcher, with the session of the console. `GET` and `PUT /apps/nas-file-manager/api/contents` read and replace a file, `POST .../api/uploads` creates one. File Manager confines the paths to the disks, writes in one step and compares the `ETag` of the version read, so every rule on the files stays there. It needs a version of File Manager with `api/contents`.

`src/composables/useDocument.ts` holds the open file and decides when to ask before losing something. Its `opened` is false until a file, a new text or a recovered draft is shown, and `App.vue` shows `EditorHome.vue` meanwhile. `close()` goes back there once the unsaved changes are given up. `src/utils/textFormat.ts` turns bytes into text and back without changing what was not edited. `src/services/draft.ts` keeps the unsaved text in `sessionStorage`, because the launcher removes the frame of a closed application without asking it.

`EditorText.vue` writes a tab with `document.execCommand`, deprecated but still the only way to insert text that the browser can undo.

The FE tests are in `src/tests/unit`, `component`, `scripts`, `e2e`, with sub-paths mirroring `src/`. The Rust tests are in `backend/axum/tests/unit` or `integration` when present.

## Dependencies and shared library

Dependencies, lockfiles and the use of `@valeriogc/nas-base-app` follow the section "For the
applications" of `DEVELOPMENT.md` in nas-base-app. In short, run `pnpm run lock:npm` after
`pnpm add`, `update` or `remove`, and keep a token with `read:packages` in `~/.npmrc` to install
the library.

## Checks

```bash
pnpm install
pnpm run format:check
pnpm run lint
pnpm run type-check
pnpm test
pnpm run test:e2e
pnpm run test:coverage
cargo fmt --manifest-path backend/Cargo.toml --all --check
cargo clippy --manifest-path backend/Cargo.toml --all-targets -- -D warnings
cargo test --locked --manifest-path backend/Cargo.toml
pnpm run nas:package
pnpm run nas:test
```

`pnpm run format` applies Prettier, ESLint and `format-sfc-spacing.mjs`; `pnpm run format:sfc` runs only the last step. The E2E tests start a dedicated Vite server on port 1440, without reusing existing servers; port 1420 stays free for development. `release:merge` creates commit and tag: try it only in an isolated temporary Git repository.

The package must work even when moved out of the checkout; do not reference `external-apps/` or files of the launcher. For the full contract see [APPS.md](APPS.md).
