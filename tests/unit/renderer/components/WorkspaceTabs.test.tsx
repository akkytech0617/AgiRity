import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vite-plus/test';
import { WorkspaceTabs } from '@/renderer/components/layout/WorkspaceTabs';
import type { Workspace } from '@/shared/types';

const workspaces: Workspace[] = Array.from({ length: 3 }, (_, index) => ({
  id: String(index),
  name: `Workspace ${index}`,
  items: [],
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}));

const props = {
  workspaces,
  activeWorkspace: workspaces[0],
  onSelectWorkspace: vi.fn(),
  onNewWorkspace: vi.fn(),
  onLaunch: vi.fn(),
  isLaunching: false,
  sidebarOpen: false,
  onToggleSidebar: vi.fn(),
};

describe('WorkspaceTabs', () => {
  it('selects, creates, launches and toggles the sidebar', async () => {
    const user = userEvent.setup();
    const onSelectWorkspace = vi.fn();
    const onNewWorkspace = vi.fn();
    const onLaunch = vi.fn();
    const onToggleSidebar = vi.fn();
    render(
      <WorkspaceTabs
        {...props}
        onSelectWorkspace={onSelectWorkspace}
        onNewWorkspace={onNewWorkspace}
        onLaunch={onLaunch}
        onToggleSidebar={onToggleSidebar}
      />
    );
    expect(screen.getByRole('tab', { name: 'Workspace 0' })).toHaveAttribute(
      'aria-selected',
      'true'
    );
    await user.click(screen.getByRole('tab', { name: 'Workspace 1' }));
    expect(onSelectWorkspace).toHaveBeenCalledWith('1');
    await user.click(screen.getByRole('button', { name: 'New workspace' }));
    expect(onNewWorkspace).toHaveBeenCalledOnce();
    await user.click(screen.getByRole('button', { name: 'Launch →' }));
    expect(onLaunch).toHaveBeenCalledOnce();
    const toggle = screen.getByRole('button', { name: 'Toggle sidebar' });
    expect(toggle).toHaveAttribute('aria-controls', 'side-drawer');
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await user.click(toggle);
    expect(onToggleSidebar).toHaveBeenCalledOnce();
  });

  it('uses roving focus with arrow keys, Home and End', async () => {
    const user = userEvent.setup();
    const onSelectWorkspace = vi.fn();
    render(<WorkspaceTabs {...props} onSelectWorkspace={onSelectWorkspace} />);
    const first = screen.getByRole('tab', { name: 'Workspace 0' });
    const second = screen.getByRole('tab', { name: 'Workspace 1' });
    const last = screen.getByRole('tab', { name: 'Workspace 2' });
    expect(first).toHaveAttribute('tabindex', '0');
    expect(second).toHaveAttribute('tabindex', '-1');
    first.focus();
    await user.keyboard('{ArrowLeft}');
    expect(last).toHaveFocus();
    expect(onSelectWorkspace).toHaveBeenLastCalledWith('2');
    await user.keyboard('{Home}');
    expect(first).toHaveFocus();
    await user.keyboard('{ArrowRight}');
    expect(second).toHaveFocus();
    await user.keyboard('{End}');
    expect(last).toHaveFocus();
  });

  it('handles empty and unselected workspaces and disables launch', () => {
    const { rerender } = render(<WorkspaceTabs {...props} activeWorkspace={null} />);
    expect(screen.getByRole('tab', { name: 'Workspace 0' })).toHaveAttribute('tabindex', '0');
    expect(screen.getByRole('button', { name: 'Launch →' })).toBeDisabled();
    rerender(<WorkspaceTabs {...props} workspaces={[]} activeWorkspace={null} sidebarOpen />);
    expect(screen.queryAllByRole('tab')).toHaveLength(0);
    expect(screen.getByRole('button', { name: 'New workspace' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Toggle sidebar' })).toHaveAttribute(
      'aria-expanded',
      'true'
    );
  });

  it('keeps long workspace lists horizontally scrollable', () => {
    const many = Array.from({ length: 40 }, (_, index) => ({
      ...workspaces[0],
      id: String(index),
      name: `Long workspace name ${index}`,
    }));
    render(<WorkspaceTabs {...props} workspaces={many} activeWorkspace={many[39]} />);
    expect(screen.getByRole('tablist')).toHaveClass('overflow-x-auto');
    expect(screen.getByRole('tab', { name: 'Long workspace name 39' })).toHaveAttribute(
      'aria-selected',
      'true'
    );
    expect(screen.getByText('Long workspace name 39')).toHaveClass('truncate');
  });

  it('scrolls the selected tab into view when selection changes', () => {
    const scrollIntoView = vi.fn();
    const original = HTMLElement.prototype.scrollIntoView;
    HTMLElement.prototype.scrollIntoView = scrollIntoView;
    try {
      const { rerender } = render(<WorkspaceTabs {...props} />);
      expect(scrollIntoView).toHaveBeenCalledWith({ block: 'nearest', inline: 'nearest' });
      scrollIntoView.mockClear();
      rerender(<WorkspaceTabs {...props} activeWorkspace={workspaces[2]} />);
      expect(scrollIntoView).toHaveBeenCalledOnce();
      expect(screen.getByRole('tab', { name: 'Workspace 2' })).toHaveAttribute('tabindex', '0');
    } finally {
      HTMLElement.prototype.scrollIntoView = original;
    }
  });

  it('disables launch while launching', () => {
    render(<WorkspaceTabs {...props} isLaunching />);
    expect(screen.getByRole('button', { name: 'Launching' })).toBeDisabled();
  });

  it('disables launch while the sidebar is open and restores it when closed', async () => {
    const user = userEvent.setup();
    const onLaunch = vi.fn();
    const { rerender } = render(<WorkspaceTabs {...props} onLaunch={onLaunch} sidebarOpen />);
    const launch = screen.getByRole('button', { name: 'Launch →' });
    expect(launch).toBeDisabled();
    await user.click(launch);
    expect(onLaunch).not.toHaveBeenCalled();
    rerender(<WorkspaceTabs {...props} onLaunch={onLaunch} sidebarOpen={false} />);
    expect(launch).toBeEnabled();
    await user.click(launch);
    expect(onLaunch).toHaveBeenCalledOnce();
  });
});
