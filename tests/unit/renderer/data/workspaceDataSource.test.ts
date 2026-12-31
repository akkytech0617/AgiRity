/// <reference types="vite/client" />

import { afterEach, describe, expect, it, vi } from 'vite-plus/test';

describe('workspaceDataSource.delete', () => {
  afterEach(() => {
    vi.doUnmock('@/renderer/mocks/workspaces');
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('requires an IPC deletion result of true and propagates backend errors', async () => {
    vi.stubEnv('VITE_USE_MOCK_DATA', 'false');
    const remove = vi
      .fn()
      .mockResolvedValueOnce({ success: true, data: false })
      .mockResolvedValueOnce({ success: false, error: 'Permission denied' })
      .mockResolvedValueOnce({ success: true, data: true });
    vi.stubGlobal('workspaceApi', { delete: remove });
    const { workspaceDataSource } = await import('@/renderer/data/workspaceDataSource');

    await expect(workspaceDataSource.delete('missing')).rejects.toThrow('Workspace not found');
    await expect(workspaceDataSource.delete('locked')).rejects.toThrow('Permission denied');
    await expect(workspaceDataSource.delete('available')).resolves.toBeUndefined();
    expect(remove).toHaveBeenLastCalledWith('available');
  });

  it('preserves both mock workspaces when a deletion ID is ambiguous', async () => {
    vi.stubEnv('VITE_USE_MOCK_DATA', 'true');
    vi.doMock('@/renderer/mocks/workspaces', () => ({
      MOCK_WORKSPACES: [
        { id: 'shared', name: 'First' },
        { id: 'shared', name: 'Second' },
      ],
    }));
    const { workspaceDataSource } = await import('@/renderer/data/workspaceDataSource');

    await expect(workspaceDataSource.delete('shared')).rejects.toThrow(
      'Multiple workspaces share this ID'
    );
    expect((await workspaceDataSource.load()).map((workspace) => workspace.name)).toEqual([
      'First',
      'Second',
    ]);
  });

  it('removes a mock workspace once and reports it missing on a second attempt', async () => {
    vi.stubEnv('VITE_USE_MOCK_DATA', 'true');
    const { workspaceDataSource } = await import('@/renderer/data/workspaceDataSource');
    const [workspace] = await workspaceDataSource.load();

    await workspaceDataSource.delete(workspace.id);
    expect(await workspaceDataSource.get(workspace.id)).toBeNull();
    await expect(workspaceDataSource.delete(workspace.id)).rejects.toThrow('Workspace not found');
  });
});
