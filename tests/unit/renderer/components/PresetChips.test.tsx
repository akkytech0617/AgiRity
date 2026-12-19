import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vite-plus/test';
import { PresetChips } from '@/renderer/components/workspace/PresetChips';

describe('PresetChips', () => {
  it('exposes selection and calls onSelect using the keyboard', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    const presets = [
      { name: 'All', description: '', itemNames: [] },
      { name: 'Work', description: '', itemNames: [] },
    ];
    const { rerender } = render(
      <PresetChips presets={presets} selectedPreset="All" onSelect={onSelect} />
    );
    expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Work' })).toHaveAttribute('aria-pressed', 'false');
    await user.tab();
    await user.tab();
    await user.keyboard('{Enter}');
    expect(onSelect).toHaveBeenCalledWith('Work');
    rerender(<PresetChips presets={presets} selectedPreset="Work" onSelect={onSelect} />);
    expect(screen.getByRole('button', { name: 'Work' })).toHaveAttribute('aria-pressed', 'true');
  });
});
