import prisma from "@/lib/db/prisma";
import type { FieldConfig, QueryParams } from "@/lib/types/config";
import { validateRecord } from "@/lib/validation/field-validators";

// ─── Entity Manager ────────────────────────────────────────────────────────────
// Handles all CRUD operations on dynamic entities stored as JSONB.

/**
 * Ensure an entity exists in the database for a project.
 * Creates it if missing, updates schema if changed.
 */
export async function ensureEntity(
  projectId: string,
  entityName: string,
  fields: FieldConfig[]
) {
  const existing = await prisma.entity.findUnique({
    where: { projectId_name: { projectId, name: entityName } },
  });

  if (existing) {
    // Update schema if it changed
    await prisma.entity.update({
      where: { id: existing.id },
      data: { schema: fields as unknown as Record<string, unknown>[] },
    });
    return existing;
  }

  return prisma.entity.create({
    data: {
      name: entityName,
      schema: fields as unknown as Record<string, unknown>[],
      projectId,
    },
  });
}

/**
 * Create a new record for an entity with validation.
 */
export async function createRecord(
  projectId: string,
  entityName: string,
  fields: FieldConfig[],
  data: Record<string, unknown>
) {
  const entity = await ensureEntity(projectId, entityName, fields);
  const validation = validateRecord(fields, data);

  if (!validation.success) {
    return {
      success: false,
      errors: validation.errors,
      data: null,
    };
  }

  const record = await prisma.entityRecord.create({
    data: {
      data: validation.data,
      entityId: entity.id,
    },
  });

  // Log the action
  await prisma.auditLog.create({
    data: {
      action: "create",
      entity: entityName,
      recordId: record.id,
      details: { fields: Object.keys(data) },
      projectId,
    },
  });

  return { success: true, data: { id: record.id, ...validation.data, createdAt: record.createdAt }, errors: [] };
}

/**
 * Get a single record by ID.
 */
export async function getRecord(entityId: string, recordId: string) {
  const record = await prisma.entityRecord.findFirst({
    where: {
      id: recordId,
      entityId,
      deletedAt: null,
    },
  });

  if (!record) return null;

  return {
    id: record.id,
    ...(record.data as Record<string, unknown>),
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

/**
 * Update a record with partial data and validation.
 */
export async function updateRecord(
  projectId: string,
  entityName: string,
  fields: FieldConfig[],
  recordId: string,
  data: Record<string, unknown>
) {
  const entity = await prisma.entity.findUnique({
    where: { projectId_name: { projectId, name: entityName } },
  });

  if (!entity) {
    return { success: false, errors: [{ field: "entity", message: "Entity not found" }], data: null };
  }

  const existing = await prisma.entityRecord.findFirst({
    where: { id: recordId, entityId: entity.id, deletedAt: null },
  });

  if (!existing) {
    return { success: false, errors: [{ field: "record", message: "Record not found" }], data: null };
  }

  // Merge existing data with new data
  const mergedData = { ...(existing.data as Record<string, unknown>), ...data };

  // Validate only the provided fields (partial validation)
  const partialFields = fields.filter((f) => f.name in data);
  if (partialFields.length > 0) {
    const validation = validateRecord(partialFields, data);
    if (!validation.success) {
      return { success: false, errors: validation.errors, data: null };
    }
  }

  const record = await prisma.entityRecord.update({
    where: { id: recordId },
    data: { data: mergedData },
  });

  await prisma.auditLog.create({
    data: {
      action: "update",
      entity: entityName,
      recordId: record.id,
      details: { updatedFields: Object.keys(data) },
      projectId,
    },
  });

  return {
    success: true,
    data: { id: record.id, ...(record.data as Record<string, unknown>), updatedAt: record.updatedAt },
    errors: [],
  };
}

/**
 * Soft-delete a record.
 */
export async function deleteRecord(
  projectId: string,
  entityName: string,
  recordId: string
) {
  const entity = await prisma.entity.findUnique({
    where: { projectId_name: { projectId, name: entityName } },
  });

  if (!entity) {
    return { success: false, message: "Entity not found" };
  }

  const existing = await prisma.entityRecord.findFirst({
    where: { id: recordId, entityId: entity.id, deletedAt: null },
  });

  if (!existing) {
    return { success: false, message: "Record not found" };
  }

  await prisma.entityRecord.update({
    where: { id: recordId },
    data: { deletedAt: new Date() },
  });

  await prisma.auditLog.create({
    data: {
      action: "delete",
      entity: entityName,
      recordId,
      projectId,
    },
  });

  return { success: true, message: "Record deleted" };
}

/**
 * Query records with pagination, sorting, and filtering.
 */
export async function queryRecords(
  projectId: string,
  entityName: string,
  params: QueryParams = {}
) {
  const entity = await prisma.entity.findUnique({
    where: { projectId_name: { projectId, name: entityName } },
  });

  if (!entity) {
    return { data: [], meta: { page: 1, pageSize: 20, total: 0, totalPages: 0 } };
  }

  const page = Math.max(1, params.page || 1);
  const pageSize = Math.min(100, Math.max(1, params.pageSize || 20));
  const skip = (page - 1) * pageSize;

  // Build where clause
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const where: any = {
    entityId: entity.id,
    deletedAt: null,
  };

  // Apply search across all text fields
  if (params.search) {
    where.data = {
      path: [],
      string_contains: params.search,
    };
  }

  const [records, total] = await Promise.all([
    prisma.entityRecord.findMany({
      where,
      skip,
      take: pageSize,
      orderBy: { createdAt: params.sortOrder === "asc" ? "asc" : "desc" },
    }),
    prisma.entityRecord.count({ where }),
  ]);

  const data = records.map((r) => ({
    id: r.id,
    ...(r.data as Record<string, unknown>),
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
  }));

  return {
    data,
    meta: {
      page,
      pageSize,
      total,
      totalPages: Math.ceil(total / pageSize),
    },
  };
}
