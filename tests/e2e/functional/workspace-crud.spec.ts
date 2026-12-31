import type { Page } from 'playwright';
import { expect, test } from '../fixtures/electron.fixture';

async function openEditor(window: Page) {
  await window.getByRole('button', { name: 'Toggle sidebar' }).click();
  await window
    .getByRole('navigation', { name: 'Sidebar' })
    .getByRole('button', { name: 'Edit Workspace' })
    .click();
  await expect(window.getByRole('heading', { name: 'Edit Workspace' })).toBeVisible();
}

async function createWorkspace(window: Page, name: string, description = '') {
  await expect(window.getByRole('heading', { name: 'No Workspaces Yet' })).toBeVisible();
  await window.getByRole('button', { name: 'New Workspace', exact: true }).click();
  await expect(window.getByRole('heading', { name: 'New Workspace' })).toBeVisible();
  await window.getByRole('textbox', { name: 'Workspace Name' }).fill(name);
  await window.getByRole('textbox', { name: 'Description' }).fill(description);
  await window.getByRole('button', { name: 'Create Workspace', exact: true }).click();
  await expect(window.getByRole('heading', { name: name.trim(), exact: true })).toBeVisible();
}

test.describe('Workspace CRUD', () => {
  test('creates a workspace from the empty state', async ({ app }) => {
    const window = await app.firstWindow();
    await createWorkspace(window, 'Test Workspace', 'A test workspace for E2E testing');
    await expect(
      window.getByText('A test workspace for E2E testing', { exact: true })
    ).toBeVisible();
    await expect(window.getByRole('tab', { name: 'Test Workspace', exact: true })).toHaveAttribute(
      'aria-selected',
      'true'
    );
    await openEditor(window);
    await expect(window.getByRole('textbox', { name: 'Description' })).toHaveValue(
      'A test workspace for E2E testing'
    );
  });

  test('disables creation for empty or whitespace-only names', async ({ app }) => {
    const window = await app.firstWindow();
    await expect(window.getByRole('heading', { name: 'No Workspaces Yet' })).toBeVisible();
    await window.getByRole('button', { name: 'New Workspace', exact: true }).click();
    const name = window.getByRole('textbox', { name: 'Workspace Name' });
    const save = window.getByRole('button', { name: 'Create Workspace', exact: true });
    await expect(save).toBeDisabled();
    await name.fill('Valid Name');
    await expect(save).toBeEnabled();
    await name.clear();
    await expect(save).toBeDisabled();
    await name.fill('     ');
    await expect(save).toBeDisabled();
  });

  test('cancels creation and returns to the empty state', async ({ app }) => {
    const window = await app.firstWindow();
    await expect(window.getByRole('heading', { name: 'No Workspaces Yet' })).toBeVisible();
    await window.getByRole('button', { name: 'New Workspace', exact: true }).click();
    await window.getByRole('textbox', { name: 'Workspace Name' }).fill('Temporary Workspace');
    await window.getByRole('textbox', { name: 'Description' }).fill('This will be cancelled');
    await window.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(window.getByRole('heading', { name: 'No Workspaces Yet' })).toBeVisible();
    await expect(window.getByRole('tab', { name: 'Temporary Workspace' })).toHaveCount(0);
  });

  test('edits and saves workspace details', async ({ app }) => {
    const window = await app.firstWindow();
    await createWorkspace(window, 'Original Workspace');
    await openEditor(window);
    const name = window.getByRole('textbox', { name: 'Workspace Name' });
    await expect(name).toHaveValue('Original Workspace');
    await name.fill('Updated Workspace');
    await window.getByRole('textbox', { name: 'Description' }).fill('Updated description');
    const save = window.getByRole('button', { name: 'Save Changes', exact: true });
    await expect(save).toBeEnabled();
    await save.click();
    await expect(
      window.getByRole('heading', { name: 'Updated Workspace', exact: true })
    ).toBeVisible();
    await openEditor(window);
    await expect(name).toHaveValue('Updated Workspace');
    await expect(window.getByRole('textbox', { name: 'Description' })).toHaveValue(
      'Updated description'
    );
  });

  test('cancels editing without saving changes', async ({ app }) => {
    const window = await app.firstWindow();
    await createWorkspace(window, 'Original Workspace');
    await openEditor(window);
    await window.getByRole('textbox', { name: 'Workspace Name' }).fill('Unsaved Name');
    await window.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(
      window.getByRole('heading', { name: 'Original Workspace', exact: true })
    ).toBeVisible();
    await openEditor(window);
    await expect(window.getByRole('textbox', { name: 'Workspace Name' })).toHaveValue(
      'Original Workspace'
    );
  });

  test('persists a trimmed workspace name', async ({ app }) => {
    const window = await app.firstWindow();
    await createWorkspace(window, '  Trimmed Workspace  ');
    await window.reload();
    await expect(
      window.getByRole('heading', { name: 'Trimmed Workspace', exact: true })
    ).toBeVisible();
    await openEditor(window);
    await expect(window.getByRole('textbox', { name: 'Workspace Name' })).toHaveValue(
      'Trimmed Workspace'
    );
  });
});

test.describe('Workspace deletion', () => {
  const timestamp = '2026-01-01T00:00:00.000Z';
  const workspaces = [
    { id: '11111111-1111-4111-8111-111111111111', name: 'AgiRity Development' },
    { id: '22222222-2222-4222-8222-222222222222', name: 'Morning Routine' },
  ].map((workspace) => ({ ...workspace, items: [], createdAt: timestamp, updatedAt: timestamp }));
  test.use({ workspaceSeed: JSON.stringify({ schemaVersion: 1, workspaces }) });

  test('deletes only the confirmed workspace and keeps it deleted after reload', async ({
    app,
  }) => {
    const window = await app.firstWindow();
    await expect(window.getByRole('heading', { name: 'AgiRity Development' })).toBeVisible();
    const trigger = window.getByRole('button', { name: 'Delete Workspace' });
    await expect(trigger).toHaveCount(0);
    await window.keyboard.press('ControlOrMeta+b');
    const sidebar = window.getByRole('navigation', { name: 'Sidebar' });
    await expect(sidebar).toBeVisible();
    await expect(sidebar.getByRole('button', { name: 'Delete Workspace' })).toHaveCount(0);
    await sidebar.getByRole('button', { name: 'Edit Workspace' }).click();
    await trigger.click();
    const dialog = window.getByRole('dialog', { name: 'Delete "AgiRity Development"?' });
    const cancel = dialog.getByRole('button', { name: 'Cancel' });
    const confirm = dialog.getByRole('button', { name: 'Delete Workspace' });
    await expect(cancel).toBeFocused();
    await window.keyboard.press('Shift+Tab');
    await expect(confirm).toBeFocused();
    await window.keyboard.press('Tab');
    await expect(cancel).toBeFocused();
    await window.keyboard.press('Escape');
    await expect(trigger).toBeFocused();

    await trigger.click();
    await confirm.click();
    await expect(window.getByRole('status')).toHaveText('Deleted "AgiRity Development"');
    await expect(window.getByRole('tab', { name: 'Morning Routine' })).toHaveAttribute(
      'aria-selected',
      'true'
    );

    await window.reload();
    await expect(window.getByRole('heading', { name: 'Morning Routine' })).toBeVisible();
    await expect(window.getByRole('tab')).toHaveCount(1);
    await expect(window.getByRole('tab', { name: 'AgiRity Development' })).toHaveCount(0);
  });
});
