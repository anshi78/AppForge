"use client";

import React, { useState } from "react";

interface WorkflowBuilderProps {
  projectId: string;
  entities: Array<{ name: string; displayName?: string }>;
  onSave?: (workflow: WorkflowData) => void;
}

interface WorkflowData {
  name: string;
  description: string;
  trigger: { type: string; entity?: string };
  conditions: Array<{ field: string; operator: string; value: string }>;
  actions: Array<{ type: string; config: Record<string, unknown> }>;
  enabled: boolean;
}

const TRIGGER_TYPES = [
  { value: "on_create", label: "On Record Create", icon: "➕" },
  { value: "on_update", label: "On Record Update", icon: "✏️" },
  { value: "on_delete", label: "On Record Delete", icon: "🗑️" },
  { value: "manual", label: "Manual Trigger", icon: "👆" },
];

const ACTION_TYPES = [
  { value: "log", label: "Log Message", icon: "📝" },
  { value: "create_record", label: "Create Record", icon: "➕" },
  { value: "update_record", label: "Update Record", icon: "✏️" },
  { value: "send_notification", label: "Send Notification", icon: "🔔" },
  { value: "webhook", label: "Call Webhook", icon: "🌐" },
  { value: "transform_data", label: "Transform Data", icon: "🔄" },
];

const OPERATORS = [
  { value: "eq", label: "equals" },
  { value: "neq", label: "not equals" },
  { value: "gt", label: "greater than" },
  { value: "gte", label: "greater or equal" },
  { value: "lt", label: "less than" },
  { value: "lte", label: "less or equal" },
  { value: "contains", label: "contains" },
  { value: "not_contains", label: "not contains" },
];

export default function WorkflowBuilder({ projectId, entities, onSave }: WorkflowBuilderProps) {
  const [workflow, setWorkflow] = useState<WorkflowData>({
    name: "",
    description: "",
    trigger: { type: "manual" },
    conditions: [],
    actions: [{ type: "log", config: { message: "Workflow executed" } }],
    enabled: true,
  });
  const [saving, setSaving] = useState(false);

  const addCondition = () => {
    setWorkflow((prev) => ({
      ...prev,
      conditions: [...prev.conditions, { field: "", operator: "eq", value: "" }],
    }));
  };

  const removeCondition = (index: number) => {
    setWorkflow((prev) => ({
      ...prev,
      conditions: prev.conditions.filter((_, i) => i !== index),
    }));
  };

  const addAction = () => {
    setWorkflow((prev) => ({
      ...prev,
      actions: [...prev.actions, { type: "log", config: { message: "" } }],
    }));
  };

  const removeAction = (index: number) => {
    setWorkflow((prev) => ({
      ...prev,
      actions: prev.actions.filter((_, i) => i !== index),
    }));
  };

  const handleSave = async () => {
    if (!workflow.name.trim()) return;

    setSaving(true);
    try {
      const res = await fetch(`/api/projects/${projectId}/workflows`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(workflow),
      });

      const data = await res.json();
      if (data.success) {
        onSave?.(workflow);
      }
    } catch (err) {
      console.error("Failed to save workflow:", err);
    } finally {
      setSaving(false);
    }
  };

  const inputClass = "w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white focus:border-indigo-500/50 focus:outline-none";

  return (
    <div className="glass-card rounded-2xl p-6 space-y-6">
      <h3 className="text-lg font-semibold text-white">Create Workflow</h3>

      {/* Basic Info */}
      <div className="space-y-3">
        <input
          type="text"
          placeholder="Workflow name"
          value={workflow.name}
          onChange={(e) => setWorkflow((prev) => ({ ...prev, name: e.target.value }))}
          className={inputClass}
        />
        <textarea
          placeholder="Description (optional)"
          value={workflow.description}
          onChange={(e) => setWorkflow((prev) => ({ ...prev, description: e.target.value }))}
          className={`${inputClass} resize-none`}
          rows={2}
        />
      </div>

      {/* Trigger */}
      <div>
        <h4 className="text-sm font-semibold text-gray-300 mb-2">Trigger</h4>
        <div className="grid grid-cols-2 gap-2">
          {TRIGGER_TYPES.map((trigger) => (
            <button
              key={trigger.value}
              onClick={() => setWorkflow((prev) => ({ ...prev, trigger: { ...prev.trigger, type: trigger.value } }))}
              className={`flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium transition-all border
                ${workflow.trigger.type === trigger.value
                  ? "border-indigo-500/30 bg-indigo-500/10 text-indigo-300"
                  : "border-white/5 bg-white/[0.02] text-gray-400 hover:bg-white/5"
                }`}
            >
              <span>{trigger.icon}</span>
              {trigger.label}
            </button>
          ))}
        </div>

        {workflow.trigger.type !== "manual" && (
          <select
            value={workflow.trigger.entity || ""}
            onChange={(e) => setWorkflow((prev) => ({ ...prev, trigger: { ...prev.trigger, entity: e.target.value } }))}
            className={`${inputClass} mt-3`}
          >
            <option value="">Select entity...</option>
            {entities.map((e) => (
              <option key={e.name} value={e.name}>{e.displayName || e.name}</option>
            ))}
          </select>
        )}
      </div>

      {/* Conditions */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <h4 className="text-sm font-semibold text-gray-300">Conditions</h4>
          <button onClick={addCondition} className="text-xs text-indigo-400 hover:text-indigo-300">+ Add condition</button>
        </div>
        {workflow.conditions.length === 0 ? (
          <p className="text-xs text-gray-500">No conditions — workflow will always execute</p>
        ) : (
          <div className="space-y-2">
            {workflow.conditions.map((cond, i) => (
              <div key={i} className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Field"
                  value={cond.field}
                  onChange={(e) => {
                    const conditions = [...workflow.conditions];
                    conditions[i] = { ...cond, field: e.target.value };
                    setWorkflow((prev) => ({ ...prev, conditions }));
                  }}
                  className={`${inputClass} flex-1`}
                />
                <select
                  value={cond.operator}
                  onChange={(e) => {
                    const conditions = [...workflow.conditions];
                    conditions[i] = { ...cond, operator: e.target.value };
                    setWorkflow((prev) => ({ ...prev, conditions }));
                  }}
                  className={`${inputClass} w-36`}
                >
                  {OPERATORS.map((op) => (
                    <option key={op.value} value={op.value}>{op.label}</option>
                  ))}
                </select>
                <input
                  type="text"
                  placeholder="Value"
                  value={cond.value}
                  onChange={(e) => {
                    const conditions = [...workflow.conditions];
                    conditions[i] = { ...cond, value: e.target.value };
                    setWorkflow((prev) => ({ ...prev, conditions }));
                  }}
                  className={`${inputClass} flex-1`}
                />
                <button onClick={() => removeCondition(i)} className="p-1 text-red-400/60 hover:text-red-400">
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Actions */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <h4 className="text-sm font-semibold text-gray-300">Actions</h4>
          <button onClick={addAction} className="text-xs text-indigo-400 hover:text-indigo-300">+ Add action</button>
        </div>
        <div className="space-y-3">
          {workflow.actions.map((action, i) => (
            <div key={i} className="rounded-xl border border-white/5 bg-white/[0.02] p-4">
              <div className="flex items-center justify-between mb-3">
                <select
                  value={action.type}
                  onChange={(e) => {
                    const actions = [...workflow.actions];
                    actions[i] = { type: e.target.value, config: {} };
                    setWorkflow((prev) => ({ ...prev, actions }));
                  }}
                  className={inputClass}
                >
                  {ACTION_TYPES.map((at) => (
                    <option key={at.value} value={at.value}>{at.icon} {at.label}</option>
                  ))}
                </select>
                <button onClick={() => removeAction(i)} className="ml-2 p-1 text-red-400/60 hover:text-red-400">
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* Action Config */}
              {action.type === "log" && (
                <input
                  type="text"
                  placeholder="Log message"
                  value={String(action.config.message || "")}
                  onChange={(e) => {
                    const actions = [...workflow.actions];
                    actions[i] = { ...action, config: { ...action.config, message: e.target.value } };
                    setWorkflow((prev) => ({ ...prev, actions }));
                  }}
                  className={inputClass}
                />
              )}
              {action.type === "webhook" && (
                <input
                  type="url"
                  placeholder="Webhook URL"
                  value={String(action.config.url || "")}
                  onChange={(e) => {
                    const actions = [...workflow.actions];
                    actions[i] = { ...action, config: { ...action.config, url: e.target.value } };
                    setWorkflow((prev) => ({ ...prev, actions }));
                  }}
                  className={inputClass}
                />
              )}
              {action.type === "send_notification" && (
                <div className="space-y-2">
                  <input
                    type="text"
                    placeholder="Notification title"
                    value={String(action.config.title || "")}
                    onChange={(e) => {
                      const actions = [...workflow.actions];
                      actions[i] = { ...action, config: { ...action.config, title: e.target.value } };
                      setWorkflow((prev) => ({ ...prev, actions }));
                    }}
                    className={inputClass}
                  />
                  <input
                    type="text"
                    placeholder="Notification message"
                    value={String(action.config.message || "")}
                    onChange={(e) => {
                      const actions = [...workflow.actions];
                      actions[i] = { ...action, config: { ...action.config, message: e.target.value } };
                      setWorkflow((prev) => ({ ...prev, actions }));
                    }}
                    className={inputClass}
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Enable Toggle */}
      <label className="flex items-center gap-3 cursor-pointer">
        <input
          type="checkbox"
          checked={workflow.enabled}
          onChange={(e) => setWorkflow((prev) => ({ ...prev, enabled: e.target.checked }))}
          className="rounded border-gray-600"
        />
        <span className="text-sm text-gray-300">Enabled</span>
      </label>

      {/* Save */}
      <button
        onClick={handleSave}
        disabled={saving || !workflow.name.trim()}
        className="w-full rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 px-5 py-3 
                   text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 
                   transition-all hover:shadow-indigo-500/40 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {saving ? "Creating..." : "Create Workflow"}
      </button>
    </div>
  );
}
