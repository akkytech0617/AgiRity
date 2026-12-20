import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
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

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders full-sized fallback icons while loading and after failure', async () => {
    getItemIcon.mockRejectedValueOnce(new Error('Icon unavailable'));
    const { container } = render(<LaunchItemCard item={item} />);
    expect(container.querySelector('svg.lucide-monitor')).toHaveClass('w-12', 'h-12');
    await act(async () => {
      await Promise.resolve();
    });
    expect(container.querySelector('svg.lucide-monitor')).toHaveClass('w-12', 'h-12');
  });

  it('exposes a native button named after the item', () => {
    render(<LaunchItemCard item={item} onLaunch={vi.fn().mockResolvedValue(true)} />);

    const button = screen.getByRole('button', { name: 'Launch VS Code' });
    expect(button.tagName).toBe('BUTTON');
    expect(button).toHaveAttribute('type', 'button');
  });

  it('launches with Enter and Space after keyboard focus', async () => {
    const user = userEvent.setup();
    const onLaunch = vi.fn().mockResolvedValue(true);
    render(<LaunchItemCard item={item} onLaunch={onLaunch} />);

    await user.tab();
    expect(screen.getByRole('button', { name: 'Launch VS Code' })).toHaveFocus();
    await user.keyboard('{Enter}');
    await user.keyboard(' ');

    expect(onLaunch).toHaveBeenCalledTimes(2);
    expect(onLaunch).toHaveBeenCalledWith(item);
  });

  it('stays operable while the item icon is loading', async () => {
    const user = userEvent.setup();
    const onLaunch = vi.fn().mockResolvedValue(true);
    render(<LaunchItemCard item={item} onLaunch={onLaunch} />);

    await user.click(screen.getByRole('button', { name: 'Launch VS Code' }));

    expect(getItemIcon).toHaveBeenCalled();
    expect(onLaunch).toHaveBeenCalledTimes(1);
  });

  it('does not launch when disabled', async () => {
    const user = userEvent.setup();
    const onLaunch = vi.fn().mockResolvedValue(true);
    render(<LaunchItemCard item={item} onLaunch={onLaunch} isDisabled />);

    const button = screen.getByRole('button', { name: 'Launch VS Code' });
    expect(button).toBeDisabled();
    expect(button).toHaveClass(
      'opacity-50',
      'enabled:hover:bg-tile-hover',
      'enabled:hover:border-tile-hover-line'
    );
    await user.click(button);
    await user.tab();
    await user.keyboard('{Enter}');

    expect(onLaunch).not.toHaveBeenCalled();
  });

  it('restores external opening state on remount and becomes available when it ends', async () => {
    const user = userEvent.setup();
    const onLaunch = vi.fn().mockResolvedValue(true);
    const { unmount } = render(<LaunchItemCard item={item} onLaunch={onLaunch} opening />);
    unmount();
    const { rerender } = render(<LaunchItemCard item={item} onLaunch={onLaunch} opening />);
    const button = screen.getByRole('button', { name: 'Launch VS Code' });
    expect(button).toBeDisabled();
    expect(button).not.toHaveClass('opacity-50');
    expect(screen.getByText('Opening…')).toBeInTheDocument();
    await user.click(button);
    expect(onLaunch).not.toHaveBeenCalled();
    rerender(<LaunchItemCard item={item} onLaunch={onLaunch} opening={false} />);
    expect(button).toBeEnabled();
    expect(screen.queryByText('Opening…')).not.toBeInTheDocument();
    await user.click(button);
    expect(await screen.findByText('Opened')).toBeInTheDocument();
  });

  it('keeps dimmed opacity when bulk launch also disables the card', () => {
    render(<LaunchItemCard item={item} onLaunch={vi.fn()} isDisabled dimmed />);
    const button = screen.getByRole('button', { name: 'Launch VS Code' });
    expect(button).toHaveClass('opacity-[.32]');
    expect(button).not.toHaveClass('opacity-50');
  });

  it('prioritizes external opening feedback over previous success', async () => {
    const onLaunch = vi.fn().mockResolvedValue(true);
    const user = userEvent.setup();
    const { rerender } = render(<LaunchItemCard item={item} onLaunch={onLaunch} />);
    await user.click(screen.getByRole('button', { name: 'Launch VS Code' }));
    expect(screen.getByText('Opened')).toBeInTheDocument();
    rerender(<LaunchItemCard item={item} onLaunch={onLaunch} opening />);
    expect(screen.getByText('Opening…')).toBeInTheDocument();
    expect(screen.queryByText('Opened')).not.toBeInTheDocument();
  });

  it('is disabled when no launch handler is provided', () => {
    render(<LaunchItemCard item={item} />);

    expect(screen.getByRole('button', { name: 'Launch VS Code' })).toBeDisabled();
  });

  it('shows the fetched image and path, then falls back when the next icon is unavailable', async () => {
    getItemIcon
      .mockResolvedValueOnce({ success: true, data: 'encoded-icon' })
      .mockResolvedValueOnce({ success: true, data: 'browser' });
    const { rerender } = render(
      <LaunchItemCard item={item} onLaunch={vi.fn().mockResolvedValue(true)} />
    );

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
    rerender(<LaunchItemCard item={browser} onLaunch={vi.fn().mockResolvedValue(true)} />);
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
    const { rerender } = render(
      <LaunchItemCard item={item} onLaunch={vi.fn().mockResolvedValue(true)} />
    );
    await screen.findByRole('img', { name: 'VS Code' });

    const nextItem: WorkspaceItem = { ...item, name: 'Editor' };
    rerender(<LaunchItemCard item={nextItem} onLaunch={vi.fn().mockResolvedValue(true)} />);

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
    render(<LaunchItemCard item={folder} onLaunch={vi.fn().mockResolvedValue(true)} />);

    expect(screen.getByText('/tmp/docs')).toBeInTheDocument();
    expect(screen.getByText('5s')).toBeInTheDocument();
  });

  it('does not duplicate wait details when no other detail is available', () => {
    const waitingItem: WorkspaceItem = { type: 'app', name: 'Delayed', waitTime: 3 };
    render(<LaunchItemCard item={waitingItem} onLaunch={vi.fn().mockResolvedValue(true)} />);

    expect(screen.queryByText('Wait 3s after launch')).not.toBeInTheDocument();
    expect(screen.getByText('3s')).toBeInTheDocument();
  });

  it('shows pending only on the clicked tile and prevents duplicate launches', async () => {
    let resolve!: (value: boolean) => void;
    const onLaunch = vi.fn(
      () =>
        new Promise<boolean>((done) => {
          resolve = done;
        })
    );
    const user = userEvent.setup();
    render(
      <>
        <LaunchItemCard item={item} onLaunch={onLaunch} dimmed />
        <LaunchItemCard item={{ type: 'folder', name: 'Other' }} onLaunch={onLaunch} />
      </>
    );
    const button = screen.getByRole('button', { name: 'Launch VS Code' });
    expect(button).toHaveClass('opacity-[.32]');
    await user.click(button);
    expect(button).toBeDisabled();
    expect(screen.getByText('Opening…')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Launch Other' })).toBeEnabled();
    await user.click(button);
    expect(onLaunch).toHaveBeenCalledTimes(1);
    await act(async () => resolve(true));
    expect(screen.getByText('Opened')).toBeInTheDocument();
  });

  it('clears successful feedback after two seconds and resets its timer on retry', async () => {
    vi.useFakeTimers();
    const onLaunch = vi.fn().mockResolvedValue(true);
    render(<LaunchItemCard item={item} onLaunch={onLaunch} />);
    const button = screen.getByRole('button', { name: 'Launch VS Code' });
    await act(async () => {
      button.click();
    });
    expect(screen.getByText('Opened')).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1500));
    await act(async () => {
      button.click();
    });
    act(() => vi.advanceTimersByTime(500));
    expect(screen.getByText('Opened')).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1500));
    expect(screen.queryByText('Opened')).not.toBeInTheDocument();
  });

  it.each([false, 'reject'])('returns to normal after %s and supports retry', async (result) => {
    const onLaunch = vi.fn();
    if (result === 'reject') onLaunch.mockRejectedValueOnce(new Error('failed'));
    else onLaunch.mockResolvedValueOnce(false);
    onLaunch.mockResolvedValueOnce(true);
    const user = userEvent.setup();
    render(<LaunchItemCard item={item} onLaunch={onLaunch} />);
    const button = screen.getByRole('button', { name: 'Launch VS Code' });
    await user.click(button);
    expect(button).toBeEnabled();
    expect(screen.queryByText('Opened')).not.toBeInTheDocument();
    await user.click(button);
    expect(await screen.findByText('Opened')).toBeInTheDocument();
  });

  it('does not carry pending state to another item', async () => {
    let resolve!: (value: boolean) => void;
    const onLaunch = vi.fn(
      () =>
        new Promise<boolean>((done) => {
          resolve = done;
        })
    );
    const user = userEvent.setup();
    const { rerender } = render(<LaunchItemCard item={item} onLaunch={onLaunch} />);
    await user.click(screen.getByRole('button', { name: 'Launch VS Code' }));
    rerender(<LaunchItemCard item={{ type: 'folder', name: 'Other' }} onLaunch={onLaunch} />);
    expect(screen.getByRole('button', { name: 'Launch Other' })).toBeEnabled();
    await act(async () => resolve(true));
    expect(screen.queryByText('Opened')).not.toBeInTheDocument();
  });

  it('preserves pending state when details of the same item change', async () => {
    let resolve!: (value: boolean) => void;
    const onLaunch = vi.fn(
      () =>
        new Promise<boolean>((done) => {
          resolve = done;
        })
    );
    const user = userEvent.setup();
    const { rerender } = render(<LaunchItemCard item={item} onLaunch={onLaunch} />);
    await user.click(screen.getByRole('button', { name: 'Launch VS Code' }));
    expect(screen.getByRole('button', { name: 'Launch VS Code' })).not.toHaveClass('opacity-50');
    rerender(<LaunchItemCard item={{ ...item, path: '/new/path' }} onLaunch={onLaunch} />);
    expect(screen.getByRole('button', { name: 'Launch VS Code' })).toBeDisabled();
    await act(async () => resolve(true));
    expect(screen.getByText('Opened')).toBeInTheDocument();
  });

  it('ignores a launch result after unmount', async () => {
    let resolve!: (value: boolean) => void;
    const onLaunch = vi.fn(
      () =>
        new Promise<boolean>((done) => {
          resolve = done;
        })
    );
    const user = userEvent.setup();
    const { unmount } = render(<LaunchItemCard item={item} onLaunch={onLaunch} />);
    await user.click(screen.getByRole('button', { name: 'Launch VS Code' }));
    unmount();
    await act(async () => resolve(true));
    expect(screen.queryByText('Opened')).not.toBeInTheDocument();
  });
});
