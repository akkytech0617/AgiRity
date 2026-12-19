import type { WorkspacePreset } from '@/shared/types';

interface PresetChipsProps {
  presets: WorkspacePreset[];
  selectedPreset: string | null;
  onSelect: (name: string | null) => void;
}

export function PresetChips({ presets, selectedPreset, onSelect }: Readonly<PresetChipsProps>) {
  return (
    <div className="flex items-center gap-2 flex-wrap">
      {presets.map((preset) => {
        const isSelected = selectedPreset === preset.name;
        return (
          <button
            key={preset.name}
            type="button"
            aria-pressed={isSelected}
            onClick={() => onSelect(preset.name)}
            className={`rounded-ctl px-3 py-1 text-sub ${
              isSelected
                ? 'bg-selected text-accent'
                : 'border border-line text-text-2 hover:border-line-strong hover:text-accent'
            }`}
          >
            <span>{preset.name}</span>
          </button>
        );
      })}
    </div>
  );
}
