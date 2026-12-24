import { Box } from 'lucide-react';

export function ToolsRegistry() {
  return (
    <div className="p-8 max-w-5xl mx-auto">
      <div className="mb-8">
        <h2 className="text-title font-bold text-text-1 mb-2">Tool Registry</h2>
        <p className="text-text-2">Manage your installed tools and discover new ones.</p>
      </div>

      <div className="bg-elevated rounded-tile border border-line shadow-sm p-8 text-center">
        <div className="w-16 h-16 bg-selected text-accent rounded-tile flex items-center justify-center mx-auto mb-4">
          <Box className="w-8 h-8" />
        </div>
        <h3 className="text-lg font-bold text-text-1 mb-2">Coming in Phase 2</h3>
        <p className="text-text-2 max-w-md mx-auto">
          The Tool Registry will allow you to auto-detect installed applications, categorize them,
          and manage global tool configurations.
        </p>
      </div>
    </div>
  );
}
