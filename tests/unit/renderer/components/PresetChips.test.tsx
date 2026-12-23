import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vite-plus/test';
import { PresetChips } from '@/renderer/components/workspace/PresetChips';

const items = [
  { type: 'folder' as const, name: 'Docs', folder: '/docs' },
  { type: 'folder' as const, name: 'Code', folder: '/code' },
];

describe('PresetChips', () => {
  it('shows actual matching counts and accessible selection names', async () => {
    const onSelect = vi.fn();
    const presets = [
      { name: 'Work', itemNames: ['Code', 'Missing', 'Code'] },
      { name: 'Empty', itemNames: [] },
    ];
    const { rerender } = render(
      <PresetChips presets={presets} items={items} selectedPreset={null} onSelect={onSelect} />
    );
    expect(screen.getByRole('button', { name: 'All' })).toHaveTextContent('2');
    expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Work' })).toHaveTextContent('1');
    expect(screen.getByRole('button', { name: 'Empty' })).toHaveTextContent('0');
    await userEvent.click(screen.getByRole('button', { name: 'Work' }));
    expect(onSelect).toHaveBeenCalledWith('Work');
    rerender(
      <PresetChips presets={presets} items={items} selectedPreset="Work" onSelect={onSelect} />
    );
    expect(screen.getByRole('button', { name: 'Work' })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(screen.getByRole('button', { name: 'All' }));
    expect(onSelect).toHaveBeenCalledWith(null);
  });
});
