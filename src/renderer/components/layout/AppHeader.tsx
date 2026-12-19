import { MoreHorizontal, Settings } from 'lucide-react';
import type { Workspace } from '@/shared/types';
import { LaunchButton } from '../workspace/LaunchButton';
import { WorkspaceSwitcher } from '../workspace/WorkspaceSwitcher';
import { HeaderMenu } from './HeaderMenu';

interface AppHeaderProps {
  workspaces: Workspace[];
  activeWorkspace: Workspace | null;
  onSelectWorkspace: (id: string) => void;
  onNewWorkspace: () => void;
  onLaunch: () => void;
  isLaunching: boolean;
  onOpenSettings: () => void;
  onOpenTools: () => void;
  onOpenMCP: () => void;
}

export function AppHeader({
  workspaces,
  activeWorkspace,
  onSelectWorkspace,
  onNewWorkspace,
  onLaunch,
  isLaunching,
  onOpenSettings,
}: Readonly<AppHeaderProps>) {
  return (
    <header className="flex shrink-0 select-none items-center gap-2 border-b border-line-strong bg-chrome px-3 py-2 font-sans">
      <div className="flex items-center gap-2">
        <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-ctl bg-accent text-label font-bold text-chrome">
          A
        </div>
        <div aria-hidden="true" className="h-5 w-px bg-line" />
        <WorkspaceSwitcher
          workspaces={workspaces}
          activeWorkspace={activeWorkspace}
          onSelect={onSelectWorkspace}
          onNew={onNewWorkspace}
        />
      </div>
      <div className="flex-1" />
      <div className="flex items-center gap-1.5">
        <LaunchButton onLaunch={onLaunch} isLaunching={isLaunching} />
        <HeaderMenu
          label="More options"
          align="right"
          trigger={<MoreHorizontal className="h-4 w-4" />}
          triggerClassName="rounded-ctl p-1.5 text-text-2 hover:bg-hover"
          items={[
            {
              key: 'settings',
              content: (
                <>
                  <Settings className="h-4 w-4" />
                  Settings
                </>
              ),
              onSelect: onOpenSettings,
            },
          ]}
        />
      </div>
    </header>
  );
}
