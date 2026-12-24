import { Pencil, Settings, X } from 'lucide-react';

interface SideDrawerProps {
  open: boolean;
  onClose: () => void;
  onEditWorkspace: (() => void) | undefined;
  onOpenSettings: () => void;
  isMac: boolean;
}

export function SideDrawer({
  open,
  onClose,
  onEditWorkspace,
  onOpenSettings,
  isMac,
}: Readonly<SideDrawerProps>) {
  const row =
    'flex h-[34px] w-full items-center gap-3 rounded-ctl px-1.5 text-left text-body text-text-1 hover:bg-hover focus-visible:outline-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-50';

  return (
    <nav
      id="side-drawer"
      aria-label="Sidebar"
      aria-hidden={!open}
      inert={!open}
      className={`absolute inset-y-0 left-0 z-20 w-[308px] max-w-full border-r border-line-strong bg-sidebar p-3 shadow-drawer motion-reduce:transition-none ${
        open
          ? 'visible translate-x-0 [transition:translate_220ms_ease]'
          : 'invisible -translate-x-[102%] [transition:translate_220ms_ease,visibility_0s_linear_220ms]'
      }`}
    >
      <div className="mb-5 flex h-[34px] items-center gap-3 px-1.5">
        <span className="flex-1 text-[14px] font-semibold">AgiRity</span>
        <span className="text-sub text-text-3" aria-hidden="true">
          {isMac ? '⌘B' : 'Ctrl+B'}
        </span>
        <button
          type="button"
          aria-label="Close sidebar"
          onClick={onClose}
          className="rounded-ctl p-1.5 text-text-2 hover:bg-hover focus-visible:outline-2 focus-visible:outline-accent"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="space-y-1">
        <button type="button" className={row} disabled={!onEditWorkspace} onClick={onEditWorkspace}>
          <Pencil className="h-4 w-4" aria-hidden="true" />
          Edit Workspace
        </button>
        <button type="button" className={row} onClick={onOpenSettings}>
          <Settings className="h-4 w-4" aria-hidden="true" />
          Settings
        </button>
      </div>
    </nav>
  );
}
