import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import type { WorkspaceItem } from '@/shared/types';

const { getItemIcon } = vi.hoisted(() => ({ getItemIcon: vi.fn() }));

vi.mock('@/renderer/api', () => ({
  launcherApi: { launchItem: vi.fn(), getItemIcon },
  workspaceApi: {},
}));

import { LaunchItemCard } from '@/renderer/components/workspace/LaunchItemCard';

const item: WorkspaceItem = { type: 'app', name: 'VS Code', path: '/Applications/Code.app' };

describe('LaunchItemCard', () => {
  beforeEach(() => {
    getItemIcon.mockReturnValue(new Promise(() => {}));
  });

  it('exposes a native button named after the item', () => {
    render(<LaunchItemCard item={item} index={0} onLaunch={vi.fn()} />);

    const button = screen.getByRole('button', { name: 'Launch VS Code' });
    expect(button.tagName).toBe('BUTTON');
    expect(button).toHaveAttribute('type', 'button');
  });

  it('launches with Enter and Space after keyboard focus', async () => {
    const user = userEvent.setup();
    const onLaunch = vi.fn();
    render(<LaunchItemCard item={item} index={0} onLaunch={onLaunch} />);

    await user.tab();
    expect(screen.getByRole('button', { name: 'Launch VS Code' })).toHaveFocus();
    await user.keyboard('{Enter}');
    await user.keyboard(' ');

    expect(onLaunch).toHaveBeenCalledTimes(2);
    expect(onLaunch).toHaveBeenCalledWith(item);
  });

  it('stays operable while the item icon is loading', async () => {
    const user = userEvent.setup();
    const onLaunch = vi.fn();
    render(<LaunchItemCard item={item} index={0} onLaunch={onLaunch} />);

    await user.click(screen.getByRole('button', { name: 'Launch VS Code' }));

    expect(getItemIcon).toHaveBeenCalled();
    expect(onLaunch).toHaveBeenCalledTimes(1);
  });

  it('does not launch when disabled', async () => {
    const user = userEvent.setup();
    const onLaunch = vi.fn();
    render(<LaunchItemCard item={item} index={0} onLaunch={onLaunch} isDisabled />);

    const button = screen.getByRole('button', { name: 'Launch VS Code' });
    expect(button).toBeDisabled();
    await user.click(button);
    await user.tab();
    await user.keyboard('{Enter}');

    expect(onLaunch).not.toHaveBeenCalled();
  });

  it('is disabled when no launch handler is provided', () => {
    render(<LaunchItemCard item={item} index={0} />);

    expect(screen.getByRole('button', { name: 'Launch VS Code' })).toBeDisabled();
  });

  it('shows the fetched image and path, then falls back when the next icon is unavailable', async () => {
    getItemIcon
      .mockResolvedValueOnce({ success: true, data: 'encoded-icon' })
      .mockResolvedValueOnce({ success: true, data: 'browser' });
    const { rerender } = render(<LaunchItemCard item={item} index={0} onLaunch={vi.fn()} />);

    expect(await screen.findByRole('img', { name: 'VS Code' })).toHaveAttribute(
      'src',
      'data:image/png;base64,encoded-icon'
    );
    expect(screen.getByText('/Applications/Code.app')).toBeInTheDocument();

    const browser: WorkspaceItem = {
      type: 'browser',
      name: 'Web',
      urls: ['https://example.com', 'https://example.org'],
    };
    rerender(<LaunchItemCard item={browser} index={1} onLaunch={vi.fn()} />);
    await act(async () => {
      await Promise.resolve();
    });
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.getByText('https://example.com · https://example.org')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Launch Web' })).toBeEnabled();
  });

  it('keeps the item available when icon retrieval fails', async () => {
    getItemIcon
      .mockResolvedValueOnce({ success: true, data: 'encoded-icon' })
      .mockRejectedValueOnce(new Error('Icon unavailable'));
    const { rerender } = render(<LaunchItemCard item={item} index={0} onLaunch={vi.fn()} />);
    await screen.findByRole('img', { name: 'VS Code' });

    const nextItem: WorkspaceItem = { ...item, name: 'Editor' };
    rerender(<LaunchItemCard item={nextItem} index={0} onLaunch={vi.fn()} />);

    await act(async () => {
      await Promise.resolve();
    });
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Launch Editor' })).toBeEnabled();
  });

  it('shows folder details and a wait duration', () => {
    const folder: WorkspaceItem = {
      type: 'folder',
      name: 'Docs',
      folder: '/tmp/docs',
      waitTime: 5,
    };
    render(<LaunchItemCard item={folder} index={0} onLaunch={vi.fn()} />);

    expect(screen.getByText('/tmp/docs')).toBeInTheDocument();
    expect(screen.getByText('5s')).toBeInTheDocument();
  });

  it('shows the wait description when no other detail is available', () => {
    const waitingItem: WorkspaceItem = { type: 'app', name: 'Delayed', waitTime: 3 };
    render(<LaunchItemCard item={waitingItem} index={0} onLaunch={vi.fn()} />);

    expect(screen.getByText('Wait 3s after launch')).toBeInTheDocument();
    expect(screen.getByText('3s')).toBeInTheDocument();
  });
});
