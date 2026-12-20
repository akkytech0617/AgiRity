import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import type { Workspace } from '@/shared/types';
import { SideDrawer } from './SideDrawer';
import { WorkspaceTabs } from './WorkspaceTabs';

interface AppShellProps {
  children: ReactNode;
  workspaces: Workspace[];
  activeWorkspace: Workspace | null;
  onSelectWorkspace: (id: string) => void;
  onNewWorkspace: () => void;
  onLaunch: () => void;
  isLaunching: boolean;
  onEditWorkspace: (() => void) | undefined;
  onOpenSettings: () => void;
}

function isSidebarShortcut(event: KeyboardEvent, isMac: boolean): boolean {
  const target = event.target;
  if (
    target instanceof Element &&
    (target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])') ||
      (target instanceof HTMLElement && target.isContentEditable))
  )
    return false;
  return (
    event.key.toLowerCase() === 'b' &&
    !event.altKey &&
    !event.shiftKey &&
    (isMac ? event.metaKey && !event.ctrlKey : event.ctrlKey && !event.metaKey)
  );
}

export function AppShell({
  children,
  workspaces,
  activeWorkspace,
  onSelectWorkspace,
  onNewWorkspace,
  onLaunch,
  isLaunching,
  onEditWorkspace,
  onOpenSettings,
}: Readonly<AppShellProps>) {
  const [open, setOpen] = useState(false);
  const previousFocus = useRef<HTMLElement | null>(null);
  const restoreFocus = useRef(false);
  const isMac = /Mac|iPhone|iPad/.test(navigator.platform);

  const close = useCallback(() => {
    restoreFocus.current = true;
    setOpen(false);
  }, []);
  const closeForNavigation = useCallback(() => {
    restoreFocus.current = false;
    previousFocus.current = null;
    setOpen(false);
  }, []);
  const show = useCallback(() => {
    previousFocus.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setOpen(true);
  }, []);
  const toggle = useCallback(() => {
    if (open) close();
    else show();
  }, [open, close, show]);

  useEffect(() => {
    if (open) {
      document.querySelector<HTMLButtonElement>('#side-drawer button')?.focus();
    } else if (restoreFocus.current) {
      previousFocus.current?.focus();
      previousFocus.current = null;
      restoreFocus.current = false;
    }
  }, [open]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.isComposing || event.keyCode === 229 || event.repeat) return;
      if (document.querySelector('[role="dialog"]:not([aria-hidden="true"]), dialog[open]')) return;
      if (open && event.key === 'Escape') {
        event.preventDefault();
        close();
        return;
      }
      if (open && event.key === 'Tab') {
        const buttons = Array.from(
          document.querySelectorAll<HTMLButtonElement>('#side-drawer button:not(:disabled)')
        );
        const first = buttons[0];
        const last = buttons[buttons.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
        return;
      }
      if (isSidebarShortcut(event, isMac)) {
        event.preventDefault();
        toggle();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, close, toggle, isMac]);

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-content text-text-1">
      <WorkspaceTabs
        workspaces={workspaces}
        activeWorkspace={activeWorkspace}
        onSelectWorkspace={(id) => {
          if (open) closeForNavigation();
          onSelectWorkspace(id);
        }}
        onNewWorkspace={() => {
          if (open) closeForNavigation();
          onNewWorkspace();
        }}
        onLaunch={onLaunch}
        isLaunching={isLaunching}
        sidebarOpen={open}
        onToggleSidebar={toggle}
      />
      <div className="relative flex min-h-0 flex-1">
        <main className="flex min-h-0 flex-1 flex-col bg-content" inert={open} aria-hidden={open}>
          <div className="flex-1 overflow-y-auto">
            <div className="min-h-full" data-testid="app-root">
              {children}
            </div>
          </div>
        </main>
        {open && (
          <div aria-hidden="true" className="absolute inset-0 z-10 bg-scrim" onClick={close} />
        )}
        <SideDrawer
          open={open}
          isMac={isMac}
          onClose={close}
          onEditWorkspace={
            onEditWorkspace
              ? () => {
                  close();
                  onEditWorkspace();
                }
              : undefined
          }
          onOpenSettings={() => {
            close();
            onOpenSettings();
          }}
        />
      </div>
    </div>
  );
}
