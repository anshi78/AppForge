"use client";

import React, { useState, useEffect } from "react";
import type { ComponentConfig, AppConfig } from "@/lib/types/config";

interface DashboardWidgetProps {
  config: ComponentConfig;
  projectId: string;
}

export default function DashboardWidget({ config, projectId }: DashboardWidgetProps) {
  const [stats, setStats] = useState<{ label: string; value: string | number; icon?: string; change?: string }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, [config, projectId]);

  const loadStats = async () => {
    setLoading(true);
    try {
      // Fetch project config to get entity info
      const configRes = await fetch(`/api/projects/${projectId}/config`);
      const configData = await configRes.json();

      if (!configData.success) {
        setLoading(false);
        return;
      }

      const appConfig = configData.data.config as AppConfig;
      const entityStats: typeof stats = [];

      // Generate stats for each entity or specific entity
      const targetEntities = config.entity
        ? appConfig.entities.filter((e) => e.name === config.entity)
        : appConfig.entities;

      for (const entity of targetEntities) {
        try {
          const res = await fetch(
            `/api/projects/${projectId}/entities/${entity.name}?pageSize=1`
          );
          const data = await res.json();

          entityStats.push({
            label: entity.displayName || entity.name,
            value: data.meta?.total || 0,
            icon: entity.icon || "📊",
          });
        } catch {
          entityStats.push({
            label: entity.displayName || entity.name,
            value: "—",
            icon: entity.icon || "📊",
          });
        }
      }

      setStats(entityStats);
    } catch (err) {
      console.error("Failed to load stats:", err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="glass-card animate-pulse rounded-2xl p-6">
            <div className="h-4 w-1/3 rounded bg-white/10" />
            <div className="mt-4 h-8 w-1/2 rounded bg-white/10" />
          </div>
        ))}
      </div>
    );
  }

  if (stats.length === 0) {
    return (
      <div className="glass-card rounded-2xl p-6">
        <p className="text-sm text-gray-400">No entities configured for dashboard.</p>
      </div>
    );
  }

  const colors = [
    "from-indigo-50 to-white border-indigo-100",
    "from-violet-50 to-white border-violet-100",
    "from-emerald-50 to-white border-emerald-100",
    "from-amber-50 to-white border-amber-100",
    "from-rose-50 to-white border-rose-100",
    "from-cyan-50 to-white border-cyan-100",
  ];

  const textColors = [
    "text-indigo-600",
    "text-violet-600",
    "text-emerald-600",
    "text-amber-600",
    "text-rose-600",
    "text-cyan-600",
  ];

  return (
    <div>
      {config.title && (
        <h3 className="mb-4 text-lg font-semibold text-slate-900">{config.title}</h3>
      )}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat, index) => (
          <div
            key={stat.label}
            className={`group relative overflow-hidden rounded-2xl border bg-gradient-to-br p-6 shadow-sm
                        transition-all duration-300 hover:scale-[1.02] hover:shadow-md
                        ${colors[index % colors.length]}`}
          >
            {/* Decorative glow */}
            <div className="absolute -right-4 -top-4 h-24 w-24 rounded-full bg-slate-500/5 blur-2xl 
                            transition-all group-hover:bg-slate-500/10" />

            <div className="relative">
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">{stat.label}</p>
              <p className={`mt-2 text-3xl font-bold ${textColors[index % textColors.length]}`}>
                {typeof stat.value === "number" ? stat.value.toLocaleString() : stat.value}
              </p>
              {stat.change && (
                <p className="mt-2 text-xs text-emerald-600">
                  {stat.change}
                </p>
              )}
            </div>

            {stat.icon && (
              <span className="absolute right-4 top-4 text-2xl opacity-40">{stat.icon}</span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
