interface EmptyWorkspacePanelProps {
  onNew: () => void;
}

export function EmptyWorkspacePanel({ onNew }: Readonly<EmptyWorkspacePanelProps>) {
  return (
    <div className="page-heading">
      <div className="min-w-0 flex-1 basis-[200px]">
        <h1>No Workspaces</h1>
        <p>Create a workspace to open apps, URLs, and folders together.</p>
      </div>
      <button type="button" onClick={onNew} className="primary-action">
        New Workspace
      </button>
    </div>
  );
}
