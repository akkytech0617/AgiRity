import { ChevronDown, ChevronUp, Pencil, Trash2 } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import { WorkspaceItem } from '../../shared/types';

interface ItemEditorProps {
  item: WorkspaceItem;
  index: number;
  totalItems: number;
  onUpdate: (item: WorkspaceItem) => void;
  onDelete: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
}

export function ItemEditor({
  item,
  index,
  totalItems,
  onUpdate,
  onDelete,
  onMoveUp,
  onMoveDown,
}: Readonly<ItemEditorProps>) {
  const [isExpanded, setIsExpanded] = useState(false);

  const baseId = useId();
  const nameId = `${baseId}-name`;
  const categoryId = `${baseId}-category`;
  const pathId = `${baseId}-path`;
  const urlsId = `${baseId}-urls`;
  const waitTimeId = `${baseId}-wait-time`;

  const editButton = useRef<HTMLButtonElement>(null);
  const typeLabel =
    item.type === 'app' ? 'Application' : item.type === 'browser' ? 'Browser' : 'Folder';

  const handleFieldChange = (
    field: keyof WorkspaceItem,
    value: string | number | string[] | undefined
  ) => {
    onUpdate({ ...item, [field]: value });
  };

  return (
    <div
      className="group rounded-ctl hover:bg-hover focus-within:bg-hover"
      role="group"
      aria-label={item.name}
    >
      <div className="flex h-9 items-center gap-3 px-2">
        <span className="w-4 shrink-0 text-right text-sub tabular-nums text-text-2">
          {index + 1}
        </span>
        <span className="max-w-[35%] truncate font-medium">{item.name}</span>
        <span className="min-w-0 flex-1 truncate text-sub text-text-2">
          {[
            typeLabel,
            item.category,
            item.path,
            item.urls && `${item.urls.length} URL(s)`,
            item.waitTime != null && `${item.waitTime}s`,
          ]
            .filter(Boolean)
            .join(' · ')}
        </span>
        <div className="flex shrink-0 items-center opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:opacity-100 [&_button]:rounded-ctl [&_button]:p-1.5 [&_button]:text-text-2 [&_button:hover]:bg-hover [&_button:focus-visible]:outline-2 [&_button:focus-visible]:outline-accent [&_button:disabled]:opacity-30">
          <button
            type="button"
            aria-label={`Move ${item.name} up`}
            onClick={onMoveUp}
            disabled={index === 0}
          >
            <ChevronUp className="size-4" />
          </button>
          <button
            type="button"
            aria-label={`Move ${item.name} down`}
            onClick={onMoveDown}
            disabled={index === totalItems - 1}
          >
            <ChevronDown className="size-4" />
          </button>
          <button
            ref={editButton}
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            aria-expanded={isExpanded}
            title="Edit"
          >
            <Pencil className="size-4" />
          </button>
          <button type="button" onClick={onDelete} title="Delete">
            <Trash2 className="size-4 hover:text-danger" />
          </button>
        </div>
      </div>

      {/* Expanded Edit View */}
      {isExpanded && (
        <div
          className="px-4 pb-4 pt-2 space-y-3"
          onKeyDown={(event) => {
            // Item fields live inside the workspace form; Enter here must not save the workspace.
            if (event.key === 'Enter' && event.target instanceof HTMLInputElement) {
              event.preventDefault();
            }
          }}
        >
          {/* Name */}
          <div>
            <label htmlFor={nameId} className="block text-sub font-medium text-text-2 mb-1">
              Name
            </label>
            <input
              id={nameId}
              type="text"
              value={item.name}
              onChange={(e) => {
                handleFieldChange('name', e.target.value);
              }}
              className="editor-field"
            />
          </div>

          {/* Category */}
          <div>
            <label htmlFor={categoryId} className="block text-sub font-medium text-text-2 mb-1">
              Category
            </label>
            <input
              id={categoryId}
              type="text"
              value={item.category ?? ''}
              onChange={(e) => {
                handleFieldChange('category', e.target.value || undefined);
              }}
              placeholder="e.g., development"
              className="editor-field"
            />
          </div>

          {/* Path (for app/folder) */}
          {(item.type === 'app' || item.type === 'folder') && (
            <div>
              <label htmlFor={pathId} className="block text-sub font-medium text-text-2 mb-1">
                {item.type === 'app' ? 'Application Path' : 'Folder Path'}
              </label>
              <input
                id={pathId}
                type="text"
                value={item.path ?? ''}
                onChange={(e) => {
                  handleFieldChange('path', e.target.value);
                }}
                className="editor-field font-mono"
              />
            </div>
          )}

          {/* URLs (for browser) */}
          {item.type === 'browser' && (
            <div>
              <label htmlFor={urlsId} className="block text-sub font-medium text-text-2 mb-1">
                URLs (one per line)
              </label>
              <textarea
                id={urlsId}
                value={item.urls?.join('\n') ?? ''}
                onChange={(e) => {
                  handleFieldChange('urls', e.target.value.split('\n').filter(Boolean));
                }}
                rows={3}
                className="editor-field font-mono resize-none"
              />
            </div>
          )}

          {/* Launch Settings */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor={waitTimeId} className="block text-sub font-medium text-text-2 mb-1">
                Wait Time (seconds)
              </label>
              <input
                id={waitTimeId}
                type="number"
                min={0}
                value={item.waitTime ?? ''}
                onChange={(e) => {
                  handleFieldChange(
                    'waitTime',
                    e.target.value ? Number(e.target.value) : undefined
                  );
                }}
                placeholder="0"
                className="editor-field"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                setIsExpanded(false);
                editButton.current?.focus();
              }}
              className="secondary-action"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
