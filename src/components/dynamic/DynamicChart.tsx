"use client";

import React, { useState, useEffect } from "react";
import type { ComponentConfig, ChartConfig } from "@/lib/types/config";

interface DynamicChartProps {
  config: ComponentConfig;
  projectId: string;
}

export default function DynamicChart({ config, projectId }: DynamicChartProps) {
  const [data, setData] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);

  const chartConfig = (config.props || {}) as unknown as ChartConfig;
  const chartType = chartConfig.chartType || "bar";

  useEffect(() => {
    if (!config.entity) {
      setLoading(false);
      return;
    }

    fetch(`/api/projects/${projectId}/entities/${config.entity}?pageSize=100`)
      .then((r) => r.json())
      .then((res) => {
        if (res.success) {
          setData(res.data || []);
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [config.entity, projectId]);

  if (loading) {
    return (
      <div className="glass-card animate-pulse rounded-2xl p-6">
        <div className="h-4 w-1/4 rounded bg-white/10" />
        <div className="mt-6 h-48 rounded-xl bg-white/5" />
      </div>
    );
  }

  if (!config.entity) {
    return (
      <div className="glass-card rounded-2xl p-6">
        <p className="text-sm text-amber-400/80">⚠ Chart component requires an entity reference.</p>
      </div>
    );
  }

  // Simple SVG chart implementation (no external dependency needed)
  return (
    <div className="glass-card rounded-2xl p-6">
      {config.title && (
        <h3 className="mb-4 text-lg font-semibold text-slate-900">{config.title}</h3>
      )}

      {data.length === 0 ? (
        <div className="flex h-48 items-center justify-center">
          <p className="text-sm text-gray-500">No data available for chart</p>
        </div>
      ) : (
        <div className="h-64">
          {chartType === "bar" && <BarChart data={data} config={chartConfig} />}
          {chartType === "pie" && <PieChart data={data} config={chartConfig} />}
          {chartType === "line" && <LineChart data={data} config={chartConfig} />}
          {chartType !== "bar" && chartType !== "pie" && chartType !== "line" && (
            <BarChart data={data} config={chartConfig} />
          )}
        </div>
      )}
    </div>
  );
}

// ─── Simple SVG Charts ─────────────────────────────────────────────────────────

function BarChart({ data, config }: { data: Record<string, unknown>[]; config: ChartConfig }) {
  const xKey = config.xAxis || Object.keys(data[0] || {}).find((k) => typeof data[0][k] === "string") || "id";
  const yKey = config.yAxis || config.dataKey || Object.keys(data[0] || {}).find((k) => typeof data[0][k] === "number") || "";

  if (!yKey) {
    return <p className="text-sm text-gray-500">No numeric field found for chart</p>;
  }

  const values = data.map((d) => Number(d[yKey]) || 0);
  const maxVal = Math.max(...values, 1);
  const barWidth = Math.max(20, Math.min(60, 600 / data.length));

  return (
    <svg viewBox={`0 0 ${Math.max(data.length * (barWidth + 8), 300)} 250`} className="h-full w-full">
      {data.map((d, i) => {
        const val = Number(d[yKey]) || 0;
        const height = (val / maxVal) * 200;
        const x = i * (barWidth + 8) + 20;
        const colors = config.colors || ["#6366f1", "#8b5cf6", "#a78bfa", "#c4b5fd"];
        const color = colors[i % colors.length];

        return (
          <g key={i}>
            <rect
              x={x}
              y={220 - height}
              width={barWidth}
              height={height}
              rx={4}
              fill={color}
              opacity={0.8}
              className="transition-all duration-300 hover:opacity-100"
            />
            <text
              x={x + barWidth / 2}
              y={240}
              textAnchor="middle"
              className="fill-gray-500 text-[10px]"
            >
              {String(d[xKey] || "").slice(0, 8)}
            </text>
            <text
              x={x + barWidth / 2}
              y={215 - height}
              textAnchor="middle"
              className="fill-gray-400 text-[10px]"
            >
              {val}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function PieChart({ data, config }: { data: Record<string, unknown>[]; config: ChartConfig }) {
  const dataKey = config.dataKey || Object.keys(data[0] || {}).find((k) => typeof data[0][k] === "number") || "";
  const labelKey = config.xAxis || Object.keys(data[0] || {}).find((k) => typeof data[0][k] === "string") || "id";

  if (!dataKey) {
    return <p className="text-sm text-gray-500">No numeric field found for chart</p>;
  }

  const values = data.map((d) => Number(d[dataKey]) || 0);
  const total = values.reduce((a, b) => a + b, 0) || 1;
  const colors = config.colors || ["#6366f1", "#8b5cf6", "#ec4899", "#f59e0b", "#10b981", "#06b6d4"];

  let currentAngle = 0;

  return (
    <div className="flex items-center gap-8">
      <svg viewBox="0 0 200 200" className="h-48 w-48">
        {values.map((val, i) => {
          const angle = (val / total) * Math.PI * 2;
          const startAngle = currentAngle;
          currentAngle += angle;

          const x1 = 100 + 80 * Math.cos(startAngle);
          const y1 = 100 + 80 * Math.sin(startAngle);
          const x2 = 100 + 80 * Math.cos(startAngle + angle);
          const y2 = 100 + 80 * Math.sin(startAngle + angle);
          const largeArc = angle > Math.PI ? 1 : 0;

          return (
            <path
              key={i}
              d={`M 100 100 L ${x1} ${y1} A 80 80 0 ${largeArc} 1 ${x2} ${y2} Z`}
              fill={colors[i % colors.length]}
              opacity={0.8}
              className="transition-opacity hover:opacity-100"
              stroke="rgba(0,0,0,0.3)"
              strokeWidth="1"
            />
          );
        })}
      </svg>
      <div className="space-y-2">
        {data.slice(0, 6).map((d, i) => (
          <div key={i} className="flex items-center gap-2 text-xs">
            <span className="h-3 w-3 rounded-full" style={{ backgroundColor: colors[i % colors.length] }} />
            <span className="text-gray-400">
              {String(d[labelKey] || `Item ${i + 1}`).slice(0, 20)}
            </span>
            <span className="text-gray-500">({Number(d[dataKey]) || 0})</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function LineChart({ data, config }: { data: Record<string, unknown>[]; config: ChartConfig }) {
  const yKey = config.yAxis || config.dataKey || Object.keys(data[0] || {}).find((k) => typeof data[0][k] === "number") || "";

  if (!yKey) {
    return <p className="text-sm text-gray-500">No numeric field found for chart</p>;
  }

  const values = data.map((d) => Number(d[yKey]) || 0);
  const maxVal = Math.max(...values, 1);
  const width = 600;
  const height = 200;
  const stepX = width / Math.max(values.length - 1, 1);

  const points = values.map((v, i) => ({
    x: i * stepX + 20,
    y: height - (v / maxVal) * (height - 40) + 10,
  }));

  const pathD = points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");
  const areaD = `${pathD} L ${points[points.length - 1]?.x || 0} ${height + 10} L 20 ${height + 10} Z`;

  const color = config.colors?.[0] || "#6366f1";

  return (
    <svg viewBox={`0 0 ${width + 40} ${height + 30}`} className="h-full w-full">
      <defs>
        <linearGradient id="lineGradient" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity={0.3} />
          <stop offset="100%" stopColor={color} stopOpacity={0} />
        </linearGradient>
      </defs>
      <path d={areaD} fill="url(#lineGradient)" />
      <path d={pathD} fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      {points.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r={3} fill={color} className="transition-all hover:r-[5]" />
      ))}
    </svg>
  );
}
