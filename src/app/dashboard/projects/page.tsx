"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

interface Project {
  id: string;
  name: string;
  description: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  _count?: { entities: number; workflows: number };
}

const DEMO_CONFIG = {
  app: { name: "Task Manager", description: "A simple task management app", theme: { primaryColor: "#2563eb", mode: "light" } },
  entities: [
    {
      name: "tasks",
      displayName: "Tasks",
      icon: "📋",
      fields: [
        { name: "title", type: "string", label: "Title", required: true, placeholder: "Enter task title" },
        { name: "description", type: "text", label: "Description", placeholder: "Describe the task..." },
        { name: "status", type: "select", label: "Status", required: true, defaultValue: "todo", options: [
          { value: "todo", label: "To Do", color: "#94a3b8" },
          { value: "in_progress", label: "In Progress", color: "#f59e0b" },
          { value: "done", label: "Done", color: "#10b981" },
        ]},
        { name: "priority", type: "select", label: "Priority", defaultValue: "medium", options: [
          { value: "low", label: "Low", color: "#94a3b8" },
          { value: "medium", label: "Medium", color: "#f59e0b" },
          { value: "high", label: "High", color: "#ef4444" },
        ]},
        { name: "dueDate", type: "date", label: "Due Date" },
        { name: "assignee", type: "email", label: "Assignee Email" },
        { name: "completed", type: "boolean", label: "Completed", defaultValue: false },
      ],
    },
    {
      name: "categories",
      displayName: "Categories",
      icon: "🏷️",
      fields: [
        { name: "name", type: "string", label: "Category Name", required: true },
        { name: "color", type: "color", label: "Color", defaultValue: "#2563eb" },
        { name: "description", type: "text", label: "Description" },
      ],
    },
  ],
  pages: [
    {
      name: "overview",
      route: "/overview",
      title: "Dashboard Overview",
      icon: "📊",
      layout: { type: "single" },
      components: [
        { type: "dashboard", title: "Entity Stats" },
      ],
    },
    {
      name: "tasks",
      route: "/tasks",
      title: "Task Management",
      icon: "📋",
      layout: { type: "grid", columns: 2 },
      components: [
        { type: "form", entity: "tasks", title: "Create Task" },
        { type: "table", entity: "tasks", title: "All Tasks" },
      ],
    },
    {
      name: "categories",
      route: "/categories",
      title: "Categories",
      icon: "🏷️",
      layout: { type: "grid", columns: 2 },
      components: [
        { type: "form", entity: "categories", title: "Add Category" },
        { type: "table", entity: "categories", title: "All Categories" },
      ],
    },
    {
      name: "analytics",
      route: "/analytics",
      title: "Analytics",
      icon: "📈",
      layout: { type: "grid", columns: 2 },
      components: [
        { type: "chart", entity: "tasks", title: "Task Distribution", props: { chartType: "pie", dataKey: "status" } },
        { type: "chart", entity: "tasks", title: "Task Timeline", props: { chartType: "bar" } },
      ],
    },
  ],
  workflows: [
    {
      name: "Mark Overdue",
      description: "Marks tasks as overdue when past due date",
      trigger: { type: "manual" },
      actions: [{ type: "log", config: { message: "Checked for overdue tasks" } }],
      enabled: true,
    },
  ],
};

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [showNewModal, setShowNewModal] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [useDemo, setUseDemo] = useState(true);
  const router = useRouter();

  useEffect(() => {
    fetchProjects();
  }, []);

  const fetchProjects = async () => {
    try {
      const res = await fetch("/api/projects");
      const data = await res.json();
      if (data.success) {
        setProjects(data.data || []);
      }
    } catch (err) {
      console.error("Failed to fetch projects:", err);
    } finally {
      setLoading(false);
    }
  };

  const createProject = async () => {
    if (!newName.trim()) return;

    setCreating(true);
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName,
          description: newDesc,
          config: useDemo ? DEMO_CONFIG : { app: { name: newName }, entities: [], pages: [] },
        }),
      });

      const data = await res.json();
      if (data.success) {
        setShowNewModal(false);
        setNewName("");
        setNewDesc("");
        router.push(`/dashboard/projects/${data.data.id}`);
      }
    } catch (err) {
      console.error("Failed to create project:", err);
    } finally {
      setCreating(false);
    }
  };

  const deleteProject = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm("Are you sure you want to delete this project?")) return;

    try {
      await fetch(`/api/projects/${id}`, { method: "DELETE" });
      setProjects((prev) => prev.filter((p) => p.id !== id));
    } catch (err) {
      console.error("Failed to delete project:", err);
    }
  };

  return (
    <div className="mx-auto max-w-6xl animate-fadeIn space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Projects</h1>
          <p className="mt-1 text-sm text-slate-500">Create, customize, and run your dynamic metadata applications</p>
        </div>
        <button
          onClick={() => setShowNewModal(true)}
          className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 
                     text-sm font-semibold text-white shadow-md shadow-blue-500/10 
                     transition-all duration-200 hover:bg-blue-700 hover:shadow-lg hover:-translate-y-0.5"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
          </svg>
          New Project
        </button>
      </div>

      {/* Projects Grid */}
      {loading ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm animate-pulse space-y-4">
              <div className="h-5 w-2/3 rounded-lg bg-slate-100" />
              <div className="h-4 w-full rounded bg-slate-50" />
              <div className="flex gap-3 pt-2">
                <div className="h-8 w-20 rounded-lg bg-slate-50" />
                <div className="h-8 w-20 rounded-lg bg-slate-50" />
              </div>
            </div>
          ))}
        </div>
      ) : projects.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white py-20 px-6 shadow-sm">
          <div className="rounded-2xl bg-blue-50 p-4">
            <svg className="h-10 w-10 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
            </svg>
          </div>
          <h3 className="mt-4 text-base font-bold text-slate-800">No projects yet</h3>
          <p className="mt-1 text-sm text-slate-500 text-center max-w-sm">Create your first metadata-driven application to get started.</p>
          <button
            onClick={() => setShowNewModal(true)}
            className="mt-6 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-500/10 transition-colors hover:bg-blue-700"
          >
            Create Project
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((project, index) => (
            <div
              key={project.id}
              onClick={() => router.push(`/dashboard/projects/${project.id}`)}
              className="group cursor-pointer rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm transition-all duration-300 hover:shadow-md hover:border-slate-300 animate-fadeInUp"
              style={{ animationDelay: `${index * 0.05}s` }}
            >
              <div className="flex items-start justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 transition-colors group-hover:bg-blue-100">
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                </div>
                <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold border uppercase tracking-wider ${
                  project.status === "active"
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200/50"
                    : project.status === "archived"
                      ? "bg-slate-50 text-slate-500 border-slate-200/50"
                      : "bg-amber-50 text-amber-700 border-amber-200/50"
                }`}>
                  {project.status}
                </span>
              </div>

              <h3 className="mt-4 text-base font-bold text-slate-900 group-hover:text-blue-600 transition-colors">{project.name}</h3>
              {project.description && (
                <p className="mt-1 text-xs text-slate-500 line-clamp-2 leading-relaxed">{project.description}</p>
              )}

              <div className="mt-4 flex items-center gap-4 text-[10px] font-bold text-slate-400">
                {project._count && (
                  <>
                    <span className="flex items-center gap-1">
                      <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4" />
                      </svg>
                      {project._count.entities} entities
                    </span>
                    <span className="flex items-center gap-1">
                      <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                      </svg>
                      {project._count.workflows} workflows
                    </span>
                  </>
                )}
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-50 pt-4">
                <span className="text-[10px] text-slate-400">
                  Updated {new Date(project.updatedAt).toLocaleDateString()}
                </span>
                <button
                  onClick={(e) => deleteProject(project.id, e)}
                  className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"
                >
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* New Project Modal */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 shadow-2xl animate-scaleIn space-y-6">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Create New Project</h2>
              <p className="mt-1 text-xs text-slate-500">Provide details to construct your dynamic metadata schema.</p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">Project Name *</label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="My SaaS App"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-800 placeholder:text-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">Description</label>
                <textarea
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Describe the application features..."
                  rows={3}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-800 placeholder:text-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:bg-white resize-none"
                />
              </div>

              <div className="pt-2">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={useDemo}
                    onChange={(e) => setUseDemo(e.target.checked)}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-xs font-semibold text-slate-700">Include demo configuration (Task Manager)</span>
                </label>
                <p className="ml-7 mt-1 text-[10px] text-slate-400">
                  Starts with pre-configured task boards, analytics layouts, and default data entities.
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setShowNewModal(false)}
                className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={createProject}
                disabled={creating || !newName.trim()}
                className="rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white shadow-md shadow-blue-500/10 transition-all hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {creating ? "Creating..." : "Create Project"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
