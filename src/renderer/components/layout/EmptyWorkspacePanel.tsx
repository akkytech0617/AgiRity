import { Play, Plus } from 'lucide-react';

export function EmptyWorkspacePanel({ onNew }: Readonly<{ onNew: () => void }>) {
  return (
    <div className="centered-state">
      <div className="grid size-14 place-items-center rounded-tile bg-linear-to-br from-accent to-blue-700 text-on-accent shadow-launch">
        <Play size={18} fill="currentColor" />
      </div>
      <h1>No Workspaces Yet</h1>
      <p className="max-w-[340px]">
        Group your apps, URLs, and folders into a workspace to launch everything in one click.
      </p>
      <button type="button" className="primary-action mt-4" onClick={onNew}>
        <Plus size={16} />
        New Workspace
      </button>
    </div>
  );
}
