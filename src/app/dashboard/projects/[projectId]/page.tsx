"use client";

import React, { useState, useEffect, use } from "react";
import { useRouter } from "next/navigation";
import type { AppConfig, PageConfig } from "@/lib/types/config";
import RenderEngine from "@/lib/renderer/RenderEngine";

interface ProjectData {
  id: string;
  name: string;
  description: string;
  status: string;
  config: AppConfig;
  entities: Array<{ id: string; name: string; _count: { records: number } }>;
  updatedAt: string;
}

export default function ProjectPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = use(params);
  const [project, setProject] = useState<ProjectData | null>(null);
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [activePage, setActivePage] = useState<PageConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"app" | "config" | "data">("app");
  const router = useRouter();

  useEffect(() => {
    fetchProject();
  }, [projectId]);

  useEffect(() => {
    if (config?.app?.theme?.mode) {
      const mode = config.app.theme.mode;
      if (mode === "light") {
        document.documentElement.classList.remove("dark");
      } else {
        document.documentElement.classList.add("dark");
      }
    }
    return () => {
      document.documentElement.classList.add("dark");
    };
  }, [config]);

  const fetchProject = async () => {
    try {
      const [projectRes, configRes] = await Promise.all([
        fetch(`/api/projects/${projectId}`),
        fetch(`/api/projects/${projectId}/config`),
      ]);

      const projectData = await projectRes.json();
      const configData = await configRes.json();

      if (projectData.success) {
        setProject(projectData.data);
      }
      if (configData.success) {
        setConfig(configData.data.config as AppConfig);
        const appConfig = configData.data.config as AppConfig;
        if (appConfig.pages && appConfig.pages.length > 0) {
          setActivePage(appConfig.pages[0]);
        }
      }
    } catch (err) {
      console.error("Failed to fetch project:", err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-[1400px] animate-pulse space-y-8">
        <div className="flex items-center justify-between">
          <div className="space-y-3 w-1/3">
            <div className="h-8 rounded-lg bg-slate-200" />
            <div className="h-4 rounded bg-slate-100 w-2/3" />
          </div>
          <div className="h-10 w-28 rounded-xl bg-slate-200" />
        </div>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="border border-slate-200 bg-white rounded-2xl p-6 h-28" />
          ))}
        </div>
      </div>
    );
  }

  if (!project || !config) {
    return (
      <div className="mx-auto max-w-[1400px] text-center py-20">
        <h2 className="text-xl font-bold text-slate-800">Project not found</h2>
        <button onClick={() => router.push("/dashboard/projects")} className="mt-4 text-blue-600 font-semibold hover:underline">
          ← Back to projects
        </button>
      </div>
    );
  }

  const pages = config.pages || [];

  return (
    <div className="mx-auto max-w-[1400px] animate-fadeIn space-y-8">
      
      {/* Premium Stripe-style Dashboard Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-slate-200/60">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.push("/dashboard/projects")}
              className="rounded-xl border border-slate-200 bg-white p-2 text-slate-500 shadow-sm transition-colors hover:bg-slate-50 hover:text-slate-800"
            >
              <svg className="h-4.5 w-4.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <h1 className="text-[32px] font-bold tracking-tight text-slate-900 leading-tight">
              {config.app?.name || project.name}
            </h1>
            <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold border uppercase tracking-wider ${
              project.status === "active"
                ? "bg-emerald-50 text-emerald-700 border-emerald-200/50"
                : "bg-amber-50 text-amber-700 border-amber-200/50"
            }`}>
              {project.status}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
            {config.app?.description && <span>{config.app.description}</span>}
            <span className="text-slate-300 hidden sm:inline">|</span>
            <span>Last updated: {new Date(project.updatedAt).toLocaleDateString()}</span>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={() => router.push(`/dashboard/projects/${projectId}/config`)}
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-sm 
                       transition-all hover:bg-slate-50 hover:border-slate-300 hover:-translate-y-0.5"
          >
            <svg className="h-4 w-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
            </svg>
            Edit Config Spec
          </button>
        </div>
      </div>

      {/* Modern Pill-style Tab Navigation */}
      <div className="flex gap-2 border-b border-slate-200 pb-2">
        {(["app", "config", "data"] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`rounded-full px-5 py-2.5 text-xs font-bold transition-all duration-150 border
              ${activeTab === tab
                ? "bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-500/10"
                : "bg-white text-slate-500 border-slate-200 hover:bg-slate-50 hover:text-slate-800"
              }`}
          >
            {tab === "app" ? "App Preview" : tab === "config" ? "Config JSON" : "Database Entities"}
          </button>
        ))}
      </div>

      {/* Render tab views */}
      {activeTab === "app" && (
        <div className="space-y-6">
          {/* Sub-navigation for dynamic pages */}
          {pages.length > 0 ? (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {pages.filter((p) => p.showInNav !== false).map((page) => (
                <button
                  key={page.route}
                  onClick={() => setActivePage(page)}
                  className={`flex items-center gap-2 whitespace-nowrap rounded-full px-4 py-2 text-xs font-bold border transition-all duration-150
                    ${activePage?.route === page.route
                      ? "bg-slate-900 text-white border-slate-900 shadow-sm"
                      : "bg-white text-slate-500 border-slate-200 hover:bg-slate-50 hover:text-slate-800"
                    }`}
                >
                  {page.icon && <span>{page.icon}</span>}
                  {page.title || page.name}
                </button>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-sm">
              <p className="text-sm text-slate-500">No pages configured. Go to &apos;Config JSON&apos; to add navigation routes.</p>
            </div>
          )}

          {/* Render Active Page */}
          {activePage && (
            <div className="bg-[#FAFAFA] rounded-3xl border border-slate-200 p-6 min-h-[450px]">
              <RenderEngine page={activePage} projectId={projectId} />
            </div>
          )}
        </div>
      )}

      {activeTab === "config" && (
        <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm">
          <div className="flex items-center gap-2 border-b border-slate-100 bg-slate-50 px-4 py-3 select-none">
            <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
            <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
            <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
            <span className="ml-2 text-[10px] font-bold text-slate-400 font-mono">app-config.json (Read-only)</span>
          </div>
          <pre className="code-editor overflow-auto p-6 text-xs text-slate-700 bg-white max-h-[600px] leading-relaxed">
            {JSON.stringify(config, null, 2)}
          </pre>
        </div>
      )}

      {activeTab === "data" && (
        <div className="space-y-6">
          <div className="border-b border-slate-100 pb-3">
            <h2 className="text-xl font-bold tracking-tight text-slate-900">Database Models</h2>
            <p className="text-xs text-slate-500">Dynamic entities built inside Neon PostgreSQL</p>
          </div>
          
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {project.entities?.map((entity) => (
              <div key={entity.id} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all duration-300 hover:shadow-md hover:border-slate-300">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 mb-4">
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4" />
                  </svg>
                </div>
                <h4 className="text-base font-bold text-slate-900">{entity.name}</h4>
                <p className="mt-1 text-xs text-slate-500 font-medium">{entity._count.records} dynamic records</p>
              </div>
            )) || (
              <p className="text-sm text-slate-400">No database schemas defined in this configuration.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
