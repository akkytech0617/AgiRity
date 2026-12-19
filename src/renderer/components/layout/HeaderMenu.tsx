import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';

interface HeaderMenuProps {
  label?: string;
  trigger: ReactNode;
  triggerClassName: string;
  align?: 'left' | 'right';
  items: { key: string; content: ReactNode; onSelect: () => void; className?: string }[];
}

export function HeaderMenu({
  label,
  trigger,
  triggerClassName,
  align = 'left',
  items,
}: Readonly<HeaderMenuProps>) {
  const [open, setOpen] = useState(false);
  const triggerId = useId();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const initialFocus = useRef<'first' | 'last'>('first');

  useLayoutEffect(() => {
    if (!open || !menuRef.current) return;
    const options = menuRef.current.querySelectorAll<HTMLButtonElement>('[role="menuitem"]');
    (initialFocus.current === 'last' ? options[options.length - 1] : options[0])?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: Event) => {
      if (!wrapperRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('focusin', closeOutside);
    return () => {
      document.removeEventListener('pointerdown', closeOutside);
      document.removeEventListener('focusin', closeOutside);
    };
  }, [open]);

  const closeAndFocus = () => {
    setOpen(false);
    triggerRef.current?.focus();
  };
  const onMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeAndFocus();
    } else if (event.key === 'Tab') {
      closeAndFocus();
    } else if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
      event.preventDefault();
      const options = Array.from(
        event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="menuitem"]')
      );
      const index = options.indexOf(document.activeElement as HTMLButtonElement);
      const next =
        event.key === 'Home'
          ? 0
          : event.key === 'End'
            ? options.length - 1
            : (index + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length;
      options[next]?.focus();
    }
  };

  return (
    <div ref={wrapperRef} className="relative">
      <button
        ref={triggerRef}
        id={triggerId}
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        className={triggerClassName}
        onClick={() => {
          initialFocus.current = 'first';
          setOpen(!open);
        }}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            initialFocus.current = event.key === 'ArrowUp' ? 'last' : 'first';
            setOpen(true);
          }
        }}
      >
        {trigger}
      </button>
      {open && (
        <div
          ref={menuRef}
          role="menu"
          aria-labelledby={triggerId}
          onKeyDown={onMenuKeyDown}
          className={`absolute top-full z-50 mt-1 max-h-[calc(100dvh-4rem)] w-max min-w-48 max-w-96 overflow-y-auto rounded-ctl border border-line-strong bg-elevated p-1 font-sans text-text-1 shadow-lg ${align === 'right' ? 'right-0' : 'left-0'}`}
        >
          {items.map((item) => (
            <button
              key={item.key}
              type="button"
              role="menuitem"
              tabIndex={-1}
              className={`flex w-full items-center gap-2 rounded-row px-3 py-2 text-left text-body hover:bg-hover focus:bg-hover focus:outline-none ${item.className ?? ''}`}
              onClick={() => {
                closeAndFocus();
                item.onSelect();
              }}
            >
              {item.content}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
