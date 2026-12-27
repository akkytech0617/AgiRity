import { getPresetItemNames, selectItemsToLaunch } from '@/shared/lib/workspace-utils';
import type { Workspace, WorkspaceItem } from '@/shared/types';
import { LaunchButton } from '../workspace/LaunchButton';
import { LaunchItemCard, type LaunchItemStatus } from '../workspace/LaunchItemCard';
import { PresetChips } from '../workspace/PresetChips';

interface MainPanelProps {
  workspace: Workspace;
  selectedPreset: string | null;
  onSelectPreset: (name: string | null) => void;
  onLaunchItem?: (item: WorkspaceItem) => Promise<boolean>;
  onLaunch: () => void;
  isLaunching?: boolean;
  getItemLaunchStatus?: (item: WorkspaceItem) => LaunchItemStatus;
}

export function MainPanel({
  workspace,
  selectedPreset,
  onSelectPreset,
  onLaunchItem,
  onLaunch,
  isLaunching = false,
  getItemLaunchStatus,
}: Readonly<MainPanelProps>) {
  const presets = workspace.presets ?? [];
  const selectedItems = new Set(
    selectItemsToLaunch(workspace, getPresetItemNames(workspace, selectedPreset))
  );

  return (
    <div className="flex h-full min-w-0 flex-col">
      <div className="flex flex-wrap items-center gap-[14px] px-7 pt-5 pb-[14px]">
        <div className="min-w-0 flex-1 basis-[200px]">
          <h1 className="break-words font-sans text-title font-bold text-text-1">
            {workspace.name}
          </h1>
          {workspace.description && (
            <p title={workspace.description} className="mt-1 truncate text-body text-text-2">
              {workspace.description}
            </p>
          )}
          <p className="mt-1 text-sub text-text-2">
            {workspace.items.length} {workspace.items.length === 1 ? 'tool' : 'tools'} · click a
            tool to open it
          </p>
        </div>
        <div className="flex min-w-0 max-w-full flex-wrap items-center gap-[14px]">
          {presets.length > 0 && (
            <PresetChips
              presets={presets}
              items={workspace.items}
              selectedPreset={selectedPreset}
              onSelect={onSelectPreset}
            />
          )}
          <LaunchButton
            onLaunch={onLaunch}
            isLaunching={isLaunching}
            selectedPreset={selectedPreset}
            disabled={[...selectedItems].some((item) => getItemLaunchStatus?.(item) === 'opening')}
          />
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-7 pb-4">
        <div className="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-3">
          {workspace.items.map((item, index) => (
            <LaunchItemCard
              key={`${item.name}-${index}`}
              item={item}
              onLaunch={onLaunchItem}
              isDisabled={isLaunching}
              launchStatus={getItemLaunchStatus?.(item)}
              dimmed={!selectedItems.has(item)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
