"use client";

import React, { useState, useEffect } from "react";
import type { ComponentConfig, FieldConfig, EntityConfig, AppConfig } from "@/lib/types/config";
import { getFieldDefault } from "@/lib/validation/field-validators";

interface DynamicFormProps {
  config: ComponentConfig;
  projectId: string;
}

export default function DynamicForm({ config, projectId }: DynamicFormProps) {
  const [fields, setFields] = useState<FieldConfig[]>([]);
  const [formData, setFormData] = useState<Record<string, unknown>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  // Fetch entity schema
  useEffect(() => {
    if (!config.entity) return;

    setLoading(true);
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
            const defaults: Record<string, unknown> = {};
            entity.fields.forEach((f: FieldConfig) => {
              defaults[f.name] = f.defaultValue ?? getFieldDefault(f.type);
            });
            setFormData(defaults);
          }
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [config.entity, projectId]);

  const handleChange = (fieldName: string, value: unknown) => {
    setFormData((prev) => ({ ...prev, [fieldName]: value }));
    if (errors[fieldName]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[fieldName];
        return next;
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!config.entity) return;

    const newErrors: Record<string, string> = {};
    for (const field of fields) {
      if (field.required && !formData[field.name]) {
        newErrors[field.name] = `${field.label || field.name} is required`;
      }
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setSubmitting(true);
    setSuccess(false);

    try {
      const res = await fetch(`/api/projects/${projectId}/entities/${config.entity}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await res.json();

      if (data.success) {
        setSuccess(true);
        const defaults: Record<string, unknown> = {};
        fields.forEach((f) => {
          defaults[f.name] = f.defaultValue ?? getFieldDefault(f.type);
        });
        setFormData(defaults);
        setTimeout(() => setSuccess(false), 3000);
      } else if (data.error?.details?.errors) {
        const serverErrors: Record<string, string> = {};
        (data.error.details.errors as Array<{ field: string; message: string }>).forEach(
          (err) => {
            serverErrors[err.field] = err.message;
          }
        );
        setErrors(serverErrors);
      }
    } catch (err) {
      console.error("Form submission error:", err);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm animate-pulse space-y-4">
        <div className="h-6 w-1/3 rounded-lg bg-slate-100" />
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="space-y-2">
              <div className="h-4 w-1/4 rounded bg-slate-50" />
              <div className="h-10 rounded-lg bg-slate-50" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!config.entity) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <p className="text-sm font-semibold text-amber-600">⚠ Form component requires an entity reference.</p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-6">
      {config.title && (
        <h3 className="text-lg font-bold text-slate-900 border-b border-slate-100 pb-3">{config.title}</h3>
      )}

      {success && (
        <div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs font-bold text-emerald-800 animate-fadeIn">
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
          Record created successfully!
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {fields.map((field) => (
          <FieldRenderer
            key={field.name}
            field={field}
            value={formData[field.name]}
            error={errors[field.name]}
            onChange={(val) => handleChange(field.name, val)}
          />
        ))}

        <button
          type="submit"
          disabled={submitting}
          className="mt-2 w-full rounded-xl bg-blue-600 px-6 py-3 
                     text-xs font-bold text-white shadow-md shadow-blue-500/10 
                     transition-colors hover:bg-blue-700
                     disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {submitting ? (
            <span className="flex items-center justify-center gap-2">
              <svg className="h-4 w-4 animate-spin text-white" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              Saving...
            </span>
          ) : (
            "Create Record"
          )}
        </button>
      </form>
    </div>
  );
}

// ─── Field Renderer ────────────────────────────────────────────────────────────

interface FieldRendererProps {
  field: FieldConfig;
  value: unknown;
  error?: string;
  onChange: (value: unknown) => void;
}

function FieldRenderer({ field, value, error, onChange }: FieldRendererProps) {
  const label = field.label || field.name;
  const inputClasses = `w-full rounded-xl bg-slate-50 border px-4 py-2.5 text-sm text-slate-800 
    placeholder:text-slate-400 transition-all duration-200 focus:outline-none focus:ring-2 focus:bg-white
    ${error
      ? "border-red-400 focus:ring-red-500/20 focus:border-red-500"
      : "border-slate-200 focus:border-blue-500 focus:ring-blue-500/20"
    }`;

  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
        {label}
        {field.required && <span className="ml-1 text-red-500">*</span>}
      </label>

      {field.description && (
        <p className="text-xs text-slate-400">{field.description}</p>
      )}

      {renderInput(field, value, onChange, inputClasses)}

      {error && (
        <p className="text-xs font-semibold text-red-600 animate-fadeIn">{error}</p>
      )}
    </div>
  );
}

function renderInput(
  field: FieldConfig,
  value: unknown,
  onChange: (value: unknown) => void,
  className: string
) {
  switch (field.type) {
    case "text":
      return (
        <textarea
          className={`${className} min-h-[100px] resize-y`}
          value={String(value || "")}
          placeholder={field.placeholder}
          readOnly={field.readOnly}
          onChange={(e) => onChange(e.target.value)}
        />
      );

    case "number":
      return (
        <input
          type="number"
          className={className}
          value={value as number || ""}
          placeholder={field.placeholder}
          readOnly={field.readOnly}
          min={field.validation?.min}
          max={field.validation?.max}
          onChange={(e) => onChange(e.target.value ? Number(e.target.value) : "")}
        />
      );

    case "boolean":
      return (
        <label className="flex items-center gap-3 cursor-pointer">
          <div className="relative">
            <input
              type="checkbox"
              checked={Boolean(value)}
              onChange={(e) => onChange(e.target.checked)}
              className="peer sr-only"
            />
            <div className="h-6 w-11 rounded-full bg-slate-200 peer-checked:bg-blue-600 transition-colors" />
            <div className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
          </div>
          <span className="text-xs font-semibold text-slate-700">{value ? "Yes" : "No"}</span>
        </label>
      );

    case "date":
      return (
        <input
          type="date"
          className={className}
          value={String(value || "").split("T")[0]}
          readOnly={field.readOnly}
          onChange={(e) => onChange(e.target.value)}
        />
      );

    case "datetime":
      return (
        <input
          type="datetime-local"
          className={className}
          value={String(value || "").slice(0, 16)}
          readOnly={field.readOnly}
          onChange={(e) => onChange(e.target.value)}
        />
      );

    case "select":
      return (
        <select
          className={`${className} cursor-pointer appearance-none bg-[url('data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2020%2020%22%20fill%3D%22none%22%3E%3Cpath%20d%3D%22M7%209l3%203%203-3%22%20stroke%3D%22%2364748b%22%20stroke-width%3D%221.5%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%2F%3E%3C%2Fsvg%3E')] bg-[length:1.25rem_1.25rem] bg-[right_0.5rem_center] bg-no-repeat pr-10`}
          value={String(value || "")}
          onChange={(e) => onChange(e.target.value)}
        >
          <option value="" className="text-slate-800 bg-white">Select...</option>
          {field.options?.map((opt) => (
            <option key={opt.value} value={opt.value} className="text-slate-800 bg-white">
              {opt.label}
            </option>
          ))}
        </select>
      );

    case "multiselect":
      return (
        <div className="flex flex-wrap gap-2">
          {field.options?.map((opt) => {
            const selected = Array.isArray(value) && value.includes(opt.value);
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  const current = Array.isArray(value) ? value : [];
                  onChange(
                    selected
                      ? current.filter((v: string) => v !== opt.value)
                      : [...current, opt.value]
                  );
                }}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all duration-150
                  ${selected
                    ? "border-blue-500 bg-blue-50 text-blue-700"
                    : "border-slate-200 bg-white text-slate-500 hover:border-slate-300 hover:text-slate-700"
                  }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      );

    case "email":
      return (
        <input
          type="email"
          className={className}
          value={String(value || "")}
          placeholder={field.placeholder || "email@example.com"}
          readOnly={field.readOnly}
          onChange={(e) => onChange(e.target.value)}
        />
      );

    case "url":
      return (
        <input
          type="url"
          className={className}
          value={String(value || "")}
          placeholder={field.placeholder || "https://"}
          readOnly={field.readOnly}
          onChange={(e) => onChange(e.target.value)}
        />
      );

    case "color":
      return (
        <div className="flex items-center gap-3">
          <input
            type="color"
            className="h-10 w-10 cursor-pointer rounded-lg border border-slate-200 bg-transparent p-0"
            value={String(value || "#2563eb")}
            onChange={(e) => onChange(e.target.value)}
          />
          <input
            type="text"
            className={className}
            value={String(value || "")}
            placeholder="#2563eb"
            onChange={(e) => onChange(e.target.value)}
          />
        </div>
      );

    case "string":
    case "phone":
    default:
      return (
        <input
          type="text"
          className={className}
          value={String(value || "")}
          placeholder={field.placeholder}
          readOnly={field.readOnly}
          onChange={(e) => onChange(e.target.value)}
        />
      );
  }
}
