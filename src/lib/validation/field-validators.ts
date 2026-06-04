import { z } from "zod";
import type { FieldConfig, FieldType } from "@/lib/types/config";

// ─── Dynamic Field Validator Builder ───────────────────────────────────────────
// Given a FieldConfig, builds a Zod schema for validating record data.

export function buildFieldValidator(field: FieldConfig): z.ZodTypeAny {
  let schema: z.ZodTypeAny;

  switch (field.type) {
    case "string":
    case "text":
    case "color":
    case "phone":
      schema = buildStringValidator(field);
      break;

    case "number":
      schema = buildNumberValidator(field);
      break;

    case "boolean":
      schema = z.boolean().catch(false);
      break;

    case "date":
    case "datetime":
      schema = z.string().refine(
        (val) => !isNaN(Date.parse(val)),
        { message: `${field.label || field.name} must be a valid date` }
      ).catch(new Date().toISOString());
      break;

    case "email":
      schema = z.string().email({ message: `${field.label || field.name} must be a valid email` }).catch("");
      break;

    case "url":
      schema = z.string().url({ message: `${field.label || field.name} must be a valid URL` }).catch("");
      break;

    case "select":
      if (field.options && field.options.length > 0) {
        const validValues = field.options.map((opt) => opt.value);
        schema = z.string().refine(
          (val) => validValues.includes(val),
          { message: `${field.label || field.name} must be one of: ${validValues.join(", ")}` }
        ).catch(field.options[0].value);
      } else {
        schema = z.string().catch("");
      }
      break;

    case "multiselect":
      if (field.options && field.options.length > 0) {
        const validValues = field.options.map((opt) => opt.value);
        schema = z.array(z.string()).refine(
          (vals) => vals.every((v) => validValues.includes(v)),
          { message: `${field.label || field.name} contains invalid options` }
        ).catch([]);
      } else {
        schema = z.array(z.string()).catch([]);
      }
      break;

    case "relation":
      schema = z.string().catch(""); // relation IDs are strings (cuid)
      break;

    case "file":
    case "image":
      schema = z.string().catch(""); // stored as URL string
      break;

    case "json":
      schema = z.unknown().catch({});
      break;

    default:
      // Unknown field type — accept any value
      schema = z.unknown();
      break;
  }

  // Apply required/optional
  if (!field.required) {
    schema = schema.optional().nullable();
  }

  return schema;
}

function buildStringValidator(field: FieldConfig): z.ZodString {
  let schema = z.string();

  if (field.validation?.minLength !== undefined) {
    schema = schema.min(field.validation.minLength, {
      message: `${field.label || field.name} must be at least ${field.validation.minLength} characters`,
    });
  }
  if (field.validation?.maxLength !== undefined) {
    schema = schema.max(field.validation.maxLength, {
      message: `${field.label || field.name} must be at most ${field.validation.maxLength} characters`,
    });
  }
  if (field.validation?.pattern) {
    try {
      schema = schema.regex(new RegExp(field.validation.pattern), {
        message: field.validation.patternMessage || `${field.label || field.name} has invalid format`,
      });
    } catch {
      // Invalid regex pattern — skip
    }
  }

  return schema;
}

function buildNumberValidator(field: FieldConfig): z.ZodNumber {
  let schema = z.number({ coerce: true });

  if (field.validation?.min !== undefined) {
    schema = schema.min(field.validation.min, {
      message: `${field.label || field.name} must be at least ${field.validation.min}`,
    });
  }
  if (field.validation?.max !== undefined) {
    schema = schema.max(field.validation.max, {
      message: `${field.label || field.name} must be at most ${field.validation.max}`,
    });
  }

  return schema;
}

/**
 * Build a complete Zod object validator from an entity's field definitions.
 * Handles missing fields, invalid types, and extra fields gracefully.
 */
export function buildEntityValidator(fields: FieldConfig[]): z.ZodObject<Record<string, z.ZodTypeAny>> {
  const shape: Record<string, z.ZodTypeAny> = {};

  for (const field of fields) {
    try {
      shape[field.name] = buildFieldValidator(field);
    } catch {
      // If we can't build a validator, accept anything
      shape[field.name] = z.unknown();
    }
  }

  // .passthrough() allows extra fields not in the schema
  return z.object(shape).passthrough();
}

/**
 * Validate a record against an entity's field definitions.
 * Returns { success, data, errors } — never throws.
 */
export function validateRecord(
  fields: FieldConfig[],
  data: Record<string, unknown>
): { success: boolean; data: Record<string, unknown>; errors: Array<{ field: string; message: string }> } {
  const validator = buildEntityValidator(fields);
  const result = validator.safeParse(data);

  if (result.success) {
    return { success: true, data: result.data as Record<string, unknown>, errors: [] };
  }

  const errors = result.error.issues.map((issue) => ({
    field: issue.path.join(".") || "unknown",
    message: issue.message,
  }));

  // Still return partial data with defaults applied
  const partialData: Record<string, unknown> = { ...data };
  for (const field of fields) {
    if (!(field.name in partialData) && field.defaultValue !== undefined) {
      partialData[field.name] = field.defaultValue;
    }
  }

  return { success: false, data: partialData, errors };
}

/**
 * Get the default value for a field type
 */
export function getFieldDefault(type: FieldType): unknown {
  switch (type) {
    case "string":
    case "text":
    case "email":
    case "url":
    case "phone":
    case "color":
      return "";
    case "number":
      return 0;
    case "boolean":
      return false;
    case "date":
    case "datetime":
      return new Date().toISOString();
    case "select":
      return "";
    case "multiselect":
      return [];
    case "relation":
      return "";
    case "file":
    case "image":
      return "";
    case "json":
      return {};
    default:
      return null;
  }
}
