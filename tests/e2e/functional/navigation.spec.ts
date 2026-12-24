import type { Page } from 'playwright';
import { expect, test } from '../fixtures/electron.fixture';

const FIRST_WORKSPACE = 'Alpha Workspace';
const SECOND_WORKSPACE = 'Beta Workspace';
const timestamp = '2026-01-01T00:00:00.000Z';
const workspaces = [
  { id: '11111111-1111-4111-8111-111111111111', name: FIRST_WORKSPACE },
  { id: '22222222-2222-4222-8222-222222222222', name: SECOND_WORKSPACE },
].map((workspace) => ({ ...workspace, items: [], createdAt: timestamp, updatedAt: timestamp }));

// JSON is a YAML subset, so no additional serializer is needed.
test.use({ workspaceSeed: JSON.stringify({ schemaVersion: 1, workspaces }) });

async function expectDrawerClosed(window: Page) {
  await expect(window.getByRole('navigation', { name: 'Sidebar' })).toBeHidden();
  await expect(window.getByRole('button', { name: 'Toggle sidebar' })).toHaveAttribute(
    'aria-expanded',
    'false'
  );
}

async function openDrawer(window: Page) {
  const toggle = window.getByRole('button', { name: 'Toggle sidebar' });
  await toggle.click();
  await expect(window.getByRole('navigation', { name: 'Sidebar' })).toBeVisible();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
}

test.describe('Workspace navigation', () => {
  test('selects the first workspace and switches between tabs', async ({ app }) => {
    const window = await app.firstWindow();
    const first = window.getByRole('tab', { name: FIRST_WORKSPACE, exact: true });
    const second = window.getByRole('tab', { name: SECOND_WORKSPACE, exact: true });
    await expect(first).toHaveAttribute('aria-selected', 'true');
    await expect(second).toHaveAttribute('aria-selected', 'false');
    await expect(window.getByRole('heading', { name: FIRST_WORKSPACE, exact: true })).toBeVisible();

    await second.click();
    await expect(second).toHaveAttribute('aria-selected', 'true');
    await expect(first).toHaveAttribute('aria-selected', 'false');
    await expect(
      window.getByRole('heading', { name: SECOND_WORKSPACE, exact: true })
    ).toBeVisible();
    await first.click();
    await expect(first).toHaveAttribute('aria-selected', 'true');
    await expect(window.getByRole('heading', { name: FIRST_WORKSPACE, exact: true })).toBeVisible();
  });

  test('opens the new workspace editor and cancels without creating a workspace', async ({
    app,
  }) => {
    const window = await app.firstWindow();
    await expect(window.getByRole('tab', { name: FIRST_WORKSPACE })).toHaveAttribute(
      'aria-selected',
      'true'
    );
    const second = window.getByRole('tab', { name: SECOND_WORKSPACE });
    await second.click();
    await window.getByRole('button', { name: 'New workspace', exact: true }).click();
    await expect(window.getByRole('heading', { name: 'Create New Workspace' })).toBeVisible();
    await expect(second).toHaveAttribute('aria-selected', 'true');
    await window.getByRole('textbox', { name: 'Workspace Name' }).fill('Discarded Workspace');
    await window.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(window.getByRole('heading', { name: 'Create New Workspace' })).toBeHidden();
    await expect(window.getByRole('tab', { name: 'Discarded Workspace' })).toHaveCount(0);
    await expect(window.getByRole('tab')).toHaveCount(2);
    await expect(second).toHaveAttribute('aria-selected', 'true');
    await expect(
      window.getByRole('heading', { name: SECOND_WORKSPACE, exact: true })
    ).toBeVisible();
  });

  test('opens and closes the sidebar with its close button and Escape', async ({ app }) => {
    const window = await app.firstWindow();
    await expectDrawerClosed(window);
    await openDrawer(window);
    await window.getByRole('button', { name: 'Close sidebar' }).click();
    await expectDrawerClosed(window);
    await openDrawer(window);
    await window.keyboard.press('Escape');
    await expectDrawerClosed(window);
  });

  test('toggles the sidebar with the platform shortcut', async ({ app }) => {
    const window = await app.firstWindow();
    await expect(window.getByRole('tab', { name: FIRST_WORKSPACE })).toHaveAttribute(
      'aria-selected',
      'true'
    );
    await expectDrawerClosed(window);
    await window.keyboard.press('ControlOrMeta+b');
    await expect(window.getByRole('navigation', { name: 'Sidebar' })).toBeVisible();
    await expect(window.getByRole('button', { name: 'Toggle sidebar' })).toHaveAttribute(
      'aria-expanded',
      'true'
    );
    await window.keyboard.press('ControlOrMeta+b');
    await expectDrawerClosed(window);
  });

  test('does not toggle the sidebar while an editor input has focus', async ({ app }) => {
    const window = await app.firstWindow();
    await expect(window.getByRole('tab', { name: FIRST_WORKSPACE })).toHaveAttribute(
      'aria-selected',
      'true'
    );
    await window.getByRole('button', { name: 'New workspace', exact: true }).click();
    const nameInput = window.getByRole('textbox', { name: 'Workspace Name' });
    await nameInput.fill('Draft workspace');
    await nameInput.focus();
    await expect(nameInput).toBeFocused();
    await expectDrawerClosed(window);
    await window.keyboard.press('ControlOrMeta+b');
    await expectDrawerClosed(window);
    await expect(nameInput).toBeFocused();
    await expect(nameInput).toHaveValue('Draft workspace');
  });

  test('closes the sidebar when clicking the scrim', async ({ app }) => {
    const window = await app.firstWindow();
    await openDrawer(window);
    const drawer = await window.getByRole('navigation', { name: 'Sidebar' }).boundingBox();
    const [width] = await app.evaluate(({ BrowserWindow }) =>
      BrowserWindow.getAllWindows()[0].getContentSize()
    );
    expect(drawer).not.toBeNull();
    if (!drawer) throw new Error('Sidebar has no bounds');
    expect(drawer.x + drawer.width).toBeLessThan(width);
    await window.mouse.click(width - 1, drawer.y + drawer.height / 2);
    await expectDrawerClosed(window);
  });

  test('opens settings and returns to the selected workspace using a tab', async ({ app }) => {
    const window = await app.firstWindow();
    await expect(window.getByRole('tab', { name: FIRST_WORKSPACE })).toHaveAttribute(
      'aria-selected',
      'true'
    );
    await openDrawer(window);
    await window
      .getByRole('navigation', { name: 'Sidebar' })
      .getByRole('button', { name: 'Settings', exact: true })
      .click();
    await expect(window.getByRole('heading', { name: 'Settings', exact: true })).toBeVisible();
    await expect(window.getByRole('tab', { name: FIRST_WORKSPACE })).toHaveAttribute(
      'aria-selected',
      'true'
    );
    await expectDrawerClosed(window);
    await window.getByRole('tab', { name: FIRST_WORKSPACE }).click();
    await expect(window.getByRole('heading', { name: FIRST_WORKSPACE, exact: true })).toBeVisible();
  });

  test('edits the selected workspace, not the first workspace', async ({ app }) => {
    const window = await app.firstWindow();
    await window.getByRole('tab', { name: SECOND_WORKSPACE }).click();
    await expect(
      window.getByRole('heading', { name: SECOND_WORKSPACE, exact: true })
    ).toBeVisible();
    await openDrawer(window);
    await window
      .getByRole('navigation', { name: 'Sidebar' })
      .getByRole('button', { name: 'Edit Workspace', exact: true })
      .click();
    await expect(window.getByRole('heading', { name: 'Edit Workspace' })).toBeVisible();
    await expect(window.getByRole('textbox', { name: 'Workspace Name' })).toHaveValue(
      SECOND_WORKSPACE
    );
    await expectDrawerClosed(window);
    await window.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(
      window.getByRole('heading', { name: SECOND_WORKSPACE, exact: true })
    ).toBeVisible();
  });
});
