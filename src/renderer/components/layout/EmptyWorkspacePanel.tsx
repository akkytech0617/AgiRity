import { Plus } from 'lucide-react';

interface EmptyWorkspacePanelProps {
  onNew: () => void;
}

export function EmptyWorkspacePanel({ onNew }: Readonly<EmptyWorkspacePanelProps>) {
  return (
    <div className="flex-1 flex items-center justify-center p-8">
      <div className="w-80 rounded-tile border border-line bg-elevated">
        <div className="flex flex-col items-center gap-4 py-8">
          <div className="w-12 h-12 bg-content rounded-full flex items-center justify-center">
            <Plus className="w-6 h-6 text-text-2" />
          </div>
          <div className="text-center">
            <h2 className="text-tile font-sans text-text-1">No Workspaces</h2>
            <p className="text-body text-text-2 mt-1">Create your first workspace to get started</p>
          </div>
          <button
            type="button"
            onClick={onNew}
            className="flex items-center gap-2 rounded-ctl bg-accent px-4 py-2 text-body text-chrome hover:bg-accent-hover"
          >
            <Plus className="w-4 h-4" />
            New Workspace
          </button>
        </div>
      </div>
    </div>
  );
}
