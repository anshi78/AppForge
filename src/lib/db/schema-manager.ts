import prisma from "@/lib/db/prisma";
import type { EntityConfig, FieldConfig } from "@/lib/types/config";

// ─── Schema Manager ────────────────────────────────────────────────────────────
// Manages schema evolution for dynamic entities — handles config changes
// without breaking existing data.

/**
 * Sync all entities from an app config to the database.
 * Creates new entities, updates schemas for existing ones.
 */
export async function syncEntities(projectId: string, entities: EntityConfig[]) {
  const results: Array<{ entity: string; action: string; changes?: string[] }> = [];

  for (const entityConfig of entities) {
    try {
      const existing = await prisma.entity.findUnique({
        where: { projectId_name: { projectId, name: entityConfig.name } },
      });

      if (existing) {
        // Compare schemas and track changes
        const oldFields = (existing.schema as unknown as FieldConfig[]) || [];
        const changes = detectSchemaChanges(oldFields, entityConfig.fields);

        await prisma.entity.update({
          where: { id: existing.id },
          data: {
            schema: entityConfig.fields as unknown as Record<string, unknown>[],
          },
        });

        results.push({
          entity: entityConfig.name,
          action: "updated",
          changes: changes.map((c) => c.description),
        });
      } else {
        await prisma.entity.create({
          data: {
            name: entityConfig.name,
            schema: entityConfig.fields as unknown as Record<string, unknown>[],
            projectId,
          },
        });

        results.push({ entity: entityConfig.name, action: "created" });
      }
    } catch (error) {
      results.push({
        entity: entityConfig.name,
        action: "error",
        changes: [(error as Error).message],
      });
    }
  }

  return results;
}

/**
 * Detect changes between old and new field schemas.
 */
export function detectSchemaChanges(
  oldFields: FieldConfig[],
  newFields: FieldConfig[]
): Array<{ type: "added" | "removed" | "modified"; field: string; description: string }> {
  const changes: Array<{ type: "added" | "removed" | "modified"; field: string; description: string }> = [];

  const oldMap = new Map(oldFields.map((f) => [f.name, f]));
  const newMap = new Map(newFields.map((f) => [f.name, f]));

  // Check for added fields
  for (const [name] of newMap) {
    if (!oldMap.has(name)) {
      changes.push({ type: "added", field: name, description: `Field "${name}" added` });
    }
  }

  // Check for removed fields
  for (const [name] of oldMap) {
    if (!newMap.has(name)) {
      changes.push({ type: "removed", field: name, description: `Field "${name}" removed` });
    }
  }

  // Check for modified fields
  for (const [name, newField] of newMap) {
    const oldField = oldMap.get(name);
    if (oldField) {
      if (oldField.type !== newField.type) {
        changes.push({
          type: "modified",
          field: name,
          description: `Field "${name}" type changed from "${oldField.type}" to "${newField.type}"`,
        });
      }
      if (oldField.required !== newField.required) {
        changes.push({
          type: "modified",
          field: name,
          description: `Field "${name}" required changed from ${oldField.required} to ${newField.required}`,
        });
      }
    }
  }

  return changes;
}

/**
 * Get the current schema for an entity.
 */
export async function getEntitySchema(projectId: string, entityName: string): Promise<FieldConfig[] | null> {
  const entity = await prisma.entity.findUnique({
    where: { projectId_name: { projectId, name: entityName } },
  });

  if (!entity) return null;

  return (entity.schema as unknown as FieldConfig[]) || [];
}

/**
 * List all entities for a project with record counts.
 */
export async function listEntities(projectId: string) {
  const entities = await prisma.entity.findMany({
    where: { projectId },
    include: {
      _count: {
        select: {
          records: {
            where: { deletedAt: null },
          },
        },
      },
    },
    orderBy: { createdAt: "asc" },
  });

  return entities.map((e) => ({
    id: e.id,
    name: e.name,
    fields: (e.schema as unknown as FieldConfig[]) || [],
    recordCount: e._count.records,
    createdAt: e.createdAt,
    updatedAt: e.updatedAt,
  }));
}
