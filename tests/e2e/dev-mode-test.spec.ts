import { expect, test } from './fixtures/electron.fixture';

test.describe('Development Mode Tests', () => {
  test('launches an unpackaged app with a usable main window', async ({ app, takeScreenshot }) => {
    const window = await app.firstWindow();
    await expect(window.getByRole('heading', { name: 'No Workspaces Yet' })).toBeVisible();
    await takeScreenshot(window, 'dev-mode-screenshot.png');

    const mainProcess = await app.evaluate(({ app, BrowserWindow }) => ({
      isPackaged: app.isPackaged,
      isReady: app.isReady(),
      windowCount: BrowserWindow.getAllWindows().length,
      processType: process.type,
      pid: process.pid,
    }));
    expect(mainProcess.isPackaged).toBe(false);
    expect(mainProcess.isReady).toBe(true);
    expect(mainProcess.windowCount).toBeGreaterThan(0);
    expect(mainProcess.processType).toBe('browser');
    expect(mainProcess.pid).toBeGreaterThan(0);

    await window.getByRole('button', { name: 'New workspace', exact: true }).click();
    await expect(window.getByRole('heading', { name: 'New Workspace' })).toBeVisible();
    await window.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(window.getByRole('heading', { name: 'No Workspaces Yet' })).toBeVisible();
  });
});
