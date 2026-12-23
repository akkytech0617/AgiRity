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
    <div className="flex min-w-0 max-w-full flex-wrap items-center rounded-action border border-line bg-hover p-[3px]">
      {segments.map((segment) => (
        <button
          key={segment.name === null ? 'all' : `preset-${segment.name}`}
          type="button"
          aria-label={segment.label}
          aria-pressed={selectedPreset === segment.name}
          onClick={() => onSelect(segment.name)}
          className={`flex h-[26px] max-w-full cursor-pointer items-center gap-2 rounded-segment px-2 text-sub focus-visible:outline-2 focus-visible:outline-accent ${selectedPreset === segment.name ? 'bg-elevated text-text-1' : 'text-text-2 hover:text-text-1'}`}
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
