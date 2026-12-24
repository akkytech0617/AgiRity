import { useCallback, useEffect, useRef, useState } from 'react';
import { getPresetItemNames, selectItemsToLaunch } from '@/shared/lib/workspace-utils';
import { Workspace, WorkspaceItem } from '../shared/types';
import { launcherApi } from './api';
import { AppShell } from './components/layout/AppShell';
import { EmptyWorkspacePanel } from './components/layout/EmptyWorkspacePanel';
import { MainPanel } from './components/layout/MainPanel';
import { Settings as SettingsView } from './components/Settings';
import { OPENED_FEEDBACK_MS } from './components/workspace/LaunchItemCard';
import { WorkspaceEditor } from './components/WorkspaceEditor';
import { workspaceDataSource } from './data/workspaceDataSource';
import { log } from './lib/logger';
import {
  getRendererPerfTracker,
  initRendererPerfTracker,
  printRendererPerfReport,
} from './lib/perf';

type View = 'workspace' | 'create' | 'edit' | 'settings';

type ItemLaunch =
  | { status: 'opening' }
  | { status: 'opened'; timer: ReturnType<typeof setTimeout> };
type ItemLaunches = ReadonlyMap<Workspace, ReadonlyMap<WorkspaceItem, ItemLaunch>>;

const rendererPerf = initRendererPerfTracker();

function App() {
  const [activeView, setActiveView] = useState<View>('workspace');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isLaunching, setIsLaunching] = useState(false);
  const [itemLaunches, setItemLaunches] = useState<ItemLaunches>(new Map());
  const itemLaunchesRef = useRef<ItemLaunches>(new Map());
  const [selectedPreset, setSelectedPreset] = useState<string | null>(null);
  const perfReported = useRef(false);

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

  const selectedWorkspace =
    workspaces.find((workspace) => workspace.id === selectedId) ?? workspaces[0] ?? null;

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
      setSelectedId(workspace.id);
      setActiveView('workspace');
      setError(null);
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

  const handleNew = () => setActiveView('create');
  const showWorkspace = () => setActiveView('workspace');

  const handleSelectWorkspace = (id: string) => {
    setSelectedPreset(null);
    setSelectedId(id);
    showWorkspace();
  };

  const renderMainContent = () => {
    if (loading)
      return (
        <p role="status" className="px-7 pt-5 text-body text-text-2">
          Loading workspaces…
        </p>
      );
    if (activeView === 'settings') return <SettingsView onDone={showWorkspace} />;
    if (activeView === 'create' || activeView === 'edit') {
      return (
        <WorkspaceEditor
          key={activeView}
          workspace={activeView === 'edit' ? (selectedWorkspace ?? undefined) : undefined}
          onSave={(workspace) => void handleSaveWorkspace(workspace)}
          onCancel={showWorkspace}
        />
      );
    }
    if (error !== null) {
      return (
        <div className="page-heading" role="alert">
          <div className="min-w-0 flex-1">
            <h1>Failed to Load Workspaces</h1>
            <p className="break-words">{error}</p>
          </div>
          <button type="button" className="primary-action" onClick={() => void loadWorkspaces()}>
            Retry
          </button>
        </div>
      );
    }
    if (!selectedWorkspace) return <EmptyWorkspacePanel onNew={handleNew} />;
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
  };

  return (
    <AppShell
      workspaces={workspaces}
      activeWorkspace={selectedWorkspace}
      onSelectWorkspace={handleSelectWorkspace}
      onNewWorkspace={handleNew}
      onEditWorkspace={selectedWorkspace ? () => setActiveView('edit') : undefined}
      onOpenSettings={() => setActiveView('settings')}
    >
      {renderMainContent()}
    </AppShell>
  );
}

export default App;
