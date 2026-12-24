/* eslint-disable security/detect-object-injection */

import { type FormEvent, useRef, useState } from 'react';
import { Workspace, WorkspaceItem } from '../../shared/types';
import { AddItemModal } from './AddItemModal';
import { ItemEditor } from './ItemEditor';

interface WorkspaceEditorProps {
  workspace?: Workspace;
  onSave: (workspace: Workspace) => void;
  onCancel: () => void;
}

/**
 * Unified Workspace Editor component for creating new workspaces or editing existing ones.
 * Handles form validation, item management, and workspace CRUD operations.
 */
export function WorkspaceEditor({ workspace, onSave, onCancel }: Readonly<WorkspaceEditorProps>) {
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
  const [showAddModal, setShowAddModal] = useState(false);
  const addButton = useRef<HTMLButtonElement>(null);

  const closeModal = () => {
    setShowAddModal(false);
    requestAnimationFrame(() => addButton.current?.focus());
  };

  const handleAddItem = (item: WorkspaceItem) => {
    setRows([...rows, { key: crypto.randomUUID(), item }]);
    closeModal();
  };

  const moveItem = (index: number, target: number) => {
    const next = [...rows];
    [next[index], next[target]] = [next[target], next[index]];
    setRows(next);
  };

  const handleSave = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!name.trim()) return;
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
        inert={showAddModal}
        aria-hidden={showAddModal || undefined}
      >
        <div className="page-heading">
          <div className="min-w-0 flex-1 basis-[200px]">
            <h1>{isEditMode ? 'Edit Workspace' : 'Create New Workspace'}</h1>
            <p>Choose the tools to open and their launch order.</p>
          </div>
          <div className="flex gap-2">
            <button type="button" className="secondary-action" onClick={onCancel}>
              Cancel
            </button>
            <button type="submit" disabled={!name.trim()} className="primary-action">
              {isEditMode ? 'Save Changes' : 'Create Workspace'}
            </button>
          </div>
        </div>
        <div className="mx-7 mt-2 space-y-4 text-body">
          <label className="block">
            Workspace Name
            <input
              required
              className="editor-field mt-1"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g., Morning Routine, Client Project"
              autoFocus={!isEditMode}
            />
          </label>
          <label className="block">
            Description
            <textarea
              rows={2}
              className="editor-field mt-1 resize-y"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="What is this workspace for?"
            />
          </label>
          <div className="flex items-center justify-between border-t border-line pt-4">
            <h2 className="font-semibold">
              Workspace Items <span className="ml-1 font-normal text-text-2">{rows.length}</span>
            </h2>
            <button
              ref={addButton}
              type="button"
              className="secondary-action bg-hover"
              onClick={() => setShowAddModal(true)}
            >
              Add Item
            </button>
          </div>
          {rows.length === 0 ? (
            <p className="text-sub text-text-2">No items yet</p>
          ) : (
            <div className="space-y-1 pb-5">
              {rows.map(({ key, item }, index) => (
                <ItemEditor
                  key={key}
                  item={item}
                  index={index}
                  totalItems={rows.length}
                  onUpdate={(updated) =>
                    setRows(rows.map((row) => (row.key === key ? { ...row, item: updated } : row)))
                  }
                  onDelete={() => setRows(rows.filter((row) => row.key !== key))}
                  onMoveUp={() => moveItem(index, index - 1)}
                  onMoveDown={() => moveItem(index, index + 1)}
                />
              ))}
            </div>
          )}
        </div>
      </form>
      {showAddModal && (
        <AddItemModal
          onAdd={handleAddItem}
          onClose={closeModal}
          existingItemNames={rows.map((row) => row.item.name)}
        />
      )}
    </>
  );
}
