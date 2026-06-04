// ─── App Configuration Schema Types ────────────────────────────────────────────
// These types define the JSON configuration that drives the entire application.
// The rendering engine, API generator, and database layer all consume these types.

export interface AppConfig {
  app: AppMeta;
  entities: EntityConfig[];
  pages: PageConfig[];
  workflows?: WorkflowConfig[];
  i18n?: I18nConfig;
}

// ─── App Metadata ──────────────────────────────────────────────────────────────

export interface AppMeta {
  name: string;
  description?: string;
  version?: string;
  theme?: ThemeConfig;
  logo?: string;
}

export interface ThemeConfig {
  primaryColor?: string;
  accentColor?: string;
  mode?: "light" | "dark" | "auto";
}

// ─── Entity Configuration ──────────────────────────────────────────────────────

export interface EntityConfig {
  name: string;
  displayName?: string;
  icon?: string;
  fields: FieldConfig[];
  permissions?: PermissionConfig;
}

export type FieldType =
  | "string"
  | "number"
  | "boolean"
  | "date"
  | "datetime"
  | "email"
  | "url"
  | "text"
  | "select"
  | "multiselect"
  | "relation"
  | "file"
  | "image"
  | "json"
  | "color"
  | "phone";

export interface FieldConfig {
  name: string;
  type: FieldType;
  label?: string;
  required?: boolean;
  defaultValue?: unknown;
  placeholder?: string;
  description?: string;
  validation?: FieldValidation;
  options?: SelectOption[]; // for select/multiselect
  relationEntity?: string; // for relation type
  hidden?: boolean;
  readOnly?: boolean;
}

export interface FieldValidation {
  min?: number;
  max?: number;
  minLength?: number;
  maxLength?: number;
  pattern?: string;
  patternMessage?: string;
  custom?: string; // custom validation expression
}

export interface SelectOption {
  value: string;
  label: string;
  color?: string;
}

export interface PermissionConfig {
  create?: boolean;
  read?: boolean;
  update?: boolean;
  delete?: boolean;
}

// ─── Page Configuration ────────────────────────────────────────────────────────

export interface PageConfig {
  name: string;
  route: string;
  title?: string;
  icon?: string;
  layout?: LayoutConfig;
  components: ComponentConfig[];
  showInNav?: boolean;
}

export interface LayoutConfig {
  type: "single" | "sidebar" | "grid" | "tabs" | "split";
  columns?: number;
  gap?: string;
  padding?: string;
}

export interface ComponentConfig {
  id?: string;
  type: string; // 'form' | 'table' | 'dashboard' | 'chart' | 'stats' | 'list' | custom...
  entity?: string;
  title?: string;
  props?: Record<string, unknown>;
  children?: ComponentConfig[];
  style?: Record<string, string>;
  visible?: boolean;
  i18nKey?: string;
}

// ─── Chart Configuration ───────────────────────────────────────────────────────

export interface ChartConfig {
  chartType: "bar" | "line" | "pie" | "area" | "donut";
  xAxis?: string;
  yAxis?: string;
  dataKey?: string;
  colors?: string[];
}

// ─── Stats Configuration ───────────────────────────────────────────────────────

export interface StatsConfig {
  metric: "count" | "sum" | "avg" | "min" | "max";
  field?: string;
  icon?: string;
  color?: string;
  format?: string;
}

// ─── Workflow Configuration ────────────────────────────────────────────────────

export interface WorkflowConfig {
  name: string;
  description?: string;
  trigger: WorkflowTrigger;
  conditions?: WorkflowCondition[];
  actions: WorkflowAction[];
  enabled?: boolean;
}

export interface WorkflowTrigger {
  type: "on_create" | "on_update" | "on_delete" | "manual" | "scheduled";
  entity?: string;
  schedule?: string; // cron expression for scheduled
}

export interface WorkflowCondition {
  field: string;
  operator: "eq" | "neq" | "gt" | "gte" | "lt" | "lte" | "contains" | "not_contains" | "in" | "not_in";
  value: unknown;
}

export interface WorkflowAction {
  type: "create_record" | "update_record" | "delete_record" | "send_notification" | "webhook" | "transform_data" | "log";
  config: Record<string, unknown>;
}

// ─── i18n Configuration ────────────────────────────────────────────────────────

export interface I18nConfig {
  defaultLocale: string;
  locales: string[];
  translations: Record<string, Record<string, string>>;
}

// ─── Validation Result ─────────────────────────────────────────────────────────

export interface ValidationResult {
  valid: boolean;
  config: AppConfig;
  warnings: ValidationWarning[];
  errors: ValidationError[];
}

export interface ValidationWarning {
  path: string;
  message: string;
  appliedDefault?: unknown;
}

export interface ValidationError {
  path: string;
  message: string;
  value?: unknown;
}

// ─── API Types ─────────────────────────────────────────────────────────────────

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: ApiError;
  meta?: PaginationMeta;
}

export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, unknown>;
}

export interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface QueryParams {
  page?: number;
  pageSize?: number;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  filters?: Record<string, unknown>;
  search?: string;
}
