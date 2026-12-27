import type { WorkspaceItem, WorkspacePreset } from '@/shared/types';

interface PresetChipsProps {
  presets: WorkspacePreset[];
  items: WorkspaceItem[];
  selectedPreset: string | null;
  onSelect: (name: string | null) => void;
}

export function PresetChips({
  presets,
  items,
  selectedPreset,
  onSelect,
}: Readonly<PresetChipsProps>) {
  const segments = [
    { name: null, label: 'All', count: items.length },
    ...presets.map((preset) => ({
      name: preset.name,
      label: preset.name,
      count: items.filter((item) => preset.itemNames.includes(item.name)).length,
    })),
  ];

  return (
    <div className="segments">
      {segments.map((segment) => (
        <button
          key={segment.name === null ? 'all' : `preset-${segment.name}`}
          type="button"
          aria-label={segment.label}
          aria-pressed={selectedPreset === segment.name}
          onClick={() => onSelect(segment.name)}
          className="segment"
        >
          <span className="truncate">{segment.label}</span>
          <span aria-hidden="true" className="shrink-0 text-label text-text-3">
            {segment.count}
          </span>
        </button>
      ))}
    </div>
  );
}
