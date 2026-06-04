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
            // Initialize form with defaults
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
    // Clear error on change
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

    // Client-side validation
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
        // Reset form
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
      <div className="glass-card animate-pulse space-y-4 rounded-2xl p-6">
        <div className="h-6 w-1/3 rounded-lg bg-white/10" />
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="space-y-2">
              <div className="h-4 w-1/4 rounded bg-white/5" />
              <div className="h-10 rounded-lg bg-white/5" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!config.entity) {
    return (
      <div className="glass-card rounded-2xl p-6">
        <p className="text-sm text-amber-400/80">⚠ Form component requires an entity reference.</p>
      </div>
    );
  }

  return (
    <div className="glass-card rounded-2xl p-6">
      {config.title && (
        <h3 className="mb-6 text-lg font-semibold text-white">{config.title}</h3>
      )}

      {success && (
        <div className="mb-4 flex items-center gap-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 px-4 py-3 text-sm text-emerald-300 animate-fadeIn">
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
          className="mt-2 w-full rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 px-6 py-3 
                     text-sm font-semibold text-white shadow-lg shadow-indigo-500/25 
                     transition-all duration-200 hover:shadow-indigo-500/40 hover:brightness-110
                     disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {submitting ? (
            <span className="flex items-center justify-center gap-2">
              <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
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

function FieldRenderer({
  field,
  value,
  error,
  onChange,
}: {
  field: FieldConfig;
  value: unknown;
  error?: string;
  onChange: (value: unknown) => void;
}) {
  const label = field.label || field.name;
  const inputClasses = `w-full rounded-xl bg-white/5 border px-4 py-2.5 text-sm text-white 
    placeholder:text-gray-500 transition-all duration-200 focus:outline-none focus:ring-2
    ${error
      ? "border-red-500/50 focus:ring-red-500/30"
      : "border-white/10 focus:border-indigo-500/50 focus:ring-indigo-500/20"
    }`;

  return (
    <div className="space-y-1.5">
      <label className="block text-sm font-medium text-gray-300">
        {label}
        {field.required && <span className="ml-1 text-red-400">*</span>}
      </label>

      {field.description && (
        <p className="text-xs text-gray-500">{field.description}</p>
      )}

      {renderInput(field, value, onChange, inputClasses)}

      {error && (
        <p className="text-xs text-red-400 animate-fadeIn">{error}</p>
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
          onChange={(e) => onChange(Number(e.target.value))}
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
            <div className="h-6 w-11 rounded-full bg-white/10 peer-checked:bg-indigo-500 transition-colors" />
            <div className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white transition-transform peer-checked:translate-x-5" />
          </div>
          <span className="text-sm text-gray-300">{value ? "Yes" : "No"}</span>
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
          className={className}
          value={String(value || "")}
          onChange={(e) => onChange(e.target.value)}
        >
          <option value="">Select...</option>
          {field.options?.map((opt) => (
            <option key={opt.value} value={opt.value}>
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
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-all
                  ${selected
                    ? "border-indigo-500/50 bg-indigo-500/20 text-indigo-300"
                    : "border-white/10 bg-white/5 text-gray-400 hover:border-white/20"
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
            className="h-10 w-10 cursor-pointer rounded-lg border-0 bg-transparent"
            value={String(value || "#6366f1")}
            onChange={(e) => onChange(e.target.value)}
          />
          <input
            type="text"
            className={className}
            value={String(value || "")}
            placeholder="#6366f1"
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
