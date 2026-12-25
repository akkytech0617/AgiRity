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
