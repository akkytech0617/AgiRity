import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vite-plus/test';
import { EmptyWorkspacePanel } from '@/renderer/components/layout/EmptyWorkspacePanel';

describe('EmptyWorkspacePanel', () => {
  it('creates a workspace from the new workspace button', async () => {
    const user = userEvent.setup();
    const onNew = vi.fn();
    render(<EmptyWorkspacePanel onNew={onNew} />);
    await user.click(screen.getByRole('button', { name: 'New Workspace' }));
    expect(onNew).toHaveBeenCalledTimes(1);
  });
});
