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
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <p className="text-sm font-semibold text-amber-600">⚠ Table component requires an entity reference.</p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm">
      {/* Header */}
      <div className="flex flex-wrap gap-4 items-center justify-between border-b border-slate-100 px-6 py-4">
        <h3 className="text-base font-bold text-slate-900">
          {config.title || config.entity}
        </h3>
        <div className="flex items-center gap-2">
          <div className="relative">
            <svg className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              placeholder="Search..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-9 pr-3 text-xs text-slate-800 
                         placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/10"
            />
          </div>
          <button
            onClick={fetchRecords}
            className="rounded-lg border border-slate-200 bg-white p-2 text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-800"
          >
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50/50">
              {fields.map((field) => (
                <th
                  key={field.name}
                  onClick={() => handleSort(field.name)}
                  className="cursor-pointer px-6 py-3 text-left text-[10px] font-bold uppercase tracking-wider text-slate-400 
                             transition-colors hover:text-slate-700"
                >
                  <span className="flex items-center gap-1">
                    {field.label || field.name}
                    {sortBy === field.name && (
                      <span className="text-blue-600">{sortOrder === "asc" ? "↑" : "↓"}</span>
                    )}
                  </span>
                </th>
              ))}
              <th className="px-6 py-3 text-right text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={`skeleton-${i}`} className="animate-pulse">
                  {fields.map((field) => (
                    <td key={field.name} className="px-6 py-4">
                      <div className="h-4 rounded bg-slate-100" style={{ width: `${60 + Math.random() * 40}%` }} />
                    </td>
                  ))}
                  <td className="px-6 py-4">
                    <div className="ml-auto h-4 w-12 rounded bg-slate-100" />
                  </td>
                </tr>
              ))
            ) : records.length === 0 ? (
              <tr>
                <td colSpan={fields.length + 1} className="px-6 py-12 text-center">
                  <div className="flex flex-col items-center gap-2">
                    <svg className="h-10 w-10 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                    </svg>
                    <p className="text-xs font-semibold text-slate-400">No records found</p>
                  </div>
                </td>
              </tr>
            ) : (
              records.map((record) => (
                <tr key={record.id} className="transition-colors hover:bg-slate-50/40">
                  {fields.map((field) => (
                    <td key={field.name} className="whitespace-nowrap px-6 py-4 text-xs font-medium text-slate-700">
                      <CellRenderer value={record[field.name]} type={field.type} options={field.options} />
                    </td>
                  ))}
                  <td className="whitespace-nowrap px-6 py-4 text-right text-xs">
                    <button
                      onClick={() => handleDelete(record.id)}
                      className="text-red-500/70 transition-colors hover:text-red-600 font-bold"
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
        <div className="flex items-center justify-between border-t border-slate-100 px-6 py-3 bg-slate-50/30">
          <p className="text-[10px] font-medium text-slate-400">
            Showing {(meta.page - 1) * meta.pageSize + 1}–{Math.min(meta.page * meta.pageSize, meta.total)} of {meta.total}
          </p>
          <div className="flex gap-1">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[10px] font-bold text-slate-600 transition-colors 
                         hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed"
            >
              Previous
            </button>
            <button
              disabled={page >= meta.totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[10px] font-bold text-slate-600 transition-colors 
                         hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed"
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

interface CellRendererProps {
  value: unknown;
  type: string;
  options?: Array<{ value: string; label: string; color?: string }>;
}

function CellRenderer({ value, type, options }: CellRendererProps) {
  if (value === null || value === undefined) {
    return <span className="text-slate-300">—</span>;
  }

  switch (type) {
    case "boolean":
      return (
        <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold border ${
          value 
            ? "bg-emerald-50 text-emerald-700 border-emerald-200/50" 
            : "bg-slate-50 text-slate-500 border-slate-200/50"
        }`}>
          {value ? "Yes" : "No"}
        </span>
      );

    case "select":
      const option = options?.find((o) => o.value === value);
      return (
        <span className="inline-flex items-center rounded-full bg-blue-50 px-2.5 py-0.5 text-[10px] font-bold text-blue-700 border border-blue-200/50">
          {option?.label || String(value)}
        </span>
      );

    case "email":
      return (
        <a href={`mailto:${value}`} className="text-blue-600 hover:underline">
          {String(value)}
        </a>
      );

    case "url":
      return (
        <a href={String(value)} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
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
          <span className="h-4 w-4 rounded-full border border-slate-200" style={{ backgroundColor: String(value) }} />
          {String(value)}
        </span>
      );

    case "multiselect":
      if (!Array.isArray(value)) return <span>{String(value)}</span>;
      return (
        <span className="flex flex-wrap gap-1">
          {(value as string[]).map((v) => (
            <span key={v} className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700 border border-indigo-200/50">
              {options?.find((o) => o.value === v)?.label || v}
            </span>
          ))}
        </span>
      );

    default:
      return <span>{String(value)}</span>;
  }
}
