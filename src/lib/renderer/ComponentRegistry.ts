"use client";

import React from "react";
import dynamic from "next/dynamic";
import type { ComponentConfig } from "@/lib/types/config";

// Dynamically import components to enable code splitting
const DynamicForm = dynamic(() => import("@/components/dynamic/DynamicForm"), { ssr: false });
const DynamicTable = dynamic(() => import("@/components/dynamic/DynamicTable"), { ssr: false });
const DashboardWidget = dynamic(() => import("@/components/dynamic/DashboardWidget"), { ssr: false });
const DynamicChart = dynamic(() => import("@/components/dynamic/DynamicChart"), { ssr: false });
const UnknownComponent = dynamic(() => import("@/components/dynamic/UnknownComponent"), { ssr: false });

// ─── Component Registry ────────────────────────────────────────────────────────
// Maps component type strings to React components.
// Unknown types gracefully fall back to UnknownComponent.

type ComponentType = React.ComponentType<{
  config: ComponentConfig;
  projectId: string;
}>;

const REGISTRY: Record<string, ComponentType> = {
  form: DynamicForm as ComponentType,
  table: DynamicTable as ComponentType,
  dashboard: DashboardWidget as ComponentType,
  stats: DashboardWidget as ComponentType,
  chart: DynamicChart as ComponentType,
  list: DynamicTable as ComponentType,
};

/**
 * Lookup a component by type string.
 * Returns UnknownComponent for unregistered types — never returns null.
 */
export function getComponent(type: string): ComponentType {
  const normalized = type?.toLowerCase?.() || "unknown";
  return REGISTRY[normalized] || (UnknownComponent as ComponentType);
}

/**
 * Check if a component type is registered.
 */
export function isKnownComponent(type: string): boolean {
  return type?.toLowerCase?.() in REGISTRY;
}

/**
 * Get all registered component type names.
 */
export function getRegisteredTypes(): string[] {
  return Object.keys(REGISTRY);
}

/**
 * Register a custom component type at runtime.
 */
export function registerComponent(type: string, component: ComponentType): void {
  REGISTRY[type.toLowerCase()] = component;
}

export default REGISTRY;
