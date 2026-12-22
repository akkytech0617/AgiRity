import {
  ChevronDown,
  ChevronUp,
  Clock,
  Folder,
  Globe,
  Monitor,
  Pencil,
  Trash2,
} from 'lucide-react';
import { useId, useState } from 'react';
import { WorkspaceItem } from '../../shared/types';

interface ItemEditorProps {
  item: WorkspaceItem;
  index: number;
  totalItems: number;
  existingItemNames: string[];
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

  const getItemIcon = () => {
    switch (item.type) {
      case 'app':
        return <Monitor className="w-4 h-4 text-accent" />;
      case 'browser':
        return <Globe className="w-4 h-4 text-ok" />;
      case 'folder':
        return <Folder className="w-4 h-4 text-warn" />;
    }
  };

  const getTypeLabel = () => {
    switch (item.type) {
      case 'app':
        return 'Application';
      case 'browser':
        return 'Browser';
      case 'folder':
        return 'Folder';
    }
  };

  const handleFieldChange = (
    field: keyof WorkspaceItem,
    value: string | number | string[] | undefined
  ) => {
    onUpdate({ ...item, [field]: value });
  };

  return (
    <div className="bg-elevated border border-line rounded-lg overflow-hidden hover:border-line-strong transition-colors">
      {/* Collapsed View */}
      <div className="flex items-center gap-3 p-3">
        {/* Drag Handle */}
        <div className="flex flex-col gap-0.5">
          <button
            type="button"
            aria-label={`Move ${item.name} up`}
            onClick={onMoveUp}
            disabled={index === 0}
            className="p-0.5 text-text-2 hover:text-text-1 disabled:opacity-30 disabled:cursor-not-allowed"
          >
            <ChevronUp className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label={`Move ${item.name} down`}
            onClick={onMoveDown}
            disabled={index === totalItems - 1}
            className="p-0.5 text-text-2 hover:text-text-1 disabled:opacity-30 disabled:cursor-not-allowed"
          >
            <ChevronDown className="w-4 h-4" />
          </button>
        </div>

        {/* Order Number */}
        <div className="w-6 h-6 rounded-full bg-content text-text-2 text-sub font-bold flex items-center justify-center shrink-0">
          {index + 1}
        </div>

        {/* Icon */}
        <div className="p-1.5 bg-content rounded-ctl border border-line shrink-0">
          {getItemIcon()}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-medium text-text-1 truncate">{item.name}</span>
            <span className="text-sub text-text-2 px-1.5 py-0.5 bg-content rounded-ctl">
              {getTypeLabel()}
            </span>
            {item.category != null && (
              <span
                className="text-sub text-text-2 px-1.5 py-0.5 bg-content rounded-ctl truncate"
                title={item.category}
              >
                {item.category}
              </span>
            )}
          </div>
          <div className="flex items-center gap-3 mt-0.5">
            {item.waitTime != null && (
              <span className="flex items-center gap-1 text-sub text-warn">
                <Clock className="w-3 h-3" />
                {item.waitTime}s
              </span>
            )}
            {item.path != null && (
              <span className="text-sub text-text-2 truncate font-mono">{item.path}</span>
            )}
            {item.urls && <span className="text-sub text-text-2">{item.urls.length} URL(s)</span>}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              setIsExpanded(!isExpanded);
            }}
            className="p-1.5 text-text-2 hover:text-accent hover:bg-selected rounded-ctl transition-colors"
            title="Edit"
          >
            <Pencil className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onDelete}
            className="p-1.5 text-text-2 hover:text-danger hover:bg-danger/10 rounded-ctl transition-colors"
            title="Delete"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Expanded Edit View */}
      {isExpanded && (
        <div
          className="px-4 pb-4 pt-2 border-t border-line bg-content space-y-4"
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
              className="w-full px-3 py-1.5 bg-content text-text-1 placeholder:text-text-3 border border-line rounded-row focus:ring-2 focus:ring-accent focus:border-accent outline-hidden transition-all text-body"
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
              className="w-full px-3 py-1.5 bg-content text-text-1 placeholder:text-text-3 border border-line rounded-row focus:ring-2 focus:ring-accent focus:border-accent outline-hidden transition-all text-body"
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
                className="w-full px-3 py-1.5 bg-content text-text-1 placeholder:text-text-3 border border-line rounded-row focus:ring-2 focus:ring-accent focus:border-accent outline-hidden transition-all text-body font-mono"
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
                className="w-full px-3 py-1.5 bg-content text-text-1 placeholder:text-text-3 border border-line rounded-row focus:ring-2 focus:ring-accent focus:border-accent outline-hidden transition-all text-body font-mono resize-none"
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
                className="w-full px-3 py-1.5 bg-content text-text-1 placeholder:text-text-3 border border-line rounded-row focus:ring-2 focus:ring-accent focus:border-accent outline-hidden transition-all text-body"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => {
                setIsExpanded(false);
              }}
              className="px-3 py-1.5 text-body text-accent hover:bg-selected rounded-ctl transition-colors font-medium"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
