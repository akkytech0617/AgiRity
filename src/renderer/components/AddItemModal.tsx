import { X } from 'lucide-react';
import { type FormEvent, type KeyboardEvent, useId, useState } from 'react';
import { WorkspaceItem } from '../../shared/types';

interface AddItemModalProps {
  onAdd: (item: WorkspaceItem) => void;
  onClose: () => void;
  existingItemNames: string[];
}

type ItemType = 'app' | 'browser' | 'folder';

const LABEL_CLASS = 'block text-body font-medium text-text-1 mb-1';
const SMALL_LABEL_CLASS = 'block text-sub font-medium text-text-2 mb-1';
const HINT_CLASS = 'text-sub text-text-2 mt-1';
const FIELD_CLASS = 'editor-field';

export function AddItemModal({ onAdd, onClose, existingItemNames }: Readonly<AddItemModalProps>) {
  const [itemType, setItemType] = useState<ItemType>('app');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [path, setPath] = useState('');
  const [urls, setUrls] = useState('');
  const [waitTime, setWaitTime] = useState<number | undefined>(undefined);
  const [dependsOn, setDependsOn] = useState('');

  const baseId = useId();
  const titleId = `${baseId}-title`;
  const nameId = `${baseId}-name`;
  const categoryId = `${baseId}-category`;
  const pathId = `${baseId}-path`;
  const urlsId = `${baseId}-urls`;
  const waitTimeId = `${baseId}-wait-time`;
  const dependsOnId = `${baseId}-depends-on`;

  const parseUrls = (input: string): string[] => {
    return input
      .split('\n')
      .map((u) => u.trim())
      .filter(Boolean);
  };

  const isValidSubmission = (): boolean => {
    if (!name.trim()) return false;
    if ((itemType === 'app' || itemType === 'folder') && !path.trim()) return false;
    if (itemType === 'browser' && parseUrls(urls).length === 0) return false;
    return true;
  };

  const buildWorkspaceItem = (): WorkspaceItem => {
    const item: WorkspaceItem = {
      type: itemType,
      name: name.trim(),
    };

    if (category.trim()) item.category = category.trim();
    if (itemType === 'app' || itemType === 'folder') item.path = path.trim();
    if (itemType === 'browser') item.urls = parseUrls(urls);
    if (waitTime != null && waitTime > 0) item.waitTime = waitTime;
    if (dependsOn) item.dependsOn = dependsOn;

    return item;
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // React propagates synthetic submit events to ancestor handlers; keep this form's
    // submission from also triggering a surrounding editor form.
    event.stopPropagation();
    if (!isValidSubmission()) return;
    onAdd(buildWorkspaceItem());
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      onClose();
    }
    if (event.key === 'Tab') {
      const controls = event.currentTarget.querySelectorAll<HTMLElement>(
        'button:enabled, input:enabled, textarea:enabled, select:enabled'
      );
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (event.shiftKey && event.target === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && event.target === last) {
        event.preventDefault();
        first.focus();
      }
    }
  };

  const typeOptions: { type: ItemType; label: string }[] = [
    { type: 'app', label: 'Application' },
    { type: 'browser', label: 'Browser URLs' },
    { type: 'folder', label: 'Folder' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-scrim p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onKeyDown={handleKeyDown}
        className="flex w-full max-w-lg max-h-[calc(100dvh-2rem)] flex-col overflow-hidden rounded-tile border border-line bg-content text-body text-text-1 [&_button:focus-visible]:outline-2 [&_button:focus-visible]:outline-accent"
      >
        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          {/* Header */}
          <div className="flex shrink-0 items-center justify-between px-5 pt-5 pb-2">
            <h3 id={titleId} className="text-title font-sans font-bold text-text-1">
              Add Item
            </h3>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="p-1 text-text-2 hover:text-text-1 hover:bg-hover rounded-row transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Body */}
          <div
            data-testid="add-item-modal-body"
            className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 py-3"
          >
            {/* Item Type Selection */}
            <fieldset>
              <legend className="sr-only">Item Type</legend>
              <div className="segments">
                {typeOptions.map(({ type, label }) => (
                  <button
                    key={type}
                    type="button"
                    aria-pressed={itemType === type}
                    onClick={() => setItemType(type)}
                    className="segment flex-1 whitespace-nowrap"
                  >
                    {label}
                  </button>
                ))}
              </div>
            </fieldset>

            {/* Name */}
            <div>
              <label htmlFor={nameId} className={LABEL_CLASS}>
                Name
              </label>
              <input
                id={nameId}
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                }}
                placeholder="e.g., VS Code, GitHub Repo"
                className={FIELD_CLASS}
                autoFocus
              />
            </div>

            {/* Category (optional) */}
            <div>
              <label htmlFor={categoryId} className={LABEL_CLASS}>
                Category
              </label>
              <input
                id={categoryId}
                type="text"
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value);
                }}
                placeholder="e.g., development, reference, communication"
                className={FIELD_CLASS}
              />
              <p className={HINT_CLASS}>Optional label for this item</p>
            </div>

            {/* Path (for app/folder) */}
            {(itemType === 'app' || itemType === 'folder') && (
              <div>
                <label htmlFor={pathId} className={LABEL_CLASS}>
                  {itemType === 'app' ? 'Application Path' : 'Folder Path'}
                </label>
                <input
                  id={pathId}
                  type="text"
                  value={path}
                  onChange={(e) => {
                    setPath(e.target.value);
                  }}
                  placeholder={itemType === 'app' ? '/Applications/App.app' : '~/workspace/project'}
                  className={`${FIELD_CLASS} font-mono text-body`}
                />
                <p className={HINT_CLASS}>
                  {itemType === 'app'
                    ? 'Full path to the application'
                    : 'Path to the folder to open'}
                </p>
              </div>
            )}

            {/* URLs (for browser) */}
            {itemType === 'browser' && (
              <div>
                <label htmlFor={urlsId} className={LABEL_CLASS}>
                  URLs
                </label>
                <textarea
                  id={urlsId}
                  value={urls}
                  onChange={(e) => {
                    setUrls(e.target.value);
                  }}
                  placeholder="https://github.com&#10;https://linear.app&#10;https://localhost:3000"
                  rows={4}
                  className={`${FIELD_CLASS} font-mono text-body resize-none`}
                />
                <p className={HINT_CLASS}>One URL per line</p>
              </div>
            )}

            {/* Advanced Settings */}
            <div className="pt-4 border-t border-line">
              <h4 className="text-body font-medium text-text-1 mb-3">Launch Settings</h4>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {/* Wait Time */}
                <div>
                  <label htmlFor={waitTimeId} className={SMALL_LABEL_CLASS}>
                    Wait Time (seconds)
                  </label>
                  <input
                    id={waitTimeId}
                    type="number"
                    min={0}
                    value={waitTime ?? ''}
                    onChange={(e) => {
                      setWaitTime(e.target.value ? Number(e.target.value) : undefined);
                    }}
                    placeholder="0"
                    className={`${FIELD_CLASS} text-body`}
                  />
                </div>

                {/* Depends On */}
                <div>
                  <label htmlFor={dependsOnId} className={SMALL_LABEL_CLASS}>
                    Depends On
                  </label>
                  <select
                    id={dependsOnId}
                    value={dependsOn}
                    onChange={(e) => {
                      setDependsOn(e.target.value);
                    }}
                    className={`${FIELD_CLASS} text-body`}
                  >
                    <option value="">None</option>
                    {existingItemNames.map((itemName) => (
                      <option key={itemName} value={itemName}>
                        {itemName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="flex shrink-0 items-center justify-end gap-3 border-t border-line bg-content px-5 py-3">
            <button type="button" onClick={onClose} className="secondary-action">
              Cancel
            </button>
            <button type="submit" disabled={!isValidSubmission()} className="primary-action">
              Add Item
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
