import { expect, test } from '../fixtures/electron.fixture';

test.describe('Smoke Tests', () => {
  test('starts and reloads an interactive window without renderer errors', async ({
    app,
    takeScreenshot,
  }) => {
    const window = await app.firstWindow();
    await expect(window).toHaveTitle(/AgiRity/);
    await expect(window.getByRole('heading', { name: 'No Workspaces Yet' })).toBeVisible();
    await takeScreenshot(window, 'dev-app-state.png');

    await window.reload();
    await expect(window.getByRole('heading', { name: 'No Workspaces Yet' })).toBeVisible();
    await window.getByRole('button', { name: 'New workspace', exact: true }).click();
    await expect(window.getByRole('heading', { name: 'New Workspace' })).toBeVisible();
    await window.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(window.getByRole('heading', { name: 'No Workspaces Yet' })).toBeVisible();
    const errors = [
      ...(await window.consoleMessages({ filter: 'all' }))
        .filter((message) => message.type() === 'error')
        .map((message) => `console: ${message.text()}`),
      ...(await window.pageErrors({ filter: 'all' })).map((error) => `pageerror: ${error.message}`),
    ];
    expect(errors).toEqual([]);
  });
});
