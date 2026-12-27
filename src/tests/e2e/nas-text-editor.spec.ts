import { expect, test, type Page } from '@playwright/test';

const FILE = '/disk/docs/notes.txt';

interface Nas {
  files: Map<string, { text: string; version: number }>;
}

/** Launcher page with the editor in its frame, a picker that answers at once, and File Manager. */
async function openInShell(page: Page, location = '', picked = FILE) {
  const nas: Nas = { files: new Map([[FILE, { text: 'prima riga\r\nseconda', version: 1 }]]) };

  await page.route('**/apps/nas-file-manager/api/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = `/${url.searchParams.get('path')}`;
    const file = nas.files.get(path);
    const body = request.postDataBuffer()?.toString() ?? '';

    if (url.pathname.endsWith('/uploads')) {
      if (file) {
        return route.fulfill({ status: 409 });
      }
      nas.files.set(path, { text: body, version: 1 });
      return route.fulfill({ status: 201, json: {} });
    }
    if (!file) {
      return route.fulfill({ status: 404 });
    }
    if (request.method() === 'PUT') {
      const expected = request.headers()['if-match'];
      if (expected !== '*' && expected !== `"${file.version}"`) {
        return route.fulfill({ status: 412 });
      }
      file.text = body;
      file.version += 1;
    }
    return route.fulfill({ body: file.text, headers: { ETag: `"${file.version}"` } });
  });
  await page.route('**/shell.html', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: `<!doctype html><iframe src="/${location}" title="app" style="width:100%;height:95vh"></iframe>
<script>
  addEventListener('message', ({ data, source }) => {
    if (data?.nas !== 1 || data.type !== 'pick-files') return;
    const file = data.folder ? { name: 'docs', path: '/disk/docs' } : { name: 'file', path: ${JSON.stringify(picked)} };
    source.postMessage(
      { nas: 1, type: 'pick-files-result', requestId: data.requestId, files: [file], cancelled: false },
      location.origin,
    );
  });
</script>`,
    }),
  );
  await page.goto('/shell.html');
  return { app: page.frameLocator('iframe'), nas };
}

test('a file is opened, changed and saved with its own line endings', async ({ page }) => {
  const { app, nas } = await openInShell(page);
  await expect(app.getByRole('heading', { name: 'Nessun file aperto' })).toBeVisible();
  await app.getByRole('button', { name: 'Apri file' }).click();
  const text = app.getByRole('textbox', { name: 'Contenuto del file' });
  await expect(text).toHaveValue('prima riga\nseconda');
  await expect(app.getByRole('heading', { name: 'notes.txt' })).toBeVisible();
  await expect(app.getByText('Windows (CRLF)')).toBeVisible();

  await text.press('Control+End');
  await text.press('Tab');
  await text.pressSequentially('fine');
  await expect(text).toBeFocused();
  await expect(app.getByText('Riga 2, colonna 13')).toBeVisible();
  await text.press('Control+s');
  await expect(app.getByRole('status')).toHaveText('File salvato.');
  expect(nas.files.get(FILE)?.text).toBe('prima riga\r\nseconda\tfine');

  await text.press('Control+z');
  await expect(text).not.toHaveValue('prima riga\nseconda\tfine');
});

test('a new file is created in the folder chosen when it is first saved', async ({ page }) => {
  const { app, nas } = await openInShell(page);
  await app.getByRole('button', { name: 'Nuovo file' }).click();
  await app.getByRole('textbox', { name: 'Contenuto del file' }).fill('lista');
  await app.getByRole('button', { name: 'Salva', exact: true }).click();

  const dialog = app.getByRole('dialog', { name: 'Salva con nome' });
  await expect(dialog.getByTestId('folder')).toHaveText('docs');
  await dialog.getByRole('textbox', { name: 'Nome del file' }).fill('notes.txt');
  await dialog.getByRole('button', { name: 'Salva' }).click();
  await expect(dialog.getByRole('alert')).toContainText('esiste già');

  await dialog.getByRole('textbox', { name: 'Nome del file' }).fill('lista.txt');
  await dialog.getByRole('textbox', { name: 'Nome del file' }).press('Enter');
  await expect(dialog).toHaveCount(0);
  await expect(app.getByRole('heading', { name: 'lista.txt' })).toBeVisible();
  expect(nas.files.get('/disk/docs/lista.txt')?.text).toBe('lista');
});

test('a change made elsewhere is overwritten only on request', async ({ page }) => {
  const { app, nas } = await openInShell(page, `?path=${encodeURIComponent(FILE)}`);
  const text = app.getByRole('textbox', { name: 'Contenuto del file' });
  await expect(text).toHaveValue('prima riga\nseconda');
  nas.files.set(FILE, { text: 'altrove', version: 5 });

  await text.fill('mia');
  await text.press('Control+s');
  const dialog = app.getByRole('dialog', { name: 'File modificato altrove' });
  await dialog.getByRole('button', { name: 'Annulla' }).click();
  expect(nas.files.get(FILE)?.text).toBe('altrove');

  await text.press('Control+s');
  await dialog.getByRole('button', { name: 'Sovrascrivi' }).click();
  await expect(app.getByRole('status')).toHaveText('File salvato.');
  expect(nas.files.get(FILE)?.text).toBe('mia');
});

test('unsaved text survives the closing of the application', async ({ page }) => {
  const { app } = await openInShell(page);
  await app.getByRole('button', { name: 'Nuovo file' }).click();
  const text = app.getByRole('textbox', { name: 'Contenuto del file' });
  await text.fill('da non perdere');
  await page.evaluate(() => {
    const frame = document.querySelector('iframe')!;
    const next = frame.cloneNode() as HTMLIFrameElement;
    frame.remove();
    document.body.append(next);
  });
  await expect(text).toHaveValue('da non perdere');
  await expect(app.getByRole('status')).toHaveText('Modifiche non salvate recuperate.');

  await app.getByRole('button', { name: 'Altre azioni' }).click();
  await app.getByRole('button', { name: 'Nuovo', exact: true }).click();
  await app
    .getByRole('dialog', { name: 'Modifiche non salvate' })
    .getByRole('button', { name: 'Non salvare' })
    .click();
  await expect(text).toHaveValue('');
});

test('closing a file goes back to the start page once its changes are given up', async ({
  page,
}) => {
  const { app } = await openInShell(page, `?path=${encodeURIComponent(FILE)}`);
  const text = app.getByRole('textbox', { name: 'Contenuto del file' });
  await expect(text).toHaveValue('prima riga\nseconda');
  await expect(app.getByRole('button', { name: 'Apri file' })).toHaveCount(0);

  await text.fill('bozza');
  await app.getByRole('button', { name: 'Chiudi file' }).click();
  const dialog = app.getByRole('dialog', { name: 'Modifiche non salvate' });
  await dialog.getByRole('button', { name: 'Annulla' }).click();
  await expect(text).toHaveValue('bozza');

  await app.getByRole('button', { name: 'Chiudi file' }).click();
  await dialog.getByRole('button', { name: 'Non salvare' }).click();
  await expect(app.getByRole('heading', { name: 'Nessun file aperto' })).toBeVisible();
  await expect(text).toHaveCount(0);
});

test('the text grows and shrinks up to its limits, and stays so in a new file', async ({
  page,
}) => {
  const { app } = await openInShell(page, `?path=${encodeURIComponent(FILE)}`);
  const text = app.getByRole('textbox', { name: 'Contenuto del file' });
  const smaller = app.getByRole('button', { name: 'Riduci testo' });
  const larger = app.getByRole('button', { name: 'Ingrandisci testo' });
  await expect(text).toHaveCSS('font-size', '14px');

  await smaller.click();
  await smaller.click();
  await expect(text).toHaveCSS('font-size', '10px');
  await expect(smaller).toBeDisabled();

  while (await larger.isEnabled()) {
    await larger.click();
  }
  await expect(text).toHaveCSS('font-size', '32px');
  await expect(smaller).toBeEnabled();

  await app.getByRole('button', { name: 'Chiudi file' }).click();
  await app.getByRole('button', { name: 'Nuovo file' }).click();
  await expect(text).toHaveCSS('font-size', '32px');
});

test('a narrow screen keeps the sizes of the text in the menu', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 600 });
  const { app } = await openInShell(page, `?path=${encodeURIComponent(FILE)}`);
  const text = app.getByRole('textbox', { name: 'Contenuto del file' });
  const larger = app.getByRole('button', { name: 'Ingrandisci testo' });
  await expect(text).toBeVisible();
  await expect(larger).toHaveCount(0);

  await app.getByRole('button', { name: 'Altre azioni' }).click();
  await larger.click();
  await larger.click();
  await expect(text).toHaveCSS('font-size', '18px');

  await page.setViewportSize({ width: 1280, height: 720 });
  await expect(app.getByTestId('text_larger')).toBeVisible();
  await expect(app.getByTestId('menu_text_larger')).toBeHidden();
});
