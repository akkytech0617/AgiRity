/* eslint-disable security/detect-object-injection */

import { Plus, Trash2 } from 'lucide-react';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import { Workspace, WorkspaceItem } from '../../shared/types';
import { AddItemModal } from './AddItemModal';
import { DeleteWorkspaceModal } from './DeleteWorkspaceModal';
import { ItemEditor } from './ItemEditor';

interface WorkspaceEditorProps {
  workspace?: Workspace;
  isSaving?: boolean;
  onSave: (workspace: Workspace) => void;
  onDelete?: (workspace: Workspace) => Promise<void>;
  onCancel: () => void;
}

type EditorModal =
  | { kind: 'tool'; key?: string; trigger: HTMLButtonElement }
  | { kind: 'delete'; trigger: HTMLButtonElement };

/**
 * Unified Workspace Editor component for creating new workspaces or editing existing ones.
 * Handles form validation, item management, and workspace CRUD operations.
 */
export function WorkspaceEditor({
  workspace,
  isSaving,
  onSave,
  onDelete,
  onCancel,
}: Readonly<WorkspaceEditorProps>) {
  const isEditMode = workspace != null;

  const [draft] = useState<Workspace>(
    () =>
      workspace ?? {
        id: crypto.randomUUID(),
        name: '',
        items: [],
        presets: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }
  );
  const [name, setName] = useState(draft.name);
  const [description, setDescription] = useState(draft.description ?? '');
  // Keep row identity stable while renaming or moving tools.
  const [rows, setRows] = useState(() =>
    draft.items.map((item) => ({ key: crypto.randomUUID(), item }))
  );
  const [modal, setModal] = useState<EditorModal | null>(null);
  const [removals, setRemovals] = useState<
    { row: (typeof rows)[number]; index: number; expires: number }[]
  >([]);
  const removed = removals.at(-1);
  const addTool = useRef<HTMLButtonElement>(null);
  const undo = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (removed) undo.current?.focus();
  }, [removed]);
  useEffect(() => {
    const oldest = removals.at(0);
    if (!oldest) return;
    const timeout = setTimeout(
      () => {
        const now = Date.now();
        setRemovals((current) => current.filter((entry) => entry.expires > now));
      },
      Math.max(0, oldest.expires - Date.now())
    );
    return () => clearTimeout(timeout);
  }, [removals]);

  const closeModal = () => {
    setModal(null);
    requestAnimationFrame(() => {
      if (modal?.trigger.isConnected) modal.trigger.focus();
      else addTool.current?.focus();
    });
  };

  const saveItem = (item: WorkspaceItem) => {
    if (modal?.kind === 'tool' && modal.key) {
      setRows(rows.map((row) => (row.key === modal.key ? { ...row, item } : row)));
    } else {
      setRows([...rows, { key: crypto.randomUUID(), item }]);
    }
    closeModal();
  };

  const moveItem = (index: number, target: number) => {
    const next = [...rows];
    [next[index], next[target]] = [next[target], next[index]];
    setRows(next);
  };

  const handleSave = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!name.trim() || isSaving || modal) return;
    onSave({
      ...draft,
      name: name.trim(),
      description: description.trim() || undefined,
      items: rows.map((row) => row.item),
      updatedAt: new Date().toISOString(),
    });
  };

  return (
    <>
      <form
        data-testid="workspace-editor-content"
        onSubmit={handleSave}
        inert={!!modal}
        aria-hidden={!!modal || undefined}
      >
        <div className="page-heading">
          <div className="min-w-0 flex-1 basis-[200px]">
            <h1>{isEditMode ? 'Edit Workspace' : 'New Workspace'}</h1>
            <p className="truncate">
              {isEditMode
                ? `${name} · ${rows.length} ${rows.length === 1 ? 'tool' : 'tools'}`
                : 'Group apps, URLs, and folders you launch together.'}
            </p>
          </div>
          <div className="flex gap-2">
            <button type="button" className="secondary-action" onClick={onCancel}>
              Cancel
            </button>
            <button
              type="submit"
              disabled={!name.trim() || isSaving || !!modal}
              className="primary-action"
            >
              {isEditMode ? 'Save Changes' : 'Create Workspace'}
            </button>
          </div>
        </div>
        <div className="mx-7 mt-1 pb-6 text-body">
          <h2 className="section-title">Workspace Details</h2>
          <div className="surface grid gap-5 sm:grid-cols-[1fr_1.6fr] px-4 py-3 text-sub text-text-2">
            <label className="block">
              Name
              <input
                required
                aria-label="Workspace Name"
                className="editor-field mt-1"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="e.g., AgiRity Development"
                autoFocus={!isEditMode}
              />
            </label>
            <label className="block">
              Description
              <textarea
                rows={1}
                className="editor-field mt-1 resize-y"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Shown beneath the workspace title"
              />
            </label>
          </div>
          <div className="mt-5 mb-2 flex items-center justify-between">
            <h2 className="section-title mb-0">Tools ({rows.length})</h2>
            <button
              type="button"
              ref={addTool}
              className="secondary-action py-1 px-2 text-sub"
              onClick={(event) => setModal({ kind: 'tool', trigger: event.currentTarget })}
            >
              <Plus size={13} />
              Add Tool
            </button>
          </div>
          <div className="surface divide-y divide-line overflow-hidden">
            {rows.length === 0 && (
              <div className="flex flex-col items-center gap-2 py-7 text-text-2">
                <p>No tools in this workspace yet.</p>
                <button
                  type="button"
                  className="secondary-action"
                  onClick={(event) => setModal({ kind: 'tool', trigger: event.currentTarget })}
                >
                  <Plus size={14} />
                  Add First Tool
                </button>
              </div>
            )}
            {rows.map(({ key, item }, index) => (
              <ItemEditor
                key={key}
                item={item}
                index={index}
                totalItems={rows.length}
                onEdit={(trigger) => setModal({ kind: 'tool', key, trigger })}
                onDelete={() => {
                  setRemovals([
                    ...removals,
                    { row: { key, item }, index, expires: Date.now() + 5000 },
                  ]);
                  setRows(rows.filter((row) => row.key !== key));
                }}
                onMoveUp={() => moveItem(index, index - 1)}
                onMoveDown={() => moveItem(index, index + 1)}
              />
            ))}
          </div>
          {workspace && onDelete && (
            <section className="mt-5">
              <h2 className="section-title text-danger">DANGER ZONE</h2>
              <div className="surface flex flex-wrap items-center justify-between gap-3 border-danger/30 bg-danger/5 px-4 py-3">
                <div className="min-w-0 flex-1 basis-[280px]">
                  <h3 className="font-medium">Delete Workspace</h3>
                  <p className="mt-0.5 text-sub text-text-2">
                    Remove this workspace and its tool list from AgiRity. Your apps and files are
                    not affected.
                  </p>
                </div>
                <button
                  type="button"
                  className="secondary-action gap-2 border-danger/45 bg-danger/10 text-danger enabled:hover:bg-danger/20 disabled:opacity-50"
                  disabled={isSaving}
                  onClick={(event) => setModal({ kind: 'delete', trigger: event.currentTarget })}
                >
                  <Trash2 size={13} aria-hidden="true" />
                  Delete Workspace
                </button>
              </div>
            </section>
          )}
          {removed && (
            <div
              role="status"
              className="fixed bottom-6 left-1/2 -translate-x-1/2 flex max-w-full items-center gap-4 rounded-row border border-line-strong bg-toast px-4 py-2"
            >
              <span className="truncate">Removed "{removed.row.item.name}"</span>
              <button
                type="button"
                ref={undo}
                className="text-accent-hover focus-visible:outline-accent"
                onClick={() => {
                  setRows(rows.toSpliced(removed.index, 0, removed.row));
                  setRemovals(removals.slice(0, -1));
                }}
              >
                Undo
              </button>
            </div>
          )}
        </div>
      </form>
      {modal?.kind === 'tool' && (
        <AddItemModal
          initial={rows.find((row) => row.key === modal.key)?.item}
          onAdd={saveItem}
          onClose={closeModal}
        />
      )}
      {modal?.kind === 'delete' && workspace && onDelete && (
        <DeleteWorkspaceModal
          workspace={workspace}
          onConfirm={() => onDelete(workspace)}
          onCancel={closeModal}
        />
      )}
    </>
  );
}
