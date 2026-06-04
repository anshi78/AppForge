"use client";

import React from "react";
import type { ComponentConfig } from "@/lib/types/config";

interface UnknownComponentProps {
  config: ComponentConfig;
  projectId: string;
}

/**
 * Graceful fallback for unknown/unregistered component types.
 * Never crashes — shows the component type and raw config for debugging.
 */
export default function UnknownComponent({ config }: UnknownComponentProps) {
  const [showConfig, setShowConfig] = React.useState(false);

  return (
    <div className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-6 backdrop-blur-sm">
      <div className="flex items-start gap-3">
        <div className="rounded-lg bg-amber-500/10 p-2">
          <svg className="h-5 w-5 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <div className="flex-1">
          <h4 className="text-sm font-semibold text-amber-300">
            Unknown Component
          </h4>
          <p className="mt-1 text-xs text-amber-400/70">
            Component type <code className="rounded bg-amber-500/10 px-1.5 py-0.5 font-mono">&quot;{config.type}&quot;</code> is not registered.
            {config.entity && (
              <span> (Entity: <code className="rounded bg-amber-500/10 px-1.5 py-0.5 font-mono">{config.entity}</code>)</span>
            )}
          </p>

          <button
            onClick={() => setShowConfig(!showConfig)}
            className="mt-3 text-xs text-amber-400/60 transition-colors hover:text-amber-400"
          >
            {showConfig ? "Hide" : "Show"} configuration →
          </button>

          {showConfig && (
            <pre className="mt-3 max-h-48 overflow-auto rounded-xl bg-black/30 p-4 text-xs text-gray-400 animate-fadeIn">
              {JSON.stringify(config, null, 2)}
            </pre>
          )}
        </div>
      </div>
    </div>
  );
}
