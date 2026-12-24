export function Settings({ onDone }: Readonly<{ onDone: () => void }>) {
  return (
    <>
      <div className="page-heading">
        <div className="min-w-0 flex-1">
          <h1>Settings</h1>
          <p>Application preferences and defaults</p>
        </div>
        <button type="button" className="primary-action" onClick={onDone}>
          Done
        </button>
      </div>
      <section className="px-7 py-3 text-body">
        <h2 className="mb-2 font-semibold">General</h2>
        <dl className="divide-y divide-line rounded-row border border-line bg-tile-surface px-4">
          <div className="flex items-center justify-between gap-4 py-3">
            <dt>Launch AgiRity at login</dt>
            <dd>
              <button
                type="button"
                disabled
                role="switch"
                aria-checked="false"
                aria-label="Launch AgiRity at login"
                className="flex h-5 w-9 items-center rounded-full bg-line-strong px-0.5"
              >
                <span className="size-4 rounded-full bg-text-2" />
              </button>
            </dd>
          </div>
          <div className="flex justify-between gap-4 py-3">
            <dt>Appearance</dt>
            <dd className="text-text-2">Dark</dd>
          </div>
        </dl>
        <p className="mt-2 text-sub text-text-2">
          Startup and appearance controls will be available in a future update.
        </p>
        <h2 className="mt-6 mb-2 font-semibold">Data &amp; Privacy</h2>
        <dl className="rounded-row border border-line bg-tile-surface px-4">
          <div className="flex justify-between gap-4 py-3">
            <dt>Workspace storage</dt>
            <dd className="text-text-2">Local YAML file</dd>
          </div>
        </dl>
      </section>
    </>
  );
}
