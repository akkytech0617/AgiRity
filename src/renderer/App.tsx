import { useCallback, useEffect, useRef, useState } from 'react';
import { getPresetItemNames, selectItemsToLaunch } from '@/shared/lib/workspace-utils';
import { Workspace, WorkspaceItem } from '../shared/types';
import { launcherApi } from './api';
import { AppShell } from './components/layout/AppShell';
import { EmptyWorkspacePanel } from './components/layout/EmptyWorkspacePanel';
import { MainPanel } from './components/layout/MainPanel';
import { MCPServers } from './components/MCPServers';
import { Settings as SettingsView } from './components/Settings';
import { ToolsRegistry } from './components/ToolsRegistry';
import { OPENED_FEEDBACK_MS } from './components/workspace/LaunchItemCard';
import { WorkspaceEditor } from './components/WorkspaceEditor';
import { WorkspaceList } from './components/WorkspaceList';
import { workspaceDataSource } from './data/workspaceDataSource';
import { log } from './lib/logger';
import {
  getRendererPerfTracker,
  initRendererPerfTracker,
  printRendererPerfReport,
} from './lib/perf';

type View =
  | { type: 'home' }
  | { type: 'workspace'; id: string }
  | { type: 'workspace-editor'; id?: string }
  | { type: 'tools' }
  | { type: 'mcp' }
  | { type: 'settings' };

type ItemLaunch =
  | { status: 'opening' }
  | { status: 'opened'; timer: ReturnType<typeof setTimeout> };
type ItemLaunches = ReadonlyMap<Workspace, ReadonlyMap<WorkspaceItem, ItemLaunch>>;

const rendererPerf = initRendererPerfTracker();

function App() {
  const [activeView, setActiveView] = useState<View>({ type: 'home' });
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isLaunching, setIsLaunching] = useState(false);
  const [itemLaunches, setItemLaunches] = useState<ItemLaunches>(new Map());
  const itemLaunchesRef = useRef<ItemLaunches>(new Map());
  const [selectedPreset, setSelectedPreset] = useState<string | null>(null);
  const perfReported = useRef(false);
  const hasAutoSelected = useRef(false);

  const loadWorkspaces = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      rendererPerf.mark('workspace:load:start');
      const data = await workspaceDataSource.load();
      rendererPerf.mark('workspace:load:end');
      rendererPerf.measure('workspace:load', 'workspace:load:start', 'workspace:load:end');
      setWorkspaces(data);
    } catch (err) {
      log.error('Failed to load workspaces:', err);
      setError(err instanceof Error ? err.message : 'Failed to load workspaces');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    rendererPerf.mark('react:firstRender');
    void loadWorkspaces();
  }, [loadWorkspaces]);

  useEffect(() => {
    return () => {
      for (const launches of itemLaunchesRef.current.values()) {
        for (const launch of launches.values()) {
          if (launch.status === 'opened') clearTimeout(launch.timer);
        }
      }
      itemLaunchesRef.current = new Map();
    };
  }, []);

  useEffect(() => {
    if (!loading && !perfReported.current) {
      perfReported.current = true;
      rendererPerf.mark('renderer:ready');
      rendererPerf.measure('react:firstRender', 'renderer:start', 'react:firstRender');
      rendererPerf.measure('renderer:startup', 'renderer:start', 'renderer:ready');
      rendererPerf.memorySnapshot('renderer');
      printRendererPerfReport(getRendererPerfTracker().report());
    }
  }, [loading]);

  // Auto-select first workspace on initial load when on home view
  useEffect(() => {
    if (
      !loading &&
      !hasAutoSelected.current &&
      workspaces.length > 0 &&
      activeView.type === 'home'
    ) {
      hasAutoSelected.current = true;
      setActiveView({ type: 'workspace', id: workspaces[0].id });
    }
  }, [loading, workspaces, activeView.type]);

  const selectedWorkspace =
    activeView.type === 'workspace' ||
    (activeView.type === 'workspace-editor' && activeView.id != null)
      ? (workspaces.find((w) => w.id === activeView.id) ?? null)
      : null;

  const handleLaunch = async (id: string, itemNames?: string[]) => {
    const workspace = workspaces.find((w) => w.id === id);
    if (workspace) {
      const itemsToLaunch = selectItemsToLaunch(workspace, itemNames);
      const launches = itemLaunchesRef.current.get(workspace);
      if (itemsToLaunch.some((item) => launches?.get(item)?.status === 'opening')) return;
      setIsLaunching(true);
      log.info(`Launching workspace: ${workspace.name}`);
      try {
        for (const item of itemsToLaunch) {
          await launchItem(item);
        }
      } finally {
        setIsLaunching(false);
      }
    }
  };

  const handleSaveWorkspace = async (workspace: Workspace) => {
    try {
      await workspaceDataSource.save(workspace);
      log.info(`Workspace saved: ${workspace.name}`);

      // Reload workspaces and navigate on success
      const data = await workspaceDataSource.load();
      setWorkspaces(data);
      setSelectedPreset(null);
      setActiveView({ type: 'workspace', id: workspace.id });
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Unknown error';
      log.error('Failed to save workspace', errorMsg);
      alert(`Failed to save workspace: ${errorMsg}`);
    }
  };

  const launchItem = async (item: WorkspaceItem) => {
    log.info(`Launching: ${item.name}`);
    try {
      const result = await launcherApi.launchItem(item);
      if (!result.success) {
        log.error(`Launch failed: ${item.name}`, result.error);
      }
      return result.success;
    } catch (error) {
      log.error(`IPC error: ${item.name}`, error);
      return false;
    }
  };

  const updateItemLaunch = (workspace: Workspace, item: WorkspaceItem, launch?: ItemLaunch) => {
    const next = new Map(itemLaunchesRef.current);
    const launches = new Map(next.get(workspace));
    if (launch) {
      launches.set(item, launch);
    } else {
      launches.delete(item);
    }
    if (launches.size > 0) next.set(workspace, launches);
    else next.delete(workspace);
    itemLaunchesRef.current = next;
    setItemLaunches(next);
  };

  const launchSingleItem = async (workspace: Workspace, item: WorkspaceItem) => {
    const previous = itemLaunchesRef.current.get(workspace)?.get(item);
    if (previous?.status === 'opening') return false;
    if (previous?.status === 'opened') clearTimeout(previous.timer);
    const opening: ItemLaunch = { status: 'opening' };
    updateItemLaunch(workspace, item, opening);

    const success = await launchItem(item);
    if (itemLaunchesRef.current.get(workspace)?.get(item) !== opening) return success;
    if (success) {
      const timer = setTimeout(() => updateItemLaunch(workspace, item), OPENED_FEEDBACK_MS);
      updateItemLaunch(workspace, item, { status: 'opened', timer });
    } else {
      updateItemLaunch(workspace, item);
    }
    return success;
  };

  const handleNew = () => {
    setSelectedPreset(null);
    setActiveView({ type: 'workspace-editor' });
  };

  const handleSelectWorkspace = (id: string) => {
    setSelectedPreset(null);
    setActiveView({ type: 'workspace', id });
  };

  const renderWorkspaceList = () => {
    if (workspaces.length === 0 && error === null) {
      return <EmptyWorkspacePanel onNew={handleNew} />;
    }
    return (
      <WorkspaceList
        workspaces={workspaces}
        error={error}
        onRetry={() => void loadWorkspaces()}
        onLaunchWorkspace={(workspace) => void handleLaunch(workspace.id)}
      />
    );
  };

  const renderMainContent = () => {
    if (loading) {
      return <div className="p-8 text-center text-text-2">Loading...</div>;
    }

    if (
      workspaces.length === 0 &&
      (activeView.type === 'home' || activeView.type === 'workspace')
    ) {
      return renderWorkspaceList();
    }

    switch (activeView.type) {
      case 'home':
        return renderWorkspaceList();
      case 'workspace':
        if (!selectedWorkspace) {
          return <div className="p-8 text-center text-text-2">Workspace not found</div>;
        }
        return (
          <MainPanel
            key={selectedWorkspace.id}
            workspace={selectedWorkspace}
            selectedPreset={selectedPreset}
            onSelectPreset={setSelectedPreset}
            onLaunchItem={(item) => launchSingleItem(selectedWorkspace, item)}
            getItemLaunchStatus={(item) =>
              itemLaunches.get(selectedWorkspace)?.get(item)?.status ?? 'idle'
            }
            onLaunch={() => {
              void handleLaunch(
                selectedWorkspace.id,
                getPresetItemNames(selectedWorkspace, selectedPreset)
              );
            }}
            isLaunching={isLaunching}
          />
        );
      case 'tools':
        return <ToolsRegistry />;
      case 'mcp':
        return <MCPServers />;
      case 'settings':
        return <SettingsView />;
      case 'workspace-editor':
        return (
          <WorkspaceEditor
            key={activeView.id === undefined ? 'new' : `edit:${activeView.id}`}
            workspace={activeView.id != null ? (selectedWorkspace ?? undefined) : undefined}
            onSave={(workspace) => void handleSaveWorkspace(workspace)}
            onCancel={() => {
              if (activeView.id != null) {
                setActiveView({ type: 'workspace', id: activeView.id });
              } else {
                setActiveView({ type: 'home' });
              }
            }}
          />
        );
      default:
        return <div className="p-8 text-center text-text-2">View not found</div>;
    }
  };

  return (
    <AppShell
      workspaces={workspaces}
      activeWorkspace={selectedWorkspace}
      onSelectWorkspace={handleSelectWorkspace}
      onNewWorkspace={handleNew}
      onEditWorkspace={
        selectedWorkspace
          ? () => setActiveView({ type: 'workspace-editor', id: selectedWorkspace.id })
          : undefined
      }
      onOpenSettings={() => {
        setActiveView({ type: 'settings' });
      }}
    >
      {renderMainContent()}
    </AppShell>
  );
}

export default App;
