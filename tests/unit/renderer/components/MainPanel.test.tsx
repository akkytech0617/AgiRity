import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vite-plus/test';
import { MainPanel } from '@/renderer/components/layout/MainPanel';
import type { Workspace } from '@/shared/types';

const workspace: Workspace = {
  id: 'ws-1',
  name: 'Panel Workspace',
  description: 'Hidden description',
  items: [
    { type: 'folder', name: 'Docs', folder: '/docs' },
    { type: 'folder', name: 'Browser', folder: '/browser' },
  ],
  presets: [
    { name: 'Browse', itemNames: ['Browser'] },
    { name: 'Empty', itemNames: [] },
  ],
  createdAt: '2024-01-01T00:00:00.000Z',
  updatedAt: '2024-01-01T00:00:00.000Z',
};

describe('MainPanel', () => {
  it('keeps all tiles available while dimming preset exclusions', async () => {
    const onLaunchItem = vi.fn().mockResolvedValue(true);
    const onLaunch = vi.fn();
    function Panel() {
      const [selectedPreset, setSelectedPreset] = useState<string | null>(null);
      return (
        <MainPanel
          workspace={workspace}
          selectedPreset={selectedPreset}
          onSelectPreset={setSelectedPreset}
          onLaunch={onLaunch}
          onLaunchItem={onLaunchItem}
        />
      );
    }
    render(<Panel />);
    expect(screen.getByText('2 tools · click a tool to open it')).toBeInTheDocument();
    expect(screen.queryByText('Hidden description')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Edit workspace' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Launch Docs' })).not.toHaveClass('opacity-[.32]');
    expect(screen.getByRole('button', { name: 'Launch Browser' })).not.toHaveClass('opacity-[.32]');
    await userEvent.click(screen.getByRole('button', { name: 'Browse' }));
    expect(screen.getByRole('button', { name: 'Browse' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Launch Docs' })).toHaveClass('opacity-[.32]');
    expect(screen.getByRole('button', { name: 'Launch Browser' })).not.toHaveClass('opacity-[.32]');
    expect(screen.getByRole('button', { name: 'Launch Docs' })).toBeEnabled();
    await userEvent.click(screen.getByRole('button', { name: 'Launch Docs' }));
    expect(onLaunchItem).toHaveBeenCalledWith(workspace.items[0]);
    await userEvent.click(screen.getByRole('button', { name: 'Launch Browse' }));
    expect(onLaunch).toHaveBeenCalledOnce();
    await userEvent.click(screen.getByRole('button', { name: 'Empty' }));
    expect(screen.getByRole('button', { name: 'Empty' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Launch Empty' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Launch Docs' })).toHaveClass('opacity-[.32]');
    expect(screen.getByRole('button', { name: 'Launch Browser' })).toHaveClass('opacity-[.32]');
    await userEvent.click(screen.getByRole('button', { name: 'All' }));
    expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Launch All' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Launch Docs' })).not.toHaveClass('opacity-[.32]');
    expect(screen.getByRole('button', { name: 'Launch Browser' })).not.toHaveClass('opacity-[.32]');
  });

  it('hides preset controls without presets and disables tiles during launch', async () => {
    const onLaunchItem = vi.fn().mockResolvedValue(true);
    const props = {
      workspace: { ...workspace, items: [workspace.items[0]], presets: [] },
      selectedPreset: null,
      onSelectPreset: vi.fn(),
      onLaunch: vi.fn(),
      onLaunchItem,
    };
    const { rerender } = render(<MainPanel {...props} />);
    expect(screen.getByRole('button', { name: 'Launch Docs' })).toBeEnabled();
    rerender(<MainPanel {...props} isLaunching />);
    expect(screen.getByText('1 tool · click a tool to open it')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'All' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Launch Docs' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Launching' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Launch Docs' }));
    expect(onLaunchItem).not.toHaveBeenCalled();
  });
});
