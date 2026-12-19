import { ChevronDown, Plus } from 'lucide-react';
import type { Workspace } from '@/shared/types';
import { HeaderMenu } from '../layout/HeaderMenu';

interface WorkspaceSwitcherProps {
  workspaces: Workspace[];
  activeWorkspace: Workspace | null;
  onSelect: (id: string) => void;
  onNew: () => void;
}

export function WorkspaceSwitcher({
  workspaces,
  activeWorkspace,
  onSelect,
  onNew,
}: Readonly<WorkspaceSwitcherProps>) {
  return (
    <HeaderMenu
      trigger={
        <>
          <span
            className={`h-2.5 w-2.5 shrink-0 rounded-full ${activeWorkspace ? 'bg-accent' : 'bg-line'}`}
          />
          <span className="max-w-40 truncate">{activeWorkspace?.name ?? 'Select workspace'}</span>
          <ChevronDown className="h-3.5 w-3.5 text-text-3" />
        </>
      }
      triggerClassName="flex items-center gap-2 rounded-ctl px-2 py-1 text-body font-medium text-text-1 hover:bg-hover"
      items={[
        ...workspaces.map((workspace) => ({
          key: `workspace-${workspace.id}`,
          content: (
            <>
              <span className="h-2 w-2 shrink-0 rounded-full bg-accent" />
              <span className="truncate">{workspace.name}</span>
              <span className="ml-auto shrink-0 text-sub text-text-2">
                {workspace.items.length} items
              </span>
            </>
          ),
          onSelect: () => onSelect(workspace.id),
          className: workspace.id === activeWorkspace?.id ? 'bg-selected' : '',
        })),
        {
          key: '__new_workspace_action__',
          content: (
            <>
              <Plus className="h-4 w-4" />
              New Workspace
            </>
          ),
          onSelect: onNew,
          className: 'font-medium text-accent',
        },
      ]}
    />
  );
}
