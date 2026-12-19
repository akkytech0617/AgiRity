import { Pencil } from 'lucide-react';
import type { Workspace, WorkspaceItem } from '@/shared/types';
import { LaunchItemCard } from '../workspace/LaunchItemCard';
import { PresetChips } from '../workspace/PresetChips';

interface MainPanelProps {
  workspace: Workspace;
  selectedPreset: string | null;
  onSelectPreset: (name: string | null) => void;
  onLaunchItem?: (item: WorkspaceItem) => void;
  onEditWorkspace?: (id: string) => void;
  isLaunching?: boolean;
}

export function MainPanel({
  workspace,
  selectedPreset,
  onSelectPreset,
  onLaunchItem,
  onEditWorkspace,
  isLaunching = false,
}: Readonly<MainPanelProps>) {
  const presets = workspace.presets ?? [
    {
      name: 'Launch All',
      description: 'Start all items in this workspace',
      itemNames: workspace.items.map((i) => i.name),
    },
  ];

  const filteredItems = selectedPreset
    ? workspace.items.filter((item) => {
        const preset = presets.find((p) => p.name === selectedPreset);
        return preset ? preset.itemNames.includes(item.name) : true;
      })
    : workspace.items;

  return (
    <div className="flex flex-col h-full">
      {/* Workspace header */}
      <div className="px-4 pt-4 pb-3 flex items-start gap-2">
        <div className="flex-1 min-w-0">
          <h1 className="text-title font-sans text-text-1">{workspace.name}</h1>
          <p className="text-body text-text-2 mt-1">
            {workspace.items.length} items
            {workspace.description ? ` · ${workspace.description}` : ''}
          </p>
        </div>
        {onEditWorkspace && (
          <button
            type="button"
            aria-label="Edit workspace"
            onClick={() => onEditWorkspace(workspace.id)}
            className="flex h-[30px] w-[30px] items-center justify-center rounded-ctl text-text-2 hover:bg-hover"
          >
            <Pencil className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Preset chips */}
      <div className="px-4 pb-3">
        <PresetChips presets={presets} selectedPreset={selectedPreset} onSelect={onSelectPreset} />
      </div>

      {/* Item list */}
      <div className="flex-1 min-h-0 px-4 pb-4">
        <div className="h-full overflow-y-auto">
          <div className="grid grid-cols-2 gap-2">
            {filteredItems.map((item, index) => (
              <LaunchItemCard
                key={`${item.name}-${index}`}
                item={item}
                index={index}
                onLaunch={onLaunchItem}
                isDisabled={isLaunching}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
