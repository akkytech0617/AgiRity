import { PanelLeft, Plus } from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { KeyboardEvent } from 'react';
import type { Workspace } from '@/shared/types';

interface WorkspaceTabsProps {
  workspaces: Workspace[];
  activeWorkspace: Workspace | null;
  onSelectWorkspace: (id: string) => void;
  onNewWorkspace: (() => void) | undefined;
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
}

const dotColors = [
  'bg-accent',
  'bg-tab-orange',
  'bg-tab-purple',
  'bg-tab-green',
  'bg-danger',
  'bg-tab-cyan',
];

export function WorkspaceTabs({
  workspaces,
  activeWorkspace,
  onSelectWorkspace,
  onNewWorkspace,
  sidebarOpen,
  onToggleSidebar,
}: Readonly<WorkspaceTabsProps>) {
  const tabListRef = useRef<HTMLDivElement>(null);
  // Legacy files may repeat an ID. Keep each tab mounted while reporting the conflict.
  const idOccurrences = new Map<string, number>();
  const activeId = activeWorkspace?.id;
  const focusId = workspaces.some((workspace) => workspace.id === activeId)
    ? activeId
    : workspaces[0]?.id;

  useEffect(() => {
    const selected = tabListRef.current?.querySelector<HTMLButtonElement>('[aria-selected="true"]');
    selected?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  }, [activeId, workspaces]);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    const tabs = Array.from(
      event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]')
    );
    if (tabs.length === 0) return;
    const index = tabs.indexOf(document.activeElement as HTMLButtonElement);
    const next =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? tabs.length - 1
          : (index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
    event.preventDefault();
    tabs[next]?.focus();
    const workspace = workspaces[next];
    if (workspace) onSelectWorkspace(workspace.id);
  };

  return (
    <header className="flex h-[46px] shrink-0 select-none items-center gap-1 border-b border-line bg-chrome px-3 font-sans">
      <button
        id="sidebar-toggle"
        type="button"
        aria-label="Toggle sidebar"
        aria-controls="side-drawer"
        aria-expanded={sidebarOpen}
        onClick={onToggleSidebar}
        className={`flex h-[30px] w-[30px] shrink-0 cursor-pointer items-center justify-center rounded-ctl focus-visible:outline-2 focus-visible:outline-accent ${sidebarOpen ? 'bg-selected text-accent' : 'text-text-2 hover:bg-hover'}`}
      >
        <PanelLeft className="h-4 w-4" />
      </button>
      <div className="flex min-w-0 flex-1 items-center gap-1">
        <div
          ref={tabListRef}
          role="tablist"
          aria-label="Workspaces"
          onKeyDown={handleKeyDown}
          className="-mx-0.5 flex min-w-0 items-center gap-1 overflow-x-auto overflow-y-hidden p-0.5 [scrollbar-width:none]"
        >
          {workspaces.map((workspace, index) => {
            const occurrence = idOccurrences.get(workspace.id) ?? 0;
            idOccurrences.set(workspace.id, occurrence + 1);
            const selected = occurrence === 0 && workspace.id === activeId;
            return (
              <button
                key={`${workspace.id}:${occurrence}`}
                type="button"
                role="tab"
                aria-selected={selected}
                tabIndex={occurrence === 0 && workspace.id === focusId ? 0 : -1}
                onClick={() => onSelectWorkspace(workspace.id)}
                className={`flex h-[30px] max-w-[220px] shrink-0 scroll-mx-0.5 cursor-pointer items-center gap-2 rounded-tab px-3 text-body font-medium focus-visible:outline-2 focus-visible:outline-accent ${selected ? 'bg-content text-text-1 shadow-[0_0_0_1px_var(--color-line-strong)]' : 'text-text-2 hover:bg-hover'}`}
              >
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 shrink-0 rounded-full ${dotColors[index % dotColors.length]}`}
                />
                <span className="truncate">{workspace.name}</span>
              </button>
            );
          })}
        </div>
        {onNewWorkspace && (
          <button
            type="button"
            aria-label="New workspace"
            onClick={onNewWorkspace}
            className="flex h-[30px] w-[30px] shrink-0 cursor-pointer items-center justify-center rounded-ctl text-text-2 hover:bg-hover focus-visible:outline-2 focus-visible:outline-accent"
          >
            <Plus className="h-4 w-4" />
          </button>
        )}
      </div>
    </header>
  );
}
