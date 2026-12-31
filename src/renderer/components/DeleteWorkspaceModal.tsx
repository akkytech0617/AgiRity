import { TriangleAlert } from 'lucide-react';
import { type KeyboardEvent, useId, useLayoutEffect, useRef, useState } from 'react';
import type { Workspace } from '../../shared/types';

interface DeleteWorkspaceModalProps {
  workspace: Workspace;
  onConfirm: () => Promise<void>;
  onCancel: () => void;
}

export function DeleteWorkspaceModal({
  workspace,
  onConfirm,
  onCancel,
}: Readonly<DeleteWorkspaceModalProps>) {
  const dialog = useRef<HTMLDialogElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const confirm = useRef<HTMLButtonElement>(null);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const titleId = useId();
  const descriptionId = useId();
  const count = workspace.items.length;

  useLayoutEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  useLayoutEffect(() => {
    // Neither button can hold focus while the request is pending.
    if (deleting) panel.current?.focus();
    else cancel.current?.focus();
  }, [deleting]);

  const handleDelete = async () => {
    if (deleting) return;
    setDeleting(true);
    setError(null);
    try {
      await onConfirm();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
      setDeleting(false);
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDialogElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      if (!deleting) onCancel();
    } else if (event.key === 'Tab') {
      event.preventDefault();
      if (deleting) return;
      if (event.target === cancel.current) confirm.current?.focus();
      else cancel.current?.focus();
    }
  };

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      aria-modal="true"
      onKeyDown={handleKeyDown}
      onMouseDown={(event) => {
        if (deleting) event.preventDefault();
      }}
      onCancel={(event) => {
        event.preventDefault();
        if (!deleting) onCancel();
      }}
      onClick={(event) => {
        if (!deleting && event.target === event.currentTarget) onCancel();
      }}
      className="m-auto w-full max-w-[min(420px,calc(100vw-2rem))] max-h-[calc(100dvh-2rem)] rounded-window bg-transparent text-body text-text-1 shadow-drawer outline-none backdrop:bg-scrim"
    >
      <div
        ref={panel}
        tabIndex={-1}
        className="rounded-window border border-line-strong bg-content p-5 outline-none"
      >
        <div className="flex gap-3">
          <div className="flex size-[34px] shrink-0 items-center justify-center rounded-action bg-danger/10 text-danger">
            <TriangleAlert size={17} aria-hidden="true" />
          </div>
          <div className="min-w-0 wrap-anywhere">
            <h2 id={titleId} className="text-tile font-semibold">
              Delete "{workspace.name}"?
            </h2>
            <p id={descriptionId} className="mt-1.5 leading-5 text-text-2">
              This removes the workspace and its {count} {count === 1 ? 'tool' : 'tools'} from
              AgiRity. Your apps and files are not affected. This can't be undone.
            </p>
          </div>
        </div>
        {error !== null && (
          <p
            role="alert"
            className="mt-3 wrap-anywhere rounded-ctl border border-danger/40 bg-danger/10 px-3 py-2 text-sub text-danger"
          >
            Failed to delete workspace: {error}
          </p>
        )}
        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <button
            ref={cancel}
            type="button"
            className="secondary-action disabled:opacity-50"
            disabled={deleting}
            onClick={onCancel}
          >
            Cancel
          </button>
          <button
            ref={confirm}
            type="button"
            className="primary-action bg-danger shadow-none enabled:hover:bg-danger/90"
            disabled={deleting}
            onClick={() => void handleDelete()}
          >
            {deleting ? 'Deleting…' : 'Delete Workspace'}
          </button>
        </div>
      </div>
    </dialog>
  );
}
