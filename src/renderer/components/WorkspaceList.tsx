import { AlertCircle, Code, Folder, Globe, Monitor, Play, RotateCcw } from 'lucide-react';
import { Workspace, WorkspaceItem } from '../../shared/types';
import { cn } from '../utils';

interface WorkspaceListProps {
  workspaces: Workspace[];
  loading?: boolean;
  error?: string | null;
  onLaunchWorkspace: (workspace: Workspace) => void;
  onRetry?: () => void;
}

export function WorkspaceList({
  workspaces,
  loading = false,
  error = null,
  onLaunchWorkspace,
  onRetry,
}: Readonly<WorkspaceListProps>) {
  const getItemIcon = (type: WorkspaceItem['type']) => {
    switch (type) {
      case 'app':
        return <Monitor className="w-4 h-4 text-accent" />;
      case 'browser':
        return <Globe className="w-4 h-4 text-ok" />;
      case 'folder':
        return <Folder className="w-4 h-4 text-warn" />;
      default:
        return <Code className="w-4 h-4 text-text-2" />;
    }
  };

  // Loading State
  if (loading) {
    return (
      <output
        className="flex-1 flex items-center justify-center bg-content"
        role="status"
        aria-live="polite"
      >
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-accent border-t-transparent rounded-full animate-spin" />
          <p className="text-body text-text-2">Loading workspaces...</p>
        </div>
      </output>
    );
  }

  // Error State
  if (error !== null && error !== '') {
    return (
      <div className="flex-1 flex items-center justify-center bg-content">
        <div className="flex flex-col items-center gap-4 text-center max-w-md px-8">
          <div className="p-3 bg-danger/10 rounded-full">
            <AlertCircle className="w-8 h-8 text-danger" />
          </div>
          <div>
            <h2 className="text-lg font-sans font-bold text-text-1 mb-2">
              Failed to Load Workspaces
            </h2>
            <p className="text-body text-text-2">{error}</p>
          </div>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="flex items-center gap-2 px-4 py-2 bg-accent hover:bg-accent-hover text-chrome rounded-ctl text-body font-medium transition-colors shadow-sm"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Retry</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  // Empty State
  if (workspaces.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center bg-content">
        <div className="flex flex-col items-center gap-4 text-center px-8">
          <div className="p-3 bg-elevated rounded-full">
            <Folder className="w-8 h-8 text-text-2" />
          </div>
          <div>
            <h2 className="text-lg font-sans font-bold text-text-1 mb-2">No Workspaces Found</h2>
            <p className="text-body text-text-2">Create your first workspace to get started</p>
          </div>
        </div>
      </div>
    );
  }

  // Main Content - Workspace Cards Grid
  return (
    <div className="flex-1 overflow-y-auto bg-content">
      <div className="p-8 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {workspaces.map((workspace) => (
            <div
              key={workspace.id}
              className="bg-elevated rounded-tile border border-line shadow-sm hover:shadow-md transition-all duration-200 flex flex-col overflow-hidden"
            >
              {/* Card Header */}
              <div className="p-5 border-b border-line bg-content flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <h3 className="font-sans font-bold text-lg text-text-1 mb-1 truncate">
                    {workspace.name}
                  </h3>
                  <p
                    className={cn(
                      'text-sub line-clamp-1',
                      workspace.description !== undefined ? 'text-text-2' : 'text-text-2 italic'
                    )}
                  >
                    {workspace.description ?? 'No description'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onLaunchWorkspace(workspace);
                  }}
                  className="p-2 bg-accent hover:bg-accent-hover text-chrome rounded-ctl transition-colors shadow-sm shrink-0"
                  title="Launch Workspace"
                  aria-label={`Launch workspace ${workspace.name}`}
                >
                  <Play className="w-4 h-4 fill-current" />
                </button>
              </div>

              {/* Workspace Items Preview */}
              <div className="p-4 flex-1 bg-elevated">
                <h4 className="text-sub font-semibold text-text-2 uppercase tracking-wider mb-3">
                  Items ({workspace.items.length})
                </h4>
                <div className="space-y-2">
                  {workspace.items.slice(0, 6).map((item, index) => (
                    <div
                      key={`${item.type}-${item.name}-${index}`}
                      className="flex items-center gap-3 p-2 hover:bg-hover rounded-row transition-colors"
                    >
                      <div className="p-1.5 bg-content rounded-ctl border border-line shrink-0">
                        {getItemIcon(item.type)}
                      </div>
                      <span className="text-body text-text-1 font-medium truncate">
                        {item.name}
                      </span>
                    </div>
                  ))}
                  {workspace.items.length > 6 && (
                    <div className="text-center pt-1">
                      <span className="text-sub text-text-2">
                        + {workspace.items.length - 6} more items
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Card Footer - Tags */}
              {workspace.tags && workspace.tags.length > 0 && (
                <div className="px-4 py-3 bg-content border-t border-line">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {workspace.tags.slice(0, 3).map((tag) => (
                      <span
                        key={tag}
                        className="inline-block px-2 py-0.5 bg-selected text-accent text-label font-medium rounded-full border border-accent"
                      >
                        {tag}
                      </span>
                    ))}
                    {workspace.tags.length > 3 && (
                      <span className="text-label text-text-2 font-medium">
                        +{workspace.tags.length - 3}
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
