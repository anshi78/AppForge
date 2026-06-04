"use client";

import React from "react";
import { getComponent } from "./ComponentRegistry";
import { ErrorBoundary } from "./ErrorBoundary";
import type { ComponentConfig, LayoutConfig, PageConfig } from "@/lib/types/config";

interface RenderEngineProps {
  page: PageConfig;
  projectId: string;
}

/**
 * Core Rendering Engine
 * Takes a PageConfig and recursively renders all components.
 * Each component is wrapped in an ErrorBoundary for isolation.
 */
export function RenderEngine({ page, projectId }: RenderEngineProps) {
  const layout = page.layout || { type: "single" };

  return (
    <div className="animate-fadeIn">
      {page.title && (
        <h1 className="mb-6 text-2xl font-bold text-slate-900">{page.title}</h1>
      )}
      <LayoutRenderer layout={layout}>
        {page.components
          .filter((c) => c.visible !== false)
          .map((component, index) => (
            <ComponentRenderer
              key={component.id || `component-${index}`}
              config={component}
              projectId={projectId}
            />
          ))}
      </LayoutRenderer>
    </div>
  );
}

/**
 * Renders a layout container based on layout type.
 */
function LayoutRenderer({
  layout,
  children,
}: {
  layout: LayoutConfig;
  children: React.ReactNode;
}) {
  const gap = layout.gap || "1.5rem";
  const padding = layout.padding || "0";

  switch (layout.type) {
    case "grid":
      return (
        <div
          className="grid"
          style={{
            gridTemplateColumns: `repeat(${layout.columns || 2}, minmax(0, 1fr))`,
            gap,
            padding,
          }}
        >
          {children}
        </div>
      );

    case "sidebar":
      return (
        <div className="flex gap-6" style={{ padding }}>
          <div className="w-80 flex-shrink-0 space-y-4">
            {React.Children.toArray(children).slice(0, 1)}
          </div>
          <div className="flex-1 space-y-4">
            {React.Children.toArray(children).slice(1)}
          </div>
        </div>
      );

    case "split":
      return (
        <div className="grid grid-cols-2 gap-6" style={{ padding }}>
          {children}
        </div>
      );

    case "tabs":
      return (
        <TabLayout>{children}</TabLayout>
      );

    case "single":
    default:
      return (
        <div className="space-y-6" style={{ padding }}>
          {children}
        </div>
      );
  }
}

/**
 * Tab layout — renders children as switchable tabs.
 */
function TabLayout({ children }: { children: React.ReactNode }) {
  const [activeTab, setActiveTab] = React.useState(0);
  const childArray = React.Children.toArray(children);

  return (
    <div>
      <div className="mb-4 flex gap-1 rounded-xl bg-white/5 p-1">
        {childArray.map((_, index) => (
          <button
            key={index}
            onClick={() => setActiveTab(index)}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition-all
              ${activeTab === index
                ? "bg-indigo-500/20 text-indigo-300 shadow-sm"
                : "text-gray-400 hover:text-gray-200"
              }`}
          >
            Tab {index + 1}
          </button>
        ))}
      </div>
      <div className="animate-fadeIn">
        {childArray[activeTab]}
      </div>
    </div>
  );
}

/**
 * Renders a single component with error boundary isolation.
 */
function ComponentRenderer({
  config,
  projectId,
}: {
  config: ComponentConfig;
  projectId: string;
}) {
  const Component = getComponent(config.type);

  return (
    <ErrorBoundary componentName={config.type}>
      <div
        className="transition-all duration-200"
        style={config.style as React.CSSProperties}
      >
        <Component config={config} projectId={projectId} />
        {/* Render children recursively */}
        {config.children && config.children.length > 0 && (
          <div className="mt-4 space-y-4 pl-4">
            {config.children.map((child, index) => (
              <ComponentRenderer
                key={child.id || `child-${index}`}
                config={child}
                projectId={projectId}
              />
            ))}
          </div>
        )}
      </div>
    </ErrorBoundary>
  );
}

export default RenderEngine;
