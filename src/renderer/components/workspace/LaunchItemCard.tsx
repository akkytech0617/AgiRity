import { Check, Clock, Code, Folder, Globe, LoaderCircle, Monitor } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { WorkspaceItem } from '@/shared/types';
import { launcherApi } from '../../api';

const FALLBACK_ICON_NAMES = ['app', 'browser', 'folder', 'code'];
export const OPENED_FEEDBACK_MS = 2000;

export type LaunchItemStatus = 'idle' | 'opening' | 'opened';

interface LaunchItemCardProps {
  item: WorkspaceItem;
  onLaunch?: (item: WorkspaceItem) => Promise<boolean>;
  isDisabled?: boolean;
  dimmed?: boolean;
  opening?: boolean;
  launchStatus?: LaunchItemStatus;
}

function getFallbackIcon(type: WorkspaceItem['type']) {
  switch (type) {
    case 'app':
      return <Monitor className="w-12 h-12 text-accent" />;
    case 'browser':
      return <Globe className="w-12 h-12 text-ok" />;
    case 'folder':
      return <Folder className="w-12 h-12 text-warn" />;
    default:
      return <Code className="w-12 h-12 text-text-2" />;
  }
}

export function ItemIcon({ item, compact = false }: { item: WorkspaceItem; compact?: boolean }) {
  const [iconSrc, setIconSrc] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    let isActive = true;
    if ((item.type === 'app' && item.path) || (item.type === 'browser' && item.urls?.length)) {
      setIconSrc(null);
      setIsLoading(true);
      launcherApi
        .getItemIcon(item)
        .then((result) => {
          if (!isActive) return;
          if (result.success && result.data && !FALLBACK_ICON_NAMES.includes(result.data)) {
            setIconSrc(`data:image/png;base64,${result.data}`);
          } else {
            setIconSrc(null);
          }
        })
        .catch(() => {
          if (!isActive) return;
          setIconSrc(null);
        })
        .finally(() => {
          if (!isActive) return;
          setIsLoading(false);
        });
    } else {
      setIconSrc(null);
      setIsLoading(false);
    }
    return () => {
      isActive = false;
    };
  }, [item]);

  if (compact) {
    const gradient = {
      app: 'from-accent to-blue-700',
      browser: 'from-tab-purple to-indigo-600',
      folder: 'from-tab-cyan to-accent',
    };
    return (
      <span
        aria-hidden="true"
        className={`grid size-8 shrink-0 place-items-center rounded-ctl bg-linear-to-br [&_svg]:size-4 [&_svg]:text-on-accent ${iconSrc ? '' : gradient[item.type]}`}
      >
        {iconSrc ? (
          <img src={iconSrc} alt="" className="size-8 object-contain" />
        ) : (
          getFallbackIcon(item.type)
        )}
      </span>
    );
  }
  if (isLoading) return <div className="opacity-50">{getFallbackIcon(item.type)}</div>;
  if (iconSrc) {
    return <img src={iconSrc} alt={item.name} className="w-12 h-12 object-contain" />;
  }
  return getFallbackIcon(item.type);
}

export function getItemDetail(item: WorkspaceItem): string {
  if (item.path) return item.path;
  if (item.urls && item.urls.length > 0) return item.urls.join(' · ');
  if (item.folder) return item.folder;
  return '';
}

export function LaunchItemCard(props: Readonly<LaunchItemCardProps>) {
  return <LaunchItemCardContent key={props.item.name} {...props} />;
}

function LaunchItemCardContent({
  item,
  onLaunch,
  isDisabled = false,
  dimmed = false,
  opening = false,
  launchStatus,
}: Readonly<LaunchItemCardProps>) {
  const [localStatus, setLocalStatus] = useState<LaunchItemStatus>('idle');
  const status = launchStatus ?? localStatus;
  const isOpening = opening || status === 'opening';
  const pending = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      clearTimeout(timer.current);
    };
  }, []);

  async function launch() {
    if (!onLaunch || isDisabled || isOpening || pending.current) return;
    if (launchStatus !== undefined) {
      await onLaunch(item);
      return;
    }
    pending.current = true;
    clearTimeout(timer.current);
    setLocalStatus('opening');
    try {
      const success = await onLaunch(item);
      if (!mounted.current) return;
      setLocalStatus(success ? 'opened' : 'idle');
      if (success) timer.current = setTimeout(() => setLocalStatus('idle'), OPENED_FEEDBACK_MS);
    } catch {
      if (mounted.current) setLocalStatus('idle');
    } finally {
      pending.current = false;
    }
  }

  const detail = getItemDetail(item);
  return (
    <button
      type="button"
      aria-label={`Launch ${item.name}`}
      disabled={!onLaunch || isDisabled || isOpening}
      onClick={launch}
      className={`min-h-32 w-full p-4 rounded-tile bg-tile-surface border border-line enabled:hover:bg-tile-hover enabled:hover:border-tile-hover-line transition-colors text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed ${dimmed ? 'opacity-[.32]' : isDisabled ? 'opacity-50' : ''}`}
    >
      <div className="flex flex-col gap-2.5">
        <div className="flex items-start justify-between gap-2">
          <div className="w-12 h-12 flex items-center justify-center shrink-0">
            <ItemIcon item={item} />
          </div>
          <span aria-live="polite" className="flex items-center gap-1 text-sub shrink-0">
            {isOpening && (
              <>
                <LoaderCircle
                  aria-hidden="true"
                  className="w-3 h-3 text-accent motion-safe:animate-spin"
                />
                <span className="text-accent">Opening…</span>
              </>
            )}
            {!isOpening && status === 'opened' && (
              <>
                <Check aria-hidden="true" className="w-3 h-3 text-ok" />
                <span className="text-ok">Opened</span>
              </>
            )}
          </span>
        </div>
        <div className="min-w-0">
          <p className="text-tile font-semibold text-text-1 truncate">{item.name}</p>
          <div className="flex items-center gap-2 min-w-0">
            <p className="text-sub text-text-2 truncate flex-1 min-w-0">{detail}</p>
            {item.waitTime != null && item.waitTime > 0 && (
              <span className="flex items-center gap-1 text-warn text-sub shrink-0">
                <Clock aria-hidden="true" className="w-3 h-3" />
                {item.waitTime}s
              </span>
            )}
          </div>
        </div>
      </div>
    </button>
  );
}
