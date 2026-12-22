/// <reference lib="dom" />
import { expect, test } from '../fixtures/electron.fixture';

const timestamp = '2026-01-01T00:00:00.000Z';
const workspace = {
  id: '33333333-3333-4333-8333-333333333333',
  name: 'Tile Workspace',
  items: [
    { type: 'folder', name: 'Documents', path: '/tmp/agirity-example-documents' },
    { type: 'folder', name: 'Projects', path: '/tmp/agirity-example-projects' },
  ],
  presets: [
    { name: 'Focused', itemNames: ['Documents'] },
    { name: 'Empty', itemNames: [] },
  ],
  createdAt: timestamp,
  updatedAt: timestamp,
};

test.describe('Workspace tool tiles', () => {
  test.use({ workspaceSeed: JSON.stringify({ schemaVersion: 1, workspaces: [workspace] }) });

  test('keeps excluded tools visibly dimmed and available', async ({ app }) => {
    const window = await app.firstWindow();
    const documents = window.getByRole('button', { name: 'Launch Documents', exact: true });
    const projects = window.getByRole('button', { name: 'Launch Projects', exact: true });

    const name = documents.getByText('Documents', { exact: true });
    await expect(name).toBeVisible();
    await expect(name).toHaveCSS('font-weight', '600');
    const tokenStyles = await name.evaluate((element) => {
      const probe = document.createElement('span');
      probe.style.color = 'var(--color-text-1)';
      probe.style.fontSize = 'var(--text-tile)';
      element.appendChild(probe);
      const style = getComputedStyle(probe);
      const result = { color: style.color, fontSize: style.fontSize };
      probe.remove();
      return result;
    });
    await expect(name).toHaveCSS('font-size', tokenStyles.fontSize);
    await expect(name).toHaveCSS('color', tokenStyles.color);
    await expect(projects).toBeVisible();
    const opacity = async () => ({
      documents: Number(await documents.evaluate((element) => getComputedStyle(element).opacity)),
      projects: Number(await projects.evaluate((element) => getComputedStyle(element).opacity)),
    });
    await expect.poll(opacity).toEqual({ documents: 1, projects: 1 });
    await window.getByRole('button', { name: 'Focused', exact: true }).click();
    await expect(window.getByRole('button', { name: 'Focused', exact: true })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    await expect(projects).toBeVisible();
    await expect(projects).toBeEnabled();
    await expect
      .poll(async () => {
        const values = await opacity();
        return values.projects < values.documents;
      })
      .toBe(true);
    await window.getByRole('button', { name: 'Empty', exact: true }).click();
    await expect
      .poll(async () => {
        const values = await opacity();
        return values.documents < 1 && values.projects < 1;
      })
      .toBe(true);
    await window.getByRole('button', { name: 'All', exact: true }).click();
    await expect.poll(opacity).toEqual({ documents: 1, projects: 1 });
  });

  test('retains exclusion dimming during a bulk launch', async ({ app }) => {
    await app.evaluate(({ shell }) => {
      shell.openPath = () =>
        new Promise<string>((resolve) => {
          (globalThis as typeof globalThis & { finishTestLaunch: () => void }).finishTestLaunch =
            () => resolve('');
        });
    });
    const window = await app.firstWindow();
    const documents = window.getByRole('button', { name: 'Launch Documents', exact: true });
    const projects = window.getByRole('button', { name: 'Launch Projects', exact: true });
    await window.getByRole('button', { name: 'Focused', exact: true }).click();
    await expect
      .poll(async () =>
        Number(await projects.evaluate((element) => getComputedStyle(element).opacity))
      )
      .toBeLessThan(1);
    await window.getByRole('button', { name: 'Launch Focused', exact: true }).click();
    await expect(documents).toBeDisabled();
    await expect(projects).toBeDisabled();
    await expect
      .poll(async () => {
        const excluded = Number(
          await projects.evaluate((element) => getComputedStyle(element).opacity)
        );
        const included = Number(
          await documents.evaluate((element) => getComputedStyle(element).opacity)
        );
        return excluded < included;
      })
      .toBe(true);
    await expect
      .poll(() =>
        app.evaluate(
          () =>
            typeof (globalThis as typeof globalThis & { finishTestLaunch?: () => void })
              .finishTestLaunch
        )
      )
      .toBe('function');
    await app.evaluate(() => {
      (globalThis as typeof globalThis & { finishTestLaunch: () => void }).finishTestLaunch();
    });
    await expect(projects).toBeEnabled();
  });
});

test.describe('Long workspace tab lists', () => {
  const workspaces = Array.from({ length: 40 }, (_, index) => ({
    ...workspace,
    id: `00000000-0000-4000-8000-${String(index).padStart(12, '0')}`,
    name: `Long workspace name ${index}`,
    items: [],
    presets: [],
  }));
  test.use({ workspaceSeed: JSON.stringify({ schemaVersion: 1, workspaces }) });

  test('reaches the last and first tabs using the keyboard', async ({ app }) => {
    const window = await app.firstWindow();
    const first = window.getByRole('tab', { name: 'Long workspace name 0', exact: true });
    const last = window.getByRole('tab', { name: 'Long workspace name 39', exact: true });
    await first.focus();
    await first.press('End');
    await expect(last).toBeFocused();
    await expect(last).toHaveAttribute('aria-selected', 'true');
    await expect(last).toBeInViewport({ ratio: 1 });
    await last.press('Home');
    await expect(first).toBeFocused();
    await expect(first).toHaveAttribute('aria-selected', 'true');
    await expect(first).toBeInViewport({ ratio: 1 });
  });

  test('scrolls a newly created workspace tab into view', async ({ app }) => {
    const window = await app.firstWindow();
    await window.getByRole('button', { name: 'New workspace', exact: true }).click();
    await window.getByRole('textbox', { name: 'Workspace Name' }).fill('New long-list workspace');
    await window.getByRole('button', { name: 'Create Workspace', exact: true }).click();
    const created = window.getByRole('tab', { name: 'New long-list workspace', exact: true });
    await expect(created).toHaveAttribute('aria-selected', 'true');
    await expect(created).toBeInViewport({ ratio: 1 });
  });
});
