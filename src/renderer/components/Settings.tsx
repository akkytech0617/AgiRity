export function Settings({ onDone }: Readonly<{ onDone: () => void }>) {
  return (
    <>
      <div className="page-heading">
        <div className="min-w-0 flex-1">
          <h1>Settings</h1>
          <p>Manage application preferences and defaults.</p>
        </div>
        <button type="button" className="secondary-action" onClick={onDone}>
          Done
        </button>
      </div>
      <section className="mx-7 max-w-[760px] pt-1 text-body">
        <h2 className="section-title">General</h2>
        <dl className="surface divide-y divide-line [&>div]:px-4">
          <div className="flex items-center justify-between gap-4 py-3">
            <dt>
              Startup<p className="text-sub text-text-2">Launch AgiRity at system startup</p>
            </dt>
            <dd>
              <button
                type="button"
                disabled
                role="switch"
                aria-checked="false"
                aria-label="Startup"
                className="flex h-5 w-9 items-center rounded-full bg-line-strong px-0.5"
              >
                <span className="size-4 rounded-full bg-text-2" />
              </button>
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4 py-3">
            <dt>
              Theme<p className="text-sub text-text-2">Appearance preference</p>
            </dt>
            <dd className="badge">Dark</dd>
          </div>
        </dl>
        <h2 className="mt-6 section-title">Data &amp; Privacy</h2>
        <p className="surface px-4 py-3 text-text-2">
          Settings configuration will be available in future updates.
        </p>
      </section>
    </>
  );
}
