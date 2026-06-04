"use client";

import React, { useState, useEffect, use } from "react";
import { useRouter } from "next/navigation";
import type { AppConfig } from "@/lib/types/config";
import type { ValidationWarning, ValidationError } from "@/lib/types/config";

export default function ConfigEditorPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = use(params);
  const [rawConfig, setRawConfig] = useState("");
  const [warnings, setWarnings] = useState<ValidationWarning[]>([]);
  const [errors, setErrors] = useState<ValidationError[]>([]);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saved, setSaved] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    fetchConfig();
  }, [projectId]);

  const fetchConfig = async () => {
    try {
      const res = await fetch(`/api/projects/${projectId}/config`);
      const data = await res.json();
      if (data.success) {
        setRawConfig(JSON.stringify(data.data.config, null, 2));
        setWarnings(data.data.warnings || []);
        setErrors(data.data.errors || []);
      }
    } catch (err) {
      console.error("Failed to fetch config:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (value: string) => {
    setRawConfig(value);
    setSaved(false);

    // Live JSON parsing validation
    try {
      JSON.parse(value);
      setParseError(null);
    } catch (e) {
      setParseError((e as Error).message);
    }
  };

  const saveConfig = async () => {
    if (parseError) return;

    setSaving(true);
    try {
      const parsed = JSON.parse(rawConfig);
      const res = await fetch(`/api/projects/${projectId}/config`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ config: parsed }),
      });

      const data = await res.json();
      if (data.success) {
        setWarnings(data.data.warnings || []);
        setErrors(data.data.errors || []);
        setRawConfig(JSON.stringify(data.data.config, null, 2));
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
      }
    } catch (err) {
      console.error("Failed to save config:", err);
    } finally {
      setSaving(false);
    }
  };

  const formatConfig = () => {
    try {
      const parsed = JSON.parse(rawConfig);
      setRawConfig(JSON.stringify(parsed, null, 2));
      setParseError(null);
    } catch {
      // already has parse error shown
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-[1400px] animate-pulse space-y-8">
        <div className="h-8 w-1/3 rounded-lg bg-slate-200" />
        <div className="h-[600px] rounded-2xl bg-white border border-slate-200" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1400px] animate-fadeIn space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-slate-200/60">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.push(`/dashboard/projects/${projectId}`)}
            className="rounded-xl border border-slate-200 bg-white p-2 text-slate-500 shadow-sm transition-colors hover:bg-slate-50 hover:text-slate-800"
          >
            <svg className="h-4.5 w-4.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <div>
            <h1 className="text-[32px] font-bold tracking-tight text-slate-900 leading-tight">Configuration Spec</h1>
            <p className="text-xs text-slate-500 mt-1 font-medium">Define your application layout, schemas, and automation hooks in JSON</p>
          </div>
        </div>

        <div className="flex gap-2 self-start sm:self-auto">
          <button
            onClick={formatConfig}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-sm 
                       transition-colors hover:bg-slate-50 hover:border-slate-300"
          >
            Format JSON
          </button>
          <button
            onClick={saveConfig}
            disabled={saving || !!parseError}
            className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2 
                       text-xs font-semibold text-white shadow-md shadow-blue-500/10 
                       transition-all hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {saving ? "Saving..." : saved ? "✓ Saved" : "Save Config Spec"}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_360px]">
        {/* Code Editor Container */}
        <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-3 select-none">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
              <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
              <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
              <span className="ml-2 text-[10px] font-bold text-slate-400 font-mono">app-config.json</span>
            </div>
            <div className="flex items-center gap-2">
              {parseError && (
                <span className="flex items-center gap-1 text-[10px] font-bold text-red-600 uppercase tracking-wider">
                  <span className="h-1.5 w-1.5 rounded-full bg-red-500 animate-ping" />
                  Invalid JSON Structure
                </span>
              )}
              {!parseError && rawConfig && (
                <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-600 uppercase tracking-wider">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Valid JSON Schema
                </span>
              )}
            </div>
          </div>
          <textarea
            value={rawConfig}
            onChange={(e) => handleChange(e.target.value)}
            className="code-editor w-full resize-none border-0 bg-transparent p-6 text-xs text-slate-700 font-mono 
                       focus:outline-none focus:ring-0 min-h-[600px] leading-relaxed"
            spellCheck={false}
          />
        </div>

        {/* Validation Panel */}
        <div className="space-y-6">
          {/* Parse Error */}
          {parseError && (
            <div className="rounded-2xl border border-red-200 bg-red-50/50 p-5 shadow-sm animate-fadeIn space-y-2">
              <h4 className="text-xs font-bold text-red-800 uppercase tracking-wider">JSON Parse Error</h4>
              <p className="text-[11px] text-red-600 font-mono leading-relaxed">{parseError}</p>
            </div>
          )}

          {/* Errors */}
          {errors.length > 0 && (
            <div className="rounded-2xl border border-red-200 bg-red-50/50 p-5 shadow-sm space-y-3">
              <h4 className="text-xs font-bold text-red-800 uppercase tracking-wider">
                Validation Errors ({errors.length})
              </h4>
              <ul className="space-y-2.5">
                {errors.map((err, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-xs text-slate-600">
                    <span className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-red-500" />
                    <div>
                      <span className="font-mono text-xs font-bold text-red-700">{err.path}</span>
                      <span className="text-[11px] font-medium text-slate-500"> — {err.message}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Warnings */}
          {warnings.length > 0 && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-5 shadow-sm space-y-3">
              <h4 className="text-xs font-bold text-amber-800 uppercase tracking-wider">
                Warnings ({warnings.length})
              </h4>
              <ul className="space-y-2.5">
                {warnings.map((warn, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-xs text-slate-600">
                    <span className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-amber-500" />
                    <div>
                      <span className="font-mono text-xs font-bold text-amber-700">{warn.path}</span>
                      <span className="text-[11px] font-medium text-slate-500"> — {warn.message}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Config Help Reference */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Schema Reference</h4>
            <ul className="space-y-2.5 text-xs">
              <li className="flex justify-between">
                <code className="text-blue-600 font-bold">app</code>
                <span className="text-slate-500 font-medium">Metadata details & theme</span>
              </li>
              <li className="flex justify-between">
                <code className="text-blue-600 font-bold">entities</code>
                <span className="text-slate-500 font-medium">Data structures & fields</span>
              </li>
              <li className="flex justify-between">
                <code className="text-blue-600 font-bold">pages</code>
                <span className="text-slate-500 font-medium">Navigation & rendering components</span>
              </li>
              <li className="flex justify-between">
                <code className="text-blue-600 font-bold">workflows</code>
                <span className="text-slate-500 font-medium">Trigger-based automation rules</span>
              </li>
              <li className="flex justify-between">
                <code className="text-blue-600 font-bold">i18n</code>
                <span className="text-slate-500 font-medium">International translation maps</span>
              </li>
            </ul>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider pt-2 border-t border-slate-50">
              Components: form, table, dashboard, chart, stats
            </p>
          </div>

          {/* Quick Stats Panel */}
          {!parseError && rawConfig && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Config Summary</h4>
              <div className="space-y-2.5">
                {(() => {
                  try {
                    const parsed = JSON.parse(rawConfig) as AppConfig;
                    return (
                      <>
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-500 font-medium">Entities</span>
                          <span className="text-slate-800 font-bold">{parsed.entities?.length || 0}</span>
                        </div>
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-500 font-medium">Pages</span>
                          <span className="text-slate-800 font-bold">{parsed.pages?.length || 0}</span>
                        </div>
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-500 font-medium">Workflows</span>
                          <span className="text-slate-800 font-bold">{parsed.workflows?.length || 0}</span>
                        </div>
                        <div className="flex justify-between text-xs pt-2 border-t border-slate-50">
                          <span className="text-slate-500 font-medium">Defined Fields</span>
                          <span className="text-slate-800 font-bold">
                            {parsed.entities?.reduce((sum, e) => sum + (e.fields?.length || 0), 0) || 0}
                          </span>
                        </div>
                      </>
                    );
                  } catch {
                    return null;
                  }
                })()}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
