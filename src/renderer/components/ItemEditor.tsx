import { ArrowDown, ArrowUp, Pencil, Trash2 } from 'lucide-react';
import type { WorkspaceItem } from '../../shared/types';
import { ItemIcon, getItemDetail } from './workspace/LaunchItemCard';

interface ItemEditorProps {
  item: WorkspaceItem;
  index: number;
  totalItems: number;
  onEdit: (button: HTMLButtonElement) => void;
  onDelete: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
}

export function ItemEditor({
  item,
  index,
  totalItems,
  onEdit,
  onDelete,
  onMoveUp,
  onMoveDown,
}: Readonly<ItemEditorProps>) {
  const detail = getItemDetail(item);
  const typeLabel = { app: 'App', browser: 'URL', folder: 'Folder' };
  return (
    <div className="group flex items-center gap-3 px-3.5 py-2 hover:bg-hover focus-within:bg-hover">
      <ItemIcon item={item} compact />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className="truncate font-medium" title={item.name}>
            {item.name}
          </span>
          <span className="badge shrink-0">{typeLabel[item.type]}</span>
          {!!item.waitTime && (
            <span className="badge shrink-0 bg-warn/10 text-warn">{item.waitTime}s wait</span>
          )}
          {item.dependsOn && (
            <span className="badge truncate" title={item.dependsOn}>
              after {item.dependsOn}
            </span>
          )}
          {item.category && (
            <span className="truncate text-label text-text-2">{item.category}</span>
          )}
        </div>
        <p className="truncate text-label font-mono text-text-2" title={detail}>
          {detail}
        </p>
      </div>
      <div className="flex gap-1 text-text-2 [@media(hover:hover)]:opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 [&_button]:rounded-ctl [&_button]:p-2 [&_button:hover]:bg-hover [&_button:focus-visible]:outline-accent [&_button:disabled]:opacity-30">
        <button
          type="button"
          aria-label={`Move ${item.name} up`}
          title="Move up"
          disabled={index === 0}
          onClick={onMoveUp}
        >
          <ArrowUp size={14} />
        </button>
        <button
          type="button"
          aria-label={`Move ${item.name} down`}
          title="Move down"
          disabled={index === totalItems - 1}
          onClick={onMoveDown}
        >
          <ArrowDown size={14} />
        </button>
        <button
          type="button"
          aria-label="Edit"
          title="Edit tool"
          onClick={(event) => onEdit(event.currentTarget)}
        >
          <Pencil size={14} />
        </button>
        <button
          type="button"
          aria-label="Delete"
          title="Remove tool"
          className="hover:text-danger"
          onClick={onDelete}
        >
          <Trash2 size={14} />
        </button>
      </div>
    </div>
  );
}
