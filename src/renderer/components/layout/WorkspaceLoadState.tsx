import { ChevronRight, LoaderCircle, RotateCw, TriangleAlert } from 'lucide-react';

export function WorkspaceLoading() {
  return (
    <div role="status" className="px-7 pt-5 text-sub text-text-2">
      <div className="flex justify-between gap-3">
        <div aria-hidden="true" className="shimmer h-6 w-52" />
        <span className="flex items-center gap-2 shrink-0">
          <LoaderCircle size={14} className="motion-safe:animate-spin text-accent" />
          Loading workspaces...
        </span>
      </div>
      <div aria-hidden="true" className="shimmer mt-2 mb-4 h-3.5 w-80 max-w-full" />
      <div
        aria-hidden="true"
        className="grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-3"
      >
        {[1, 2, 3, 4, 5, 6].map((id) => (
          <div key={id} className="surface p-4">
            <div className="shimmer size-12 rounded-window" />
            <div className="shimmer mt-3 h-4 w-3/5" />
            <div className="shimmer mt-2 h-3 w-2/5" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function WorkspaceError({ error, retry }: Readonly<{ error: string; retry: () => void }>) {
  return (
    <div role="alert" className="centered-state">
      <div className="grid size-12 place-items-center rounded-window border border-danger/30 bg-danger/10 text-danger">
        <TriangleAlert size={22} />
      </div>
      <h1>Failed to Load Workspaces</h1>
      <p className="max-w-[440px]">
        AgiRity couldn't read your local workspace configuration. Check file permissions or try
        again.
      </p>
      <button type="button" className="primary-action mt-4" onClick={retry}>
        <RotateCw size={15} />
        Retry
      </button>
      <details className="group surface mt-5 w-full max-w-[440px] text-left text-sub">
        <summary className="flex cursor-pointer items-center justify-between px-3 py-2 focus-visible:outline-accent">
          Error details
          <ChevronRight className="group-open:rotate-90" size={14} />
        </summary>
        <pre className="border-t border-line p-3 font-mono break-words whitespace-pre-wrap">
          {error}
        </pre>
      </details>
    </div>
  );
}
