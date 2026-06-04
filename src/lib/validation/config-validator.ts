import { z } from "zod";
import type {
  AppConfig,
  ValidationResult,
  ValidationWarning,
  ValidationError,
} from "@/lib/types/config";

// ─── Zod Schemas ───────────────────────────────────────────────────────────────

const ThemeConfigSchema = z.object({
  primaryColor: z.string().optional().default("#6366f1"),
  accentColor: z.string().optional().default("#8b5cf6"),
  mode: z.enum(["light", "dark", "auto"]).optional().default("dark"),
});

const AppMetaSchema = z.object({
  name: z.string().min(1).default("Untitled App"),
  description: z.string().optional().default(""),
  version: z.string().optional().default("1.0.0"),
  theme: ThemeConfigSchema.optional().default({
    primaryColor: "#6366f1",
    accentColor: "#8b5cf6",
    mode: "dark",
  }),
  logo: z.string().optional(),
});

const SelectOptionSchema = z.object({
  value: z.string(),
  label: z.string(),
  color: z.string().optional(),
});

const FieldValidationSchema = z.object({
  min: z.number().optional(),
  max: z.number().optional(),
  minLength: z.number().optional(),
  maxLength: z.number().optional(),
  pattern: z.string().optional(),
  patternMessage: z.string().optional(),
  custom: z.string().optional(),
});

const VALID_FIELD_TYPES = [
  "string", "number", "boolean", "date", "datetime", "email", "url",
  "text", "select", "multiselect", "relation", "file", "image",
  "json", "color", "phone",
] as const;

const FieldConfigSchema = z.object({
  name: z.string().min(1),
  type: z.enum(VALID_FIELD_TYPES).catch("string"),
  label: z.string().optional(),
  required: z.boolean().optional().default(false),
  defaultValue: z.unknown().optional(),
  placeholder: z.string().optional(),
  description: z.string().optional(),
  validation: FieldValidationSchema.optional(),
  options: z.array(SelectOptionSchema).optional(),
  relationEntity: z.string().optional(),
  hidden: z.boolean().optional().default(false),
  readOnly: z.boolean().optional().default(false),
});

const PermissionConfigSchema = z.object({
  create: z.boolean().optional().default(true),
  read: z.boolean().optional().default(true),
  update: z.boolean().optional().default(true),
  delete: z.boolean().optional().default(true),
});

const EntityConfigSchema = z.object({
  name: z.string().min(1),
  displayName: z.string().optional(),
  icon: z.string().optional(),
  fields: z.array(FieldConfigSchema).default([]),
  permissions: PermissionConfigSchema.optional().default({
    create: true,
    read: true,
    update: true,
    delete: true,
  }),
});

const LayoutConfigSchema = z.object({
  type: z.enum(["single", "sidebar", "grid", "tabs", "split"]).optional().default("single"),
  columns: z.number().optional(),
  gap: z.string().optional(),
  padding: z.string().optional(),
});

const ComponentConfigSchema: z.ZodType<Record<string, unknown>> = z.object({
  id: z.string().optional(),
  type: z.string().default("unknown"),
  entity: z.string().optional(),
  title: z.string().optional(),
  props: z.record(z.string(), z.unknown()).optional().default({}),
  children: z.lazy(() => z.array(ComponentConfigSchema)).optional(),
  style: z.record(z.string(), z.string()).optional(),
  visible: z.boolean().optional().default(true),
  i18nKey: z.string().optional(),
}).passthrough();

const PageConfigSchema = z.object({
  name: z.string().min(1).default("unnamed-page"),
  route: z.string().min(1).default("/unnamed"),
  title: z.string().optional(),
  icon: z.string().optional(),
  layout: LayoutConfigSchema.optional().default({ type: "single" }),
  components: z.array(ComponentConfigSchema).default([]),
  showInNav: z.boolean().optional().default(true),
});

const WorkflowTriggerSchema = z.object({
  type: z.enum(["on_create", "on_update", "on_delete", "manual", "scheduled"]).default("manual"),
  entity: z.string().optional(),
  schedule: z.string().optional(),
});

const WorkflowConditionSchema = z.object({
  field: z.string(),
  operator: z.enum(["eq", "neq", "gt", "gte", "lt", "lte", "contains", "not_contains", "in", "not_in"]).default("eq"),
  value: z.unknown(),
});

const WorkflowActionSchema = z.object({
  type: z.enum(["create_record", "update_record", "delete_record", "send_notification", "webhook", "transform_data", "log"]).default("log"),
  config: z.record(z.string(), z.unknown()).default({}),
});

const WorkflowConfigSchema = z.object({
  name: z.string().min(1).default("Unnamed Workflow"),
  description: z.string().optional(),
  trigger: WorkflowTriggerSchema,
  conditions: z.array(WorkflowConditionSchema).optional().default([]),
  actions: z.array(WorkflowActionSchema).default([]),
  enabled: z.boolean().optional().default(true),
});

const I18nConfigSchema = z.object({
  defaultLocale: z.string().default("en"),
  locales: z.array(z.string()).default(["en"]),
  translations: z.record(z.string(), z.record(z.string(), z.string())).default({}),
});

const AppConfigSchema = z.object({
  app: AppMetaSchema.default({
    name: "Untitled App",
    description: "",
    version: "1.0.0",
    theme: {
      primaryColor: "#6366f1",
      accentColor: "#8b5cf6",
      mode: "dark",
    },
  }),
  entities: z.array(EntityConfigSchema).default([]),
  pages: z.array(PageConfigSchema).default([]),
  workflows: z.array(WorkflowConfigSchema).optional().default([]),
  i18n: I18nConfigSchema.optional(),
});

// ─── Validator ─────────────────────────────────────────────────────────────────

/**
 * Validates and sanitizes an AppConfig JSON.
 * NEVER throws — always returns a usable config with warnings.
 */
export function validateConfig(rawConfig: unknown): ValidationResult {
  const warnings: ValidationWarning[] = [];
  const errors: ValidationError[] = [];

  // Handle completely invalid input
  if (rawConfig === null || rawConfig === undefined) {
    warnings.push({
      path: "root",
      message: "Config is null/undefined, using empty default config",
    });
    const defaultConfig = AppConfigSchema.parse({});
    return {
      valid: false,
      config: defaultConfig as unknown as AppConfig,
      warnings,
      errors,
    };
  }

  if (typeof rawConfig !== "object") {
    warnings.push({
      path: "root",
      message: `Config is type '${typeof rawConfig}', expected object. Using default config.`,
    });
    const defaultConfig = AppConfigSchema.parse({});
    return {
      valid: false,
      config: defaultConfig as unknown as AppConfig,
      warnings,
      errors,
    };
  }

  // Try parsing with Zod — using safeParse to never throw
  const result = AppConfigSchema.safeParse(rawConfig);

  if (result.success) {
    // Check for potential issues even in valid configs
    const config = result.data as unknown as AppConfig;
    checkSemanticIssues(config, warnings);

    return {
      valid: errors.length === 0,
      config,
      warnings,
      errors,
    };
  }

  // Zod validation failed — collect errors and build a partial config
  for (const issue of result.error.issues) {
    const path = issue.path.join(".");
    errors.push({
      path: path || "root",
      message: issue.message,
      value: undefined,
    });
  }

  // Try to build a usable config by applying defaults
  try {
    // Parse with .catch() to use defaults for invalid fields
    const lenientResult = AppConfigSchema.safeParse(
      deepMergeWithDefaults(rawConfig as Record<string, unknown>)
    );

    if (lenientResult.success) {
      warnings.push({
        path: "root",
        message: "Config had validation errors but was recovered with defaults",
      });
      return {
        valid: false,
        config: lenientResult.data as unknown as AppConfig,
        warnings,
        errors,
      };
    }
  } catch {
    // Fall through to default config
  }

  // Last resort: return a completely default config
  warnings.push({
    path: "root",
    message: "Config could not be parsed, using empty default config",
  });
  const defaultConfig = AppConfigSchema.parse({});
  return {
    valid: false,
    config: defaultConfig as unknown as AppConfig,
    warnings,
    errors,
  };
}

// ─── Helpers ───────────────────────────────────────────────────────────────────

function checkSemanticIssues(config: AppConfig, warnings: ValidationWarning[]) {
  // Check for duplicate entity names
  const entityNames = new Set<string>();
  for (const entity of config.entities) {
    if (entityNames.has(entity.name)) {
      warnings.push({
        path: `entities.${entity.name}`,
        message: `Duplicate entity name: "${entity.name}"`,
      });
    }
    entityNames.add(entity.name);

    // Check for duplicate field names within an entity
    const fieldNames = new Set<string>();
    for (const field of entity.fields) {
      if (fieldNames.has(field.name)) {
        warnings.push({
          path: `entities.${entity.name}.fields.${field.name}`,
          message: `Duplicate field name: "${field.name}" in entity "${entity.name}"`,
        });
      }
      fieldNames.add(field.name);
    }
  }

  // Check for duplicate page routes
  const routes = new Set<string>();
  for (const page of config.pages) {
    if (routes.has(page.route)) {
      warnings.push({
        path: `pages.${page.name}`,
        message: `Duplicate route: "${page.route}"`,
      });
    }
    routes.add(page.route);
  }

  // Check that component entity references exist
  for (const page of config.pages) {
    for (const component of page.components) {
      const comp = component as unknown as { entity?: string; type: string };
      if (comp.entity && !entityNames.has(comp.entity)) {
        warnings.push({
          path: `pages.${page.name}.components.${comp.type}`,
          message: `Component references unknown entity: "${comp.entity}"`,
        });
      }
    }
  }
}

function deepMergeWithDefaults(obj: Record<string, unknown>): Record<string, unknown> {
  const result: Record<string, unknown> = { ...obj };

  // Ensure top-level keys exist
  if (!result.app || typeof result.app !== "object") {
    result.app = { name: "Untitled App" };
  }
  if (!Array.isArray(result.entities)) {
    result.entities = [];
  }
  if (!Array.isArray(result.pages)) {
    result.pages = [];
  }
  if (!Array.isArray(result.workflows)) {
    result.workflows = [];
  }

  return result;
}

export { AppConfigSchema };
