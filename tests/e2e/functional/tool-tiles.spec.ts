import { expect, test } from '../fixtures/electron.fixture';

const timestamp = '2026-01-01T00:00:00.000Z';
const workspace = {
  id: '33333333-3333-4333-8333-333333333333',
  name: 'Tile Workspace',
  items: [
    { type: 'folder', name: 'Documents', folder: '/tmp/agirity-example-documents' },
    { type: 'folder', name: 'Projects', folder: '/tmp/agirity-example-projects' },
  ],
  presets: [{ name: 'Focused', itemNames: ['Documents'] }],
  createdAt: timestamp,
  updatedAt: timestamp,
};

test.use({ workspaceSeed: JSON.stringify({ schemaVersion: 1, workspaces: [workspace] }) });

test.describe('Workspace tool tiles', () => {
  test('renders readable names and keeps unselected tools available', async ({ app }) => {
    const window = await app.firstWindow();
    const documents = window.getByRole('button', { name: 'Launch Documents', exact: true });
    const projects = window.getByRole('button', { name: 'Launch Projects', exact: true });
    const name = documents.getByText('Documents', { exact: true });

    await expect(name).toBeVisible();
    await expect(name).toHaveCSS('font-size', '14.5px');
    await expect(name).toHaveCSS('font-weight', '600');
    await expect(name).toHaveCSS('color', 'rgb(243, 244, 246)');
    await expect(projects).toBeVisible();
    await window.getByRole('button', { name: 'Focused', exact: true }).click();
    await expect(window.getByRole('button', { name: 'Focused', exact: true })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    await expect(projects).toBeVisible();
    await expect(projects).toBeEnabled();
    await expect(projects).toHaveCSS('opacity', '0.32');
  });
});
