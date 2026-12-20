import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import type { Workspace, WorkspaceItem } from '@/shared/types';

const { load, save, launchItem, getItemIcon } = vi.hoisted(() => ({
  load: vi.fn(),
  save: vi.fn(),
  launchItem: vi.fn(),
  getItemIcon: vi.fn(),
}));

vi.mock('@/renderer/data/workspaceDataSource', () => ({
  workspaceDataSource: { load, save, get: vi.fn(), delete: vi.fn() },
}));

vi.mock('@/renderer/api', () => ({
  launcherApi: { launchItem, getItemIcon },
  workspaceApi: {},
}));

vi.mock('electron-log/renderer', () => ({
  default: { info: vi.fn(), error: vi.fn(), warn: vi.fn(), debug: vi.fn() },
}));

vi.mock('@/renderer/lib/logger', () => ({
  log: { info: vi.fn(), error: vi.fn(), warn: vi.fn(), debug: vi.fn() },
}));

import App from '@/renderer/App';

const items: WorkspaceItem[] = [
  { type: 'folder', name: 'Alpha', folder: '/tmp/alpha' },
  { type: 'folder', name: 'Beta', folder: '/tmp/beta' },
  { type: 'folder', name: 'Gamma', folder: '/tmp/gamma' },
];

function makeWorkspace(overrides: Partial<Workspace> = {}): Workspace {
  return {
    id: 'ws-1',
    name: 'Preset Workspace',
    items,
    presets: [
      { name: 'Alpha Only', itemNames: ['Alpha'] },
      { name: 'Nothing', itemNames: [] },
    ],
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
    ...overrides,
  };
}

const launchedNames = () => launchItem.mock.calls.map(([item]) => (item as WorkspaceItem).name);

describe('App', () => {
  beforeEach(() => {
    load.mockResolvedValue([]);
    save.mockResolvedValue(undefined);
    launchItem.mockResolvedValue({ success: true });
    getItemIcon.mockResolvedValue({ success: true, data: 'folder' });
  });

  describe('without workspaces', () => {
    it('opens the workspace editor from the empty state', async () => {
      const user = userEvent.setup();
      render(<App />);

      await user.click(await screen.findByRole('button', { name: 'New Workspace' }));

      expect(
        await screen.findByRole('heading', { name: 'Create New Workspace' })
      ).toBeInTheDocument();
    });

    it('opens settings from the sidebar', async () => {
      const user = userEvent.setup();
      render(<App />);
      await screen.findByRole('heading', { name: 'No Workspaces' });

      await user.click(screen.getByRole('button', { name: 'Toggle sidebar' }));
      expect(screen.getByRole('button', { name: 'ワークスペースを編集' })).toBeDisabled();
      await user.click(screen.getByRole('button', { name: '設定' }));

      expect(await screen.findByRole('heading', { name: 'Settings' })).toBeInTheDocument();
    });
  });

  describe('when loading workspaces fails', () => {
    it('shows the load error instead of the empty state and recovers on retry', async () => {
      load.mockRejectedValueOnce(new Error('workspaces.yaml is unreadable'));
      const user = userEvent.setup();
      render(<App />);

      expect(await screen.findByText('Failed to Load Workspaces')).toBeInTheDocument();
      expect(screen.getByText('workspaces.yaml is unreadable')).toBeInTheDocument();
      expect(screen.queryByRole('heading', { name: 'No Workspaces' })).not.toBeInTheDocument();

      load.mockResolvedValue([makeWorkspace()]);
      await user.click(screen.getByRole('button', { name: 'Retry' }));

      expect(await screen.findByRole('button', { name: 'Launch Alpha' })).toBeInTheDocument();
      expect(screen.queryByText('Failed to Load Workspaces')).not.toBeInTheDocument();
    });

    it('still allows navigating to settings', async () => {
      load.mockRejectedValueOnce(new Error('workspaces.yaml is unreadable'));
      const user = userEvent.setup();
      render(<App />);
      await screen.findByText('Failed to Load Workspaces');

      await user.click(screen.getByRole('button', { name: 'Toggle sidebar' }));
      await user.click(screen.getByRole('button', { name: '設定' }));

      expect(await screen.findByRole('heading', { name: 'Settings' })).toBeInTheDocument();
    });
  });

  describe('header launch with presets', () => {
    async function launchFromHeader(user: ReturnType<typeof userEvent.setup>) {
      await user.click(screen.getByRole('button', { name: /Launch →/ }));
      await screen.findByText('Done');
    }

    it('launches every item when no preset is selected', async () => {
      load.mockResolvedValue([makeWorkspace()]);
      const user = userEvent.setup();
      render(<App />);
      await screen.findByRole('button', { name: 'Edit workspace' });

      await launchFromHeader(user);

      expect(launchedNames()).toEqual(['Alpha', 'Beta', 'Gamma']);
    });

    it('launches only the items of the selected named preset', async () => {
      load.mockResolvedValue([makeWorkspace()]);
      const user = userEvent.setup();
      render(<App />);
      await screen.findByRole('button', { name: 'Edit workspace' });

      await user.click(screen.getByRole('button', { name: 'Alpha Only' }));
      await launchFromHeader(user);

      expect(launchedNames()).toEqual(['Alpha']);
    });

    it('launches nothing when the selected preset is empty', async () => {
      load.mockResolvedValue([makeWorkspace()]);
      const user = userEvent.setup();
      render(<App />);
      await screen.findByRole('button', { name: 'Edit workspace' });

      await user.click(screen.getByRole('button', { name: 'Nothing' }));
      // With nothing to launch the launching flag flips within one batch, so no "Done" state appears.
      await user.click(screen.getByRole('button', { name: /Launch →/ }));
      await act(async () => {});

      expect(launchItem).not.toHaveBeenCalled();
      expect(screen.getByRole('button', { name: /Launch →/ })).toBeEnabled();
    });

    it('launches every item with the default preset of a workspace without presets', async () => {
      load.mockResolvedValue([makeWorkspace({ presets: undefined })]);
      const user = userEvent.setup();
      render(<App />);
      await screen.findByRole('button', { name: 'Edit workspace' });

      await user.click(screen.getByRole('button', { name: 'Launch All' }));
      await launchFromHeader(user);

      await waitFor(() => expect(launchedNames()).toEqual(['Alpha', 'Beta', 'Gamma']));
    });
  });

  it('opens the editor for the active workspace', async () => {
    load.mockResolvedValue([makeWorkspace()]);
    const user = userEvent.setup();
    render(<App />);
    // The home list renders before the first workspace is auto-selected.
    await screen.findByRole('button', { name: 'Launch Alpha' });

    await user.click(screen.getByRole('button', { name: 'Edit workspace' }));

    expect(await screen.findByRole('heading', { name: 'Edit Workspace' })).toBeInTheDocument();
  });

  it('creates a fresh workspace after editing an existing workspace', async () => {
    load.mockResolvedValue([makeWorkspace()]);
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole('button', { name: 'Edit workspace' }));
    expect(screen.getByRole('textbox', { name: /workspace name/i })).toHaveValue(
      'Preset Workspace'
    );
    await user.click(screen.getByRole('button', { name: 'New workspace' }));
    expect(screen.getByRole('heading', { name: 'Create New Workspace' })).toBeInTheDocument();
    const name = screen.getByRole('textbox', { name: /workspace name/i });
    expect(name).toHaveValue('');
    expect(screen.getByText('No items yet')).toBeInTheDocument();
    await user.type(name, 'New workspace');
    await user.click(screen.getByRole('button', { name: 'Create Workspace' }));
    await waitFor(() => expect(save).toHaveBeenCalled());
    expect(save.mock.lastCall?.[0]).toMatchObject({ name: 'New workspace', items: [] });
    expect(save.mock.lastCall?.[0].id).not.toBe('ws-1');
  });

  it('preserves changes to an existing workspace when the sidebar is opened and closed', async () => {
    load.mockResolvedValue([makeWorkspace()]);
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole('button', { name: 'Edit workspace' }));
    const input = screen.getByRole('textbox', { name: /workspace name/i });
    await user.clear(input);
    await user.type(input, 'Edited draft');
    await user.click(screen.getByRole('button', { name: 'Toggle sidebar' }));
    await user.click(screen.getByRole('button', { name: 'Close sidebar' }));
    expect(input).toHaveValue('Edited draft');
  });

  it('edits the selected workspace from the sidebar and closes it', async () => {
    load.mockResolvedValue([makeWorkspace(), makeWorkspace({ id: 'ws-2', name: 'Second' })]);
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole('tab', { name: 'Second' });
    await user.click(screen.getByRole('tab', { name: 'Second' }));
    await user.click(screen.getByRole('button', { name: 'Toggle sidebar' }));
    await user.click(screen.getByRole('button', { name: 'ワークスペースを編集' }));
    expect(await screen.findByDisplayValue('Second')).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Sidebar' })).not.toBeInTheDocument();
  });

  it('closes on Escape and restores focus to the toggle', async () => {
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole('heading', { name: 'No Workspaces' });
    const toggle = screen.getByRole('button', { name: 'Toggle sidebar' });
    await user.click(toggle);
    expect(screen.getByRole('button', { name: 'Close sidebar' })).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('navigation', { name: 'Sidebar' })).not.toBeInTheDocument();
    expect(toggle).toHaveFocus();
  });

  it('traps focus in the drawer and closes on the scrim', async () => {
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole('heading', { name: 'No Workspaces' });
    await user.click(screen.getByRole('button', { name: 'Toggle sidebar' }));
    const closeButton = screen.getByRole('button', { name: 'Close sidebar' });
    await user.tab({ shift: true });
    expect(screen.getByRole('button', { name: '設定' })).toHaveFocus();
    await user.tab();
    expect(closeButton).toHaveFocus();
    const scrim = document.querySelector('.bg-scrim');
    expect(scrim).not.toBeNull();
    if (scrim) await user.click(scrim);
    expect(screen.queryByRole('navigation', { name: 'Sidebar' })).not.toBeInTheDocument();
  });

  it('ignores shortcut while editing and toggles with the platform shortcut otherwise', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole('button', { name: 'New Workspace' }));
    const input = screen.getByRole('textbox', { name: /name/i });
    await user.type(input, 'Draft name');
    input.focus();
    fireEvent.keyDown(input, { key: 'b', metaKey: true, ctrlKey: true });
    fireEvent.keyDown(input, {
      key: 'b',
      metaKey: /Mac|iPhone|iPad/.test(navigator.platform),
      ctrlKey: !/Mac|iPhone|iPad/.test(navigator.platform),
    });
    expect(screen.queryByRole('navigation', { name: 'Sidebar' })).not.toBeInTheDocument();
    fireEvent.keyDown(window, {
      key: 'b',
      metaKey: /Mac|iPhone|iPad/.test(navigator.platform),
      ctrlKey: !/Mac|iPhone|iPad/.test(navigator.platform),
    });
    expect(screen.getByRole('navigation', { name: 'Sidebar' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Close sidebar' }));
    expect(input).toHaveValue('Draft name');
  });

  it.each([
    ['MacIntel', { metaKey: true }, { ctrlKey: true }],
    ['Win32', { ctrlKey: true }, { metaKey: true }],
  ])('uses only the expected shortcut on %s', async (platform, valid, invalid) => {
    vi.stubGlobal('navigator', { ...navigator, platform });
    try {
      render(<App />);
      await screen.findByRole('heading', { name: 'No Workspaces' });
      fireEvent.keyDown(window, { key: 'b', ...invalid });
      fireEvent.keyDown(window, { key: 'b', ...valid, shiftKey: true });
      fireEvent.keyDown(window, { key: 'b', ...valid, repeat: true });
      fireEvent.keyDown(window, { key: 'b', ...valid, isComposing: true });
      expect(screen.queryByRole('navigation', { name: 'Sidebar' })).not.toBeInTheDocument();
      expect(fireEvent.keyDown(window, { key: 'b', ...valid })).toBe(false);
      expect(screen.getByRole('navigation', { name: 'Sidebar' })).toBeInTheDocument();
      expect(screen.getByText(platform === 'MacIntel' ? '⌘B' : 'Ctrl+B')).toBeInTheDocument();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('does not interfere with a visible dialog', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole('button', { name: 'New Workspace' }));
    await user.click(screen.getByRole('button', { name: 'Add Item' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.keyDown(window, {
      key: 'b',
      metaKey: /Mac|iPhone|iPad/.test(navigator.platform),
      ctrlKey: !/Mac|iPhone|iPad/.test(navigator.platform),
    });
    expect(screen.queryByRole('navigation', { name: 'Sidebar' })).not.toBeInTheDocument();
  });

  it('closes on tab selection and blocks launching behind the drawer', async () => {
    load.mockResolvedValue([makeWorkspace(), makeWorkspace({ id: 'ws-2', name: 'Second' })]);
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole('tab', { name: 'Second' });
    await user.click(screen.getByRole('button', { name: 'Toggle sidebar' }));
    await user.click(screen.getByRole('button', { name: /Launch →/ }));
    expect(launchItem).not.toHaveBeenCalled();
    await user.click(screen.getByRole('tab', { name: 'Second' }));
    expect(screen.queryByRole('navigation', { name: 'Sidebar' })).not.toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Second' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'Second' })).toHaveFocus();
  });
});
