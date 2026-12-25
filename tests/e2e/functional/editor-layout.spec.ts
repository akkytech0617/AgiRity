/// <reference lib="dom" />
import type { Locator } from 'playwright';
import { expect, test } from '../fixtures/electron.fixture';

const timestamp = '2026-01-01T00:00:00.000Z';
const workspace = {
  id: '33333333-3333-4333-8333-333333333333',
  name: 'Layout Workspace',
  items: [{ type: 'folder', name: 'Documents', path: '/tmp/documents' }],
  createdAt: timestamp,
  updatedAt: timestamp,
};

test.use({ workspaceSeed: JSON.stringify({ schemaVersion: 1, workspaces: [workspace] }) });

async function expectReadableOnDarkSurface(element: Locator) {
  await expect(element).toBeVisible();
  const colors = await element.evaluate((node) => {
    const foreground = getComputedStyle(node).color;
    let surface: Element | null = node;
    while (surface) {
      const background = getComputedStyle(surface).backgroundColor;
      const channels = background.match(/[\d.]+/g)?.map(Number);
      if (channels && (channels[3] === undefined || channels[3] === 1)) {
        return { foreground, background };
      }
      surface = surface.parentElement;
    }
    throw new Error('No opaque background found');
  });
  const luminance = (color: string) => {
    const channels = color
      .match(/[\d.]+/g)
      ?.slice(0, 3)
      .map(Number);
    if (!channels || channels.length !== 3) throw new Error(`Unexpected color: ${color}`);
    const linear = channels.map((channel) => {
      const value = channel / 255;
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
  };
  const foreground = luminance(colors.foreground);
  const background = luminance(colors.background);
  expect(background).toBeLessThan(0.18);
  expect((foreground + 0.05) / (background + 0.05)).toBeGreaterThanOrEqual(4.5);
}

test('settings, workspace editor, item editor and add dialog remain readable on dark surfaces', async ({
  app,
}) => {
  const window = await app.firstWindow();
  await window.getByRole('button', { name: 'Toggle sidebar' }).click();
  await window.getByRole('button', { name: 'Settings', exact: true }).click();
  await expectReadableOnDarkSurface(window.getByRole('heading', { name: 'General' }));

  await window.getByRole('button', { name: 'New workspace', exact: true }).click();
  await expectReadableOnDarkSurface(window.getByRole('heading', { name: 'New Workspace' }));
  await expectReadableOnDarkSurface(window.getByRole('textbox', { name: 'Workspace Name' }));
  await window.getByRole('button', { name: 'Cancel', exact: true }).click();
  await window.getByRole('tab', { name: workspace.name }).click();
  await window.getByRole('button', { name: 'Toggle sidebar' }).click();
  await window.getByRole('button', { name: 'Edit Workspace' }).click();
  await expectReadableOnDarkSurface(window.getByRole('heading', { name: 'Edit Workspace' }));
  await expectReadableOnDarkSurface(window.getByRole('textbox', { name: 'Workspace Name' }));

  const edit = window.getByRole('button', { name: 'Edit', exact: true });
  await edit.focus();
  await expect(edit.locator('..')).toHaveCSS('opacity', '1');
  await window.keyboard.press('Enter');
  await expectReadableOnDarkSurface(window.getByRole('textbox', { name: 'Name', exact: true }));

  await window.keyboard.press('Escape');
  await expect(edit).toBeFocused();
  await window.getByRole('button', { name: 'Add Tool', exact: true }).click();
  const dialog = window.getByRole('dialog', { name: 'Add Tool' });
  await expectReadableOnDarkSurface(dialog.getByRole('heading', { name: 'Add Tool' }));
  await expectReadableOnDarkSurface(dialog.getByRole('textbox', { name: 'Name', exact: true }));
});

test('add item remains scrollable and usable in a small Electron window', async ({ app }) => {
  const window = await app.firstWindow();
  await app.evaluate(({ BrowserWindow }) => {
    BrowserWindow.getAllWindows()[0].setSize(640, 480);
  });
  await expect.poll(() => window.evaluate(() => globalThis.innerHeight)).toBeLessThanOrEqual(480);
  await window.getByRole('button', { name: 'Toggle sidebar' }).click();
  await window.getByRole('button', { name: 'Edit Workspace' }).click();
  await window.getByRole('button', { name: 'Add Tool', exact: true }).click();

  const dialog = window.getByRole('dialog', { name: 'Add Tool' });
  const submit = dialog.getByRole('button', { name: 'Add Tool', exact: true });
  await expect(dialog).toBeInViewport({ ratio: 1 });
  await expect(submit).toBeInViewport({ ratio: 1 });
  const waitTime = dialog.getByRole('spinbutton', { name: 'Wait After Launch (s)' });
  await dialog.getByRole('button', { name: 'Browser URLs' }).click();
  await dialog.getByRole('textbox', { name: 'Name', exact: true }).fill('Documentation');
  await dialog.getByRole('textbox', { name: 'URLs', exact: true }).fill('https://example.com');
  await expect(waitTime).not.toBeInViewport({ ratio: 1 });
  await waitTime.scrollIntoViewIfNeeded();
  await expect(waitTime).toBeInViewport({ ratio: 1 });
  await waitTime.fill('2');
  await expect(dialog.getByText('Depends On')).toHaveCount(0);
  await expect(waitTime).toHaveValue('2');
  await expect(submit).toBeInViewport({ ratio: 1 });
  await expect(submit).toBeEnabled();
  await submit.click();
  await expect(dialog).toBeHidden();
  await expect(window.getByText('Documentation', { exact: true })).toBeVisible();
  await expect(window.getByText('2s wait')).toBeVisible();
});
