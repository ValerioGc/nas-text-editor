# nas-text-editor

External application for the NAS launcher that opens, changes and creates plain text files, such as
txt, md, csv, ini or yaml. It is deliberately simple, with no formatting and no editing commands
beyond those of the browser.

- With no file open a start page offers **Open file** and **New file**. With a file open the toolbar keeps **Save**, the menu of the other actions (**New**, **Open**, **Save as**) and the button that closes the file and goes back to the start page.
- Files are opened with the file picker of the NAS. The first save of a new text opens the folder picker of File Manager at once, and the name is set in the same window. `Ctrl+O`, `Ctrl+S` and `Ctrl+Shift+S` do the same, also with `Cmd`.
- A double click on a text file in File Manager opens it here.
- Two buttons make the text smaller or larger, from 10 to 32 pixels, and another wraps the long lines. On a narrow screen the first two are in the menu. The browser remembers both choices, and the file does not change.
- The status bar shows line, column, characters, line endings and encoding. `Tab` writes a tab and `Shift+Tab` leaves the text.
- Encoding (UTF-8, UTF-16 with a mark, Windows-1252) and line endings stay those of the file. A file whose encoding lacks a character just written is saved as UTF-8, and the status bar says so.
- A file changed on the NAS after it was opened is overwritten only after a confirmation. **Save as** never replaces an existing file.
- Closing the application or ending its process discards the text not saved yet, and the next start shows the start page. Reloading or closing the browser tab asks first.

Files can be up to 5 MB. A file that is not text is refused. A file with mixed line endings is saved
with the one most lines use.

## Local start

Requires Node.js 24, pnpm and Rust/Cargo.

```bash
pnpm install
pnpm run build
pnpm run backend:dev
```

In a second terminal:

```bash
pnpm run dev
```

Vite serves the UI on `http://127.0.0.1:1420/`. The backend serves only the interface and `/health`.
Files and picker come from the launcher and File Manager, so outside the launcher a text can be
written but not opened or saved.

For structure, tests and checks see [DEVELOPMENT.md](DEVELOPMENT.md). The contract with the launcher
is in [APPS.md](APPS.md); packaging and release are in [NAS.md](NAS.md).
