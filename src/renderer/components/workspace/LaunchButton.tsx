import { Check, Loader2, Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

interface LaunchButtonProps {
  onLaunch: () => void;
  isLaunching: boolean;
  disabled?: boolean;
}

const COMPLETED_DISPLAY_MS = 2000;

export function LaunchButton({ onLaunch, isLaunching, disabled }: Readonly<LaunchButtonProps>) {
  const [isCompleted, setIsCompleted] = useState(false);
  const wasLaunching = useRef(isLaunching);

  // Only the isLaunching true -> false transition starts the completed display; the timer
  // belongs to that transition so state updates inside the effect cannot cancel it.
  useEffect(() => {
    const finishedLaunching = wasLaunching.current && !isLaunching;
    wasLaunching.current = isLaunching;

    if (isLaunching) {
      setIsCompleted(false);
      return;
    }
    if (!finishedLaunching) return;

    setIsCompleted(true);
    const timer = setTimeout(() => setIsCompleted(false), COMPLETED_DISPLAY_MS);
    return () => clearTimeout(timer);
  }, [isLaunching]);

  const showCompleted = !isLaunching && isCompleted;

  return (
    <button
      type="button"
      disabled={disabled || isLaunching || showCompleted}
      onClick={onLaunch}
      className={`flex items-center gap-1 rounded-ctl px-3 py-2 text-body font-medium disabled:cursor-not-allowed disabled:opacity-60 ${
        showCompleted
          ? 'border border-line text-text-1'
          : 'bg-accent text-chrome hover:bg-accent-hover'
      }`}
    >
      {isLaunching && (
        <>
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Launching</span>
        </>
      )}
      {!isLaunching && !showCompleted && (
        <>
          <Play className="w-3.5 h-3.5" />
          <span>Launch →</span>
        </>
      )}
      {showCompleted && (
        <>
          <Check className="w-4 h-4 text-ok" />
          <span>Done</span>
        </>
      )}
    </button>
  );
}
