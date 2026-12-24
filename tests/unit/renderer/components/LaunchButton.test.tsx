import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vite-plus/test';
import { LaunchButton } from '@/renderer/components/workspace/LaunchButton';

describe('LaunchButton', () => {
  it('launches all and immediately resets after launching', async () => {
    const onLaunch = vi.fn();
    const { rerender } = render(<LaunchButton onLaunch={onLaunch} isLaunching={false} />);
    await userEvent.click(screen.getByRole('button', { name: 'Launch All' }));
    expect(onLaunch).toHaveBeenCalledOnce();
    rerender(<LaunchButton onLaunch={onLaunch} isLaunching selectedPreset="Work" />);
    expect(screen.getByRole('button', { name: 'Launching' })).toBeDisabled();
    rerender(<LaunchButton onLaunch={onLaunch} isLaunching={false} selectedPreset="Work" />);
    expect(screen.getByRole('button', { name: 'Launch Work' })).toBeEnabled();
    expect(screen.queryByText('Done')).not.toBeInTheDocument();
  });
});
