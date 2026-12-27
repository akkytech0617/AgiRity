import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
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
import { log } from '@/renderer/lib/logger';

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

      expect(await screen.findByRole('heading', { name: 'New Workspace' })).toBeInTheDocument();
    });

    it('opens settings from the sidebar', async () => {
      const user = userEvent.setup();
      render(<App />);
      await screen.findByRole('heading', { name: 'No Workspaces Yet' });

      await user.click(screen.getByRole('button', { name: 'Toggle sidebar' }));
      expect(screen.getByRole('button', { name: 'Edit Workspace' })).toBeDisabled();
      await user.click(screen.getByRole('button', { name: 'Settings' }));

      expect(await screen.findByRole('heading', { name: 'Settings' })).toBeInTheDocument();
      await user.click(screen.getByRole('button', { name: 'Done' }));
      expect(screen.getByRole('heading', { name: 'No Workspaces Yet' })).toBeInTheDocument();
    });
  });

  describe('when loading workspaces fails', () => {
    it('shows the load error instead of the empty state and recovers on retry', async () => {
      load.mockRejectedValueOnce(new Error('workspaces.yaml is unreadable'));
      const user = userEvent.setup();
      render(<App />);

      expect(await screen.findByText('Failed to Load Workspaces')).toBeInTheDocument();
      expect(screen.getByText('workspaces.yaml is unreadable')).not.toBeVisible();
      await user.click(screen.getByText('Error details'));
      expect(screen.getByText('workspaces.yaml is unreadable')).toBeVisible();
      expect(screen.queryByRole('heading', { name: 'No Workspaces Yet' })).not.toBeInTheDocument();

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
      await user.click(screen.getByRole('button', { name: 'Settings' }));

      expect(await screen.findByRole('heading', { name: 'Settings' })).toBeInTheDocument();
    });
  });

  describe('workspace launch with presets', () => {
    afterEach(() => {
      vi.useRealTimers();
    });

    async function launchFromHeader(user: ReturnType<typeof userEvent.setup>, name = 'Launch All') {
      await user.click(screen.getByRole('button', { name }));
      await waitFor(() => expect(launchItem).toHaveBeenCalled());
    }

    it('keeps a pending item disabled across tab switches and shows its success on return', async () => {
      const first = makeWorkspace();
      const second = makeWorkspace({
        id: 'ws-2',
        name: 'Second',
        items: items.map((item) => ({ ...item })),
      });
      load.mockResolvedValue([first, second]);
      let resolveLaunch!: (result: { success: boolean }) => void;
      launchItem.mockReturnValueOnce(
        new Promise((resolve) => {
          resolveLaunch = resolve;
        })
      );
      const user = userEvent.setup();
      render(<App />);
      await user.click(await screen.findByRole('button', { name: 'Launch Alpha' }));
      await user.click(screen.getByRole('tab', { name: 'Second' }));
      expect(screen.getByRole('button', { name: 'Launch Alpha' })).toBeEnabled();
      expect(screen.getByRole('button', { name: 'Launch All' })).toBeEnabled();
      await user.click(screen.getByRole('tab', { name: 'Preset Workspace' }));
      const alpha = screen.getByRole('button', { name: 'Launch Alpha' });
      expect(alpha).toBeDisabled();
      expect(within(alpha).getByText('Opening…')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Launch Beta' })).toBeEnabled();
      await user.click(alpha);
      expect(launchItem).toHaveBeenCalledTimes(1);
      vi.useFakeTimers();
      await act(async () => resolveLaunch({ success: true }));
      expect(alpha).toBeEnabled();
      expect(within(alpha).queryByText('Opening…')).not.toBeInTheDocument();
      expect(within(alpha).getByText('Opened')).toBeInTheDocument();
      act(() => vi.advanceTimersByTime(1999));
      expect(within(alpha).getByText('Opened')).toBeInTheDocument();
      act(() => vi.advanceTimersByTime(1));
      expect(within(alpha).queryByText('Opened')).not.toBeInTheDocument();
    });

    it.each([
      { elapsed: 1500, showsOpened: true },
      { elapsed: 2000, showsOpened: false },
    ])(
      'returns from another tab $elapsed ms after a successful launch',
      async ({ elapsed, showsOpened }) => {
        load.mockResolvedValue([makeWorkspace(), makeWorkspace({ id: 'ws-2', name: 'Second' })]);
        let resolveLaunch!: (result: { success: boolean }) => void;
        launchItem.mockReturnValueOnce(
          new Promise((resolve) => {
            resolveLaunch = resolve;
          })
        );
        render(<App />);
        fireEvent.click(await screen.findByRole('button', { name: 'Launch Alpha' }));
        fireEvent.click(screen.getByRole('tab', { name: 'Second' }));
        vi.useFakeTimers();
        await act(async () => resolveLaunch({ success: true }));
        expect(screen.queryByText('Opened')).not.toBeInTheDocument();
        act(() => vi.advanceTimersByTime(elapsed));
        fireEvent.click(screen.getByRole('tab', { name: 'Preset Workspace' }));
        const alpha = screen.getByRole('button', { name: 'Launch Alpha' });
        expect(alpha).toBeEnabled();
        expect(within(alpha).queryByText('Opening…')).not.toBeInTheDocument();
        if (showsOpened) {
          expect(within(alpha).getByText('Opened')).toBeInTheDocument();
          act(() => vi.advanceTimersByTime(2000 - elapsed));
        }
        expect(within(alpha).queryByText('Opened')).not.toBeInTheDocument();
      }
    );

    it.each(['failure', 'exception'])(
      'returns to idle after %s in another tab and allows a retry',
      async (outcome) => {
        load.mockResolvedValue([makeWorkspace(), makeWorkspace({ id: 'ws-2', name: 'Second' })]);
        let resolveLaunch!: (result: { success: boolean }) => void;
        let rejectLaunch!: (error: Error) => void;
        render(<App />);
        const initialAlpha = await screen.findByRole('button', { name: 'Launch Alpha' });
        await act(async () => {
          initialAlpha.click();
        });
        expect(within(initialAlpha).getByText('Opened')).toBeInTheDocument();
        launchItem.mockReturnValueOnce(
          new Promise((resolve, reject) => {
            resolveLaunch = resolve;
            rejectLaunch = reject;
          })
        );
        fireEvent.click(initialAlpha);
        expect(within(initialAlpha).getByText('Opening…')).toBeInTheDocument();
        fireEvent.click(screen.getByRole('tab', { name: 'Second' }));
        await act(async () => {
          if (outcome === 'failure') resolveLaunch({ success: false });
          else rejectLaunch(new Error('IPC failed'));
        });
        fireEvent.click(screen.getByRole('tab', { name: 'Preset Workspace' }));
        const alpha = screen.getByRole('button', { name: 'Launch Alpha' });
        expect(alpha).toBeEnabled();
        expect(within(alpha).queryByText('Opened')).not.toBeInTheDocument();
        await act(async () => {
          alpha.click();
        });
        expect(within(alpha).getByText('Opened')).toBeInTheDocument();
        expect(launchItem).toHaveBeenCalledTimes(3);
      }
    );

    it.each(['failure', 'exception'])(
      'blocks only overlapping bulk launches until %s',
      async (outcome) => {
        const workspace = makeWorkspace({
          presets: [
            { name: 'Alpha Only', itemNames: ['Alpha'] },
            { name: 'Beta Only', itemNames: ['Beta'] },
          ],
        });
        load.mockResolvedValue([workspace]);
        let resolveLaunch!: (result: { success: boolean; error?: string }) => void;
        let rejectLaunch!: (error: Error) => void;
        launchItem.mockReturnValueOnce(
          new Promise((resolve, reject) => {
            resolveLaunch = resolve;
            rejectLaunch = reject;
          })
        );
        const user = userEvent.setup();
        render(<App />);
        await user.click(await screen.findByRole('button', { name: 'Launch Alpha' }));
        const all = screen.getByRole('button', { name: 'Launch All' });
        expect(all).toBeDisabled();
        await user.click(all);
        expect(launchItem).toHaveBeenCalledTimes(1);
        await user.click(screen.getByRole('button', { name: 'Beta Only' }));
        expect(screen.getByRole('button', { name: 'Launch Beta Only' })).toBeEnabled();
        await user.click(screen.getByRole('button', { name: 'Launch Beta Only' }));
        await waitFor(() => expect(launchedNames()).toEqual(['Alpha', 'Beta']));
        await user.click(screen.getByRole('button', { name: 'Alpha Only' }));
        expect(screen.getByRole('button', { name: 'Launch Alpha Only' })).toBeDisabled();
        await act(async () => {
          if (outcome === 'failure') resolveLaunch({ success: false, error: 'failed' });
          else rejectLaunch(new Error('IPC failed'));
        });
        expect(screen.getByRole('button', { name: 'Launch Alpha Only' })).toBeEnabled();
        expect(screen.getByRole('button', { name: 'Launch Alpha' })).toBeEnabled();
        expect(
          within(screen.getByRole('button', { name: 'Launch Alpha' })).queryByText('Opening…')
        ).toBeNull();
        await user.click(screen.getByRole('button', { name: 'Launch Alpha Only' }));
        await waitFor(() => expect(launchedNames()).toEqual(['Alpha', 'Beta', 'Alpha']));
      }
    );

    it('launches every item when no preset is selected', async () => {
      load.mockResolvedValue([makeWorkspace()]);
      const user = userEvent.setup();
      render(<App />);
      await screen.findByRole('button', { name: 'Launch Alpha' });

      await launchFromHeader(user);

      expect(launchedNames()).toEqual(['Alpha', 'Beta', 'Gamma']);
    });

    it('launches only the items of the selected named preset', async () => {
      load.mockResolvedValue([makeWorkspace()]);
      const user = userEvent.setup();
      render(<App />);
      await screen.findByRole('button', { name: 'Launch Alpha' });

      await user.click(screen.getByRole('button', { name: 'Alpha Only' }));
      await launchFromHeader(user, 'Launch Alpha Only');

      expect(launchedNames()).toEqual(['Alpha']);
    });

    it('launches nothing when the selected preset is empty', async () => {
      load.mockResolvedValue([makeWorkspace()]);
      const user = userEvent.setup();
      render(<App />);
      await screen.findByRole('button', { name: 'Launch Alpha' });

      await user.click(screen.getByRole('button', { name: 'Nothing' }));
      await user.click(screen.getByRole('button', { name: 'Launch Nothing' }));
      await act(async () => {});

      expect(launchItem).not.toHaveBeenCalled();
      expect(screen.getByRole('button', { name: 'Launch Nothing' })).toBeEnabled();
    });

    it('launches every item with the default preset of a workspace without presets', async () => {
      load.mockResolvedValue([makeWorkspace({ presets: undefined })]);
      const user = userEvent.setup();
      render(<App />);
      await screen.findByRole('button', { name: 'Launch Alpha' });

      await launchFromHeader(user);

      await waitFor(() => expect(launchedNames()).toEqual(['Alpha', 'Beta', 'Gamma']));
    });

    it('keeps other tiles launchable and clears the selection with All', async () => {
      load.mockResolvedValue([makeWorkspace()]);
      const user = userEvent.setup();
      render(<App />);
      await user.click(await screen.findByRole('button', { name: 'Alpha Only' }));
      expect(screen.getByRole('button', { name: 'Alpha Only' })).toHaveAttribute(
        'aria-pressed',
        'true'
      );
      await user.click(screen.getByRole('button', { name: 'Launch Beta' }));
      expect(launchedNames()).toEqual(['Beta']);
      await user.click(screen.getByRole('button', { name: 'All' }));
      expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true');
      await user.click(screen.getByRole('button', { name: 'Launch All' }));
      await waitFor(() => expect(launchedNames()).toEqual(['Beta', 'Alpha', 'Beta', 'Gamma']));
      expect(
        within(screen.getByRole('banner')).queryByRole('button', { name: /launch/i })
      ).toBeNull();
    });

    it('resets the selected preset on switching workspaces', async () => {
      load.mockResolvedValue([makeWorkspace(), makeWorkspace({ id: 'ws-2', name: 'Second' })]);
      const user = userEvent.setup();
      render(<App />);
      await user.click(await screen.findByRole('button', { name: 'Alpha Only' }));
      await user.click(screen.getByRole('tab', { name: 'Second' }));
      expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true');
      await user.click(screen.getByRole('button', { name: 'Launch All' }));
      await waitFor(() => expect(launchedNames()).toEqual(['Alpha', 'Beta', 'Gamma']));
    });

    it('clears a preset when a new workspace is saved', async () => {
      const initial = makeWorkspace();
      load.mockResolvedValue([initial]);
      save.mockImplementation(async (workspace: Workspace) => {
        load.mockResolvedValue([initial, { ...workspace, presets: initial.presets }]);
      });
      const user = userEvent.setup();
      render(<App />);
      await user.click(await screen.findByRole('button', { name: 'Alpha Only' }));
      await user.click(screen.getByRole('button', { name: 'New workspace' }));
      await user.type(screen.getByRole('textbox', { name: /workspace name/i }), 'Fresh');
      await user.click(screen.getByRole('button', { name: 'Create Workspace' }));
      await screen.findByRole('heading', { name: 'Fresh' });
      expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true');
    });

    it('logs launch failures and IPC exceptions independently', async () => {
      load.mockResolvedValue([makeWorkspace()]);
      launchItem.mockResolvedValueOnce({ success: false, error: 'failed' });
      const failure = new Error('disconnected');
      launchItem.mockRejectedValueOnce(failure);
      const user = userEvent.setup();
      render(<App />);
      await user.click(await screen.findByRole('button', { name: 'Launch Alpha' }));
      await waitFor(() => expect(log.error).toHaveBeenCalledWith('Launch failed: Alpha', 'failed'));
      expect(
        within(screen.getByRole('button', { name: 'Launch Alpha' })).queryByText('Opened')
      ).toBeNull();
      await user.click(screen.getByRole('button', { name: 'Launch Beta' }));
      await waitFor(() => expect(log.error).toHaveBeenCalledWith('IPC error: Beta', failure));
      expect(
        within(screen.getByRole('button', { name: 'Launch Beta' })).queryByText('Opened')
      ).toBeNull();
    });

    it('does not carry a successful tile status to the same item in another workspace', async () => {
      load.mockResolvedValue([makeWorkspace(), makeWorkspace({ id: 'ws-2', name: 'Second' })]);
      const user = userEvent.setup();
      render(<App />);
      await user.click(await screen.findByRole('button', { name: 'Launch Alpha' }));
      expect(
        within(screen.getByRole('button', { name: 'Launch Alpha' })).getByText('Opened')
      ).toBeInTheDocument();
      expect(
        within(screen.getByRole('button', { name: 'Launch Beta' })).queryByText('Opened')
      ).toBeNull();
      await user.click(screen.getByRole('tab', { name: 'Second' }));
      expect(
        within(screen.getByRole('button', { name: 'Launch Alpha' })).queryByText('Opened')
      ).toBeNull();
    });
  });

  it('opens the editor for the active workspace', async () => {
    load.mockResolvedValue([makeWorkspace()]);
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole('button', { name: 'Launch Alpha' });

    await user.click(screen.getByRole('button', { name: 'Toggle sidebar' }));
    await user.click(screen.getByRole('button', { name: 'Edit Workspace' }));

    expect(await screen.findByRole('heading', { name: 'Edit Workspace' })).toBeInTheDocument();
  });

  it('creates a fresh workspace after editing an existing workspace', async () => {
    load.mockResolvedValue([makeWorkspace()]);
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole('button', { name: 'Launch Alpha' });
    await user.click(screen.getByRole('button', { name: 'Toggle sidebar' }));
    await user.click(screen.getByRole('button', { name: 'Edit Workspace' }));
    expect(screen.getByRole('textbox', { name: /workspace name/i })).toHaveValue(
      'Preset Workspace'
    );
    await user.click(screen.getByRole('button', { name: 'New workspace' }));
    expect(screen.getByRole('heading', { name: 'New Workspace' })).toBeInTheDocument();
    const name = screen.getByRole('textbox', { name: /workspace name/i });
    expect(name).toHaveValue('');
    expect(screen.getByText('No tools in this workspace yet.')).toBeInTheDocument();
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
    await screen.findByRole('button', { name: 'Launch Alpha' });
    await user.click(screen.getByRole('button', { name: 'Toggle sidebar' }));
    await user.click(screen.getByRole('button', { name: 'Edit Workspace' }));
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
    await user.click(screen.getByRole('button', { name: 'Edit Workspace' }));
    expect(await screen.findByDisplayValue('Second')).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Sidebar' })).not.toBeInTheDocument();
  });

  it('closes on Escape and restores focus to the toggle', async () => {
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole('heading', { name: 'No Workspaces Yet' });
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
    await screen.findByRole('heading', { name: 'No Workspaces Yet' });
    await user.click(screen.getByRole('button', { name: 'Toggle sidebar' }));
    const closeButton = screen.getByRole('button', { name: 'Close sidebar' });
    await user.tab({ shift: true });
    expect(screen.getByRole('button', { name: 'Settings' })).toHaveFocus();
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
      await screen.findByRole('heading', { name: 'No Workspaces Yet' });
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
    await user.click(screen.getByRole('button', { name: 'Add Tool' }));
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
    expect(screen.getByRole('main', { hidden: true })).toHaveAttribute('inert');
    expect(launchItem).not.toHaveBeenCalled();
    await user.click(screen.getByRole('tab', { name: 'Second' }));
    expect(screen.queryByRole('navigation', { name: 'Sidebar' })).not.toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Second' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'Second' })).toHaveFocus();
  });
});
