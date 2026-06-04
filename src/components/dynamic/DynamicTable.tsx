"use client";

import React, { useState, useEffect, useCallback } from "react";
import type { ComponentConfig, FieldConfig, EntityConfig, AppConfig, PaginationMeta } from "@/lib/types/config";

interface DynamicTableProps {
  config: ComponentConfig;
  projectId: string;
}

interface TableRecord {
  id: string;
  [key: string]: unknown;
}

export default function DynamicTable({ config, projectId }: DynamicTableProps) {
  const [fields, setFields] = useState<FieldConfig[]>([]);
  const [records, setRecords] = useState<TableRecord[]>([]);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [sortBy, setSortBy] = useState<string>("createdAt");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [search, setSearch] = useState("");

  // Fetch entity schema
  useEffect(() => {
    if (!config.entity) return;

    fetch(`/api/projects/${projectId}/config`)
      .then((r) => r.json())
      .then((res) => {
        if (res.success) {
          const appConfig = res.data.config as AppConfig;
          const entity = appConfig.entities?.find(
            (e: EntityConfig) => e.name === config.entity
          );
          if (entity) {
            setFields(entity.fields.filter((f: FieldConfig) => !f.hidden));
          }
        }
      })
      .catch(console.error);
  }, [config.entity, projectId]);

  // Fetch records
  const fetchRecords = useCallback(async () => {
    if (!config.entity) return;

    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: "20",
        sortBy,
        sortOrder,
        ...(search ? { search } : {}),
      });

      const res = await fetch(
        `/api/projects/${projectId}/entities/${config.entity}?${params}`
      );
      const data = await res.json();

      if (data.success) {
        setRecords(data.data || []);
        setMeta(data.meta || null);
      }
    } catch (err) {
      console.error("Failed to fetch records:", err);
    } finally {
      setLoading(false);
    }
  }, [config.entity, projectId, page, sortBy, sortOrder, search]);

  useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

  const handleSort = (field: string) => {
    if (sortBy === field) {
      setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(field);
      setSortOrder("asc");
    }
  };

  const handleDelete = async (recordId: string) => {
    if (!config.entity) return;
    if (!confirm("Are you sure you want to delete this record?")) return;

    try {
      await fetch(
        `/api/projects/${projectId}/entities/${config.entity}/${recordId}`,
        { method: "DELETE" }
      );
      fetchRecords();
    } catch (err) {
      console.error("Failed to delete:", err);
    }
  };

  if (!config.entity) {
    return (
      <div className="glass-card rounded-2xl p-6">
        <p className="text-sm text-amber-400/80">⚠ Table component requires an entity reference.</p>
      </div>
    );
  }

  return (
    <div className="glass-card rounded-2xl overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/5 px-6 py-4">
        <h3 className="text-lg font-semibold text-white">
          {config.title || config.entity}
        </h3>
        <div className="flex items-center gap-3">
          <div className="relative">
            <svg className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              placeholder="Search..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="rounded-xl border border-white/10 bg-white/5 py-2 pl-10 pr-4 text-sm text-white 
                         placeholder:text-gray-500 focus:border-indigo-500/50 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
          <button
            onClick={fetchRecords}
            className="rounded-xl bg-white/5 p-2 text-gray-400 transition-colors hover:bg-white/10 hover:text-white"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-white/5">
              {fields.map((field) => (
                <th
                  key={field.name}
                  onClick={() => handleSort(field.name)}
                  className="cursor-pointer px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-400 
                             transition-colors hover:text-gray-200"
                >
                  <span className="flex items-center gap-1">
                    {field.label || field.name}
                    {sortBy === field.name && (
                      <span className="text-indigo-400">{sortOrder === "asc" ? "↑" : "↓"}</span>
                    )}
                  </span>
                </th>
              ))}
              <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wider text-gray-400">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {loading ? (
              // Loading skeleton
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={`skeleton-${i}`} className="animate-pulse">
                  {fields.map((field) => (
                    <td key={field.name} className="px-6 py-4">
                      <div className="h-4 rounded bg-white/5" style={{ width: `${60 + Math.random() * 40}%` }} />
                    </td>
                  ))}
                  <td className="px-6 py-4">
                    <div className="ml-auto h-4 w-16 rounded bg-white/5" />
                  </td>
                </tr>
              ))
            ) : records.length === 0 ? (
              <tr>
                <td colSpan={fields.length + 1} className="px-6 py-12 text-center">
                  <div className="flex flex-col items-center gap-2">
                    <svg className="h-12 w-12 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                    </svg>
                    <p className="text-sm text-gray-500">No records found</p>
                  </div>
                </td>
              </tr>
            ) : (
              records.map((record) => (
                <tr key={record.id} className="transition-colors hover:bg-white/[0.02]">
                  {fields.map((field) => (
                    <td key={field.name} className="whitespace-nowrap px-6 py-4 text-sm text-gray-300">
                      <CellRenderer value={record[field.name]} type={field.type} options={field.options} />
                    </td>
                  ))}
                  <td className="whitespace-nowrap px-6 py-4 text-right text-sm">
                    <button
                      onClick={() => handleDelete(record.id)}
                      className="text-red-400/60 transition-colors hover:text-red-400"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {meta && meta.totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-white/5 px-6 py-3">
          <p className="text-xs text-gray-500">
            Showing {(meta.page - 1) * meta.pageSize + 1}–{Math.min(meta.page * meta.pageSize, meta.total)} of {meta.total}
          </p>
          <div className="flex gap-1">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="rounded-lg bg-white/5 px-3 py-1.5 text-xs text-gray-400 transition-colors 
                         hover:bg-white/10 disabled:opacity-30"
            >
              Previous
            </button>
            <button
              disabled={page >= meta.totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-lg bg-white/5 px-3 py-1.5 text-xs text-gray-400 transition-colors 
                         hover:bg-white/10 disabled:opacity-30"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Cell Renderer ─────────────────────────────────────────────────────────────

function CellRenderer({
  value,
  type,
  options,
}: {
  value: unknown;
  type: string;
  options?: Array<{ value: string; label: string; color?: string }>;
}) {
  if (value === null || value === undefined) {
    return <span className="text-gray-600">—</span>;
  }

  switch (type) {
    case "boolean":
      return (
        <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
          value ? "bg-emerald-500/10 text-emerald-400" : "bg-gray-500/10 text-gray-400"
        }`}>
          {value ? "Yes" : "No"}
        </span>
      );

    case "select":
      const option = options?.find((o) => o.value === value);
      return (
        <span className="inline-flex items-center rounded-full bg-indigo-500/10 px-2.5 py-0.5 text-xs font-medium text-indigo-300">
          {option?.label || String(value)}
        </span>
      );

    case "email":
      return (
        <a href={`mailto:${value}`} className="text-indigo-400 hover:underline">
          {String(value)}
        </a>
      );

    case "url":
      return (
        <a href={String(value)} target="_blank" rel="noopener noreferrer" className="text-indigo-400 hover:underline">
          {String(value).replace(/^https?:\/\//, "").slice(0, 30)}
        </a>
      );

    case "date":
    case "datetime":
      try {
        return <span>{new Date(String(value)).toLocaleDateString()}</span>;
      } catch {
        return <span>{String(value)}</span>;
      }

    case "color":
      return (
        <span className="flex items-center gap-2">
          <span className="h-4 w-4 rounded-full border border-white/10" style={{ backgroundColor: String(value) }} />
          {String(value)}
        </span>
      );

    case "multiselect":
      if (!Array.isArray(value)) return <span>{String(value)}</span>;
      return (
        <span className="flex flex-wrap gap-1">
          {(value as string[]).map((v) => (
            <span key={v} className="rounded-full bg-violet-500/10 px-2 py-0.5 text-xs text-violet-300">
              {options?.find((o) => o.value === v)?.label || v}
            </span>
          ))}
        </span>
      );

    default:
      return <span>{String(value)}</span>;
  }
}
