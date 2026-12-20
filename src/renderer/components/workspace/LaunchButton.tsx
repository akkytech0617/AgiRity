import { Loader2, Play } from 'lucide-react';

interface LaunchButtonProps {
  onLaunch: () => void;
  isLaunching: boolean;
  selectedPreset?: string | null;
  disabled?: boolean;
}

export function LaunchButton({
  onLaunch,
  isLaunching,
  selectedPreset = null,
  disabled,
}: Readonly<LaunchButtonProps>) {
  return (
    <button
      type="button"
      disabled={disabled || isLaunching}
      onClick={onLaunch}
      className="flex h-[38px] max-w-full shrink-0 cursor-pointer items-center gap-2 rounded-action bg-accent px-4 text-[14px] font-semibold text-on-accent shadow-launch transition-colors hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-60"
    >
      {isLaunching ? (
        <Loader2 className="h-4 w-4 shrink-0 motion-safe:animate-spin" />
      ) : (
        <Play className="h-4 w-4 shrink-0" />
      )}
      <span className="truncate">
        {isLaunching ? 'Launching' : `Launch ${selectedPreset ?? 'All'}`}
      </span>
    </button>
  );
}
