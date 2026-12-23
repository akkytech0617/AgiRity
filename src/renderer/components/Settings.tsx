import { Laptop, Shield } from 'lucide-react';

export function Settings() {
  return (
    <div className="p-8 max-w-3xl mx-auto">
      <div className="mb-8">
        <h2 className="text-title font-bold text-text-1 mb-2">Settings</h2>
        <p className="text-text-2">Manage application preferences and defaults.</p>
      </div>

      <div className="space-y-6">
        <div className="bg-elevated rounded-tile border border-line shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-line bg-content">
            <h3 className="font-semibold text-text-1 flex items-center gap-2">
              <Laptop className="w-4 h-4" />
              General
            </h3>
          </div>
          <div className="p-6 space-y-4 opacity-60">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-medium text-text-1">Startup</div>
                <div className="text-body text-text-2">Launch AgiRity at system startup</div>
              </div>
              <div className="w-10 h-6 bg-line-strong rounded-full"></div>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <div className="font-medium text-text-1">Theme</div>
                <div className="text-body text-text-2">Appearance preference</div>
              </div>
              <span className="text-body text-text-2">System Default</span>
            </div>
          </div>
        </div>

        <div className="bg-elevated rounded-tile border border-line shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-line bg-content">
            <h3 className="font-semibold text-text-1 flex items-center gap-2">
              <Shield className="w-4 h-4" />
              Data & Privacy
            </h3>
          </div>
          <div className="p-6 text-center text-text-2 text-body">
            Settings configuration will be available in future updates.
          </div>
        </div>
      </div>
    </div>
  );
}
