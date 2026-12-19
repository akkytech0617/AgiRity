import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vite-plus/test';
import { WorkspaceSwitcher } from '@/renderer/components/workspace/WorkspaceSwitcher';
import type { Workspace } from '@/shared/types';

describe('WorkspaceSwitcher', () => {
  const mockWorkspaces: Workspace[] = [
    {
      id: '1',
      name: 'Test Workspace 1',
      items: [{ type: 'app', name: 'VS Code', path: '/usr/bin/code' }],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: '2',
      name: 'Test Workspace 2',
      items: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];

  const defaultProps = {
    workspaces: mockWorkspaces,
    activeWorkspace: mockWorkspaces[0] as Workspace | null,
    onSelect: vi.fn(),
    onNew: vi.fn(),
  };

  it('renders the active workspace name', () => {
    render(<WorkspaceSwitcher {...defaultProps} />);
    expect(screen.getByText('Test Workspace 1')).toBeInTheDocument();
  });

  it('renders "Select workspace" when no workspace is active', () => {
    render(<WorkspaceSwitcher {...defaultProps} activeWorkspace={null} />);
    expect(screen.getByText('Select workspace')).toBeInTheDocument();
  });

  it('lists workspace counts and calls selection and creation callbacks', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    const onNew = vi.fn();
    render(<WorkspaceSwitcher {...defaultProps} onSelect={onSelect} onNew={onNew} />);
    const trigger = screen.getByRole('button', { name: 'Test Workspace 1' });
    await user.click(trigger);
    expect(screen.getByRole('menu', { name: 'Test Workspace 1' })).toBeInTheDocument();
    const newWorkspace = screen.getByRole('menuitem', { name: 'New Workspace' });
    expect(newWorkspace).toHaveClass('text-accent');
    expect(newWorkspace).not.toHaveClass('text-text-1');
    expect(screen.getByRole('menuitem', { name: /Test Workspace 1.*1 items/ })).toBeInTheDocument();
    await user.click(screen.getByRole('menuitem', { name: /Test Workspace 2.*0 items/ }));
    expect(onSelect).toHaveBeenCalledWith('2');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    await user.click(trigger);
    await user.click(screen.getByRole('menuitem', { name: /New Workspace/ }));
    expect(onNew).toHaveBeenCalledOnce();
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('supports arrow navigation, Escape and Tab departure', async () => {
    const user = userEvent.setup();
    render(
      <>
        <WorkspaceSwitcher {...defaultProps} />
        <button type="button">Next</button>
      </>
    );
    const trigger = screen.getByRole('button', { name: 'Test Workspace 1' });
    trigger.focus();
    await user.keyboard('{ArrowDown}');
    const first = screen.getByRole('menuitem', { name: /Test Workspace 1/ });
    const second = screen.getByRole('menuitem', { name: /Test Workspace 2/ });
    expect(first).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(second).toHaveFocus();
    await user.keyboard('{ArrowUp}');
    expect(first).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(trigger).toHaveFocus();
    await user.keyboard('{Enter}');
    await user.keyboard('{Tab}');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next' })).toHaveFocus();
  });

  it('keeps long workspace lists scrollable', async () => {
    const user = userEvent.setup();
    const workspaces = Array.from({ length: 40 }, (_, index) => ({
      ...mockWorkspaces[0],
      id: String(index),
      name: `Workspace ${index}`,
    }));
    render(<WorkspaceSwitcher {...defaultProps} workspaces={workspaces} />);
    await user.click(screen.getByRole('button', { name: 'Test Workspace 1' }));
    expect(screen.getByRole('menu')).toHaveClass('overflow-y-auto');
    expect(screen.getByRole('menuitem', { name: /Workspace 39/ })).toBeInTheDocument();
  });
});
