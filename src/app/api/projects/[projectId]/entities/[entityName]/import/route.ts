import { NextResponse } from "next/server";
import prisma from "@/lib/db/prisma";
import { requireAuth, requireProjectAccess } from "@/lib/api/api-helpers";
import { successResponse, errorResponse, Errors } from "@/lib/api/error-handler";
import Papa from "papaparse";
import { createRecord } from "@/lib/db/entity-manager";
import type { AppConfig, EntityConfig, FieldConfig } from "@/lib/types/config";

// POST /api/projects/[projectId]/entities/[entityName]/import — Import CSV
export async function POST(
  req: Request,
  { params }: { params: Promise<{ projectId: string; entityName: string }> }
) {
  try {
    const userId = await requireAuth();
    const { projectId, entityName } = await params;
    await requireProjectAccess(projectId, userId);

    // Get entity fields from config
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      select: { config: true },
    });

    if (!project) throw Errors.notFound("Project");

    const config = project.config as unknown as AppConfig;
    const entity = config.entities?.find(
      (e: EntityConfig) => e.name.toLowerCase() === entityName.toLowerCase()
    );

    if (!entity) throw Errors.notFound(`Entity "${entityName}"`);

    // Parse request body (expects { csv: string, mapping?: Record<string,string> })
    const body = await req.json().catch(() => null);
    if (!body?.csv) throw Errors.badRequest("CSV data is required in body.csv");

    const csvText = body.csv as string;
    const columnMapping = (body.mapping || {}) as Record<string, string>;

    // Parse CSV
    const parseResult = Papa.parse(csvText, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (header: string) => header.trim(),
    });

    if (parseResult.errors.length > 0 && parseResult.data.length === 0) {
      throw Errors.badRequest("Failed to parse CSV", {
        parseErrors: parseResult.errors.slice(0, 10),
      });
    }

    const rows = parseResult.data as Record<string, unknown>[];
    const results = {
      total: rows.length,
      imported: 0,
      failed: 0,
      errors: [] as Array<{ row: number; errors: Array<{ field: string; message: string }> }>,
    };

    // Process each row
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const mappedData: Record<string, unknown> = {};

      // Apply column mapping or direct match
      for (const field of entity.fields) {
        const csvColumn = columnMapping[field.name] || field.name;
        if (csvColumn in row) {
          mappedData[field.name] = coerceValue(row[csvColumn], field);
        }
      }

      const result = await createRecord(projectId, entityName, entity.fields, mappedData);

      if (result.success) {
        results.imported++;
      } else {
        results.failed++;
        results.errors.push({ row: i + 1, errors: result.errors });
      }

      // Limit errors returned to prevent huge responses
      if (results.errors.length >= 50) {
        results.errors.push({
          row: -1,
          errors: [{ field: "limit", message: "Error reporting limited to first 50 rows" }],
        });
        break;
      }
    }

    // Log the import
    await prisma.auditLog.create({
      data: {
        action: "import",
        entity: entityName,
        details: {
          total: results.total,
          imported: results.imported,
          failed: results.failed,
        },
        projectId,
        userId,
      },
    });

    return successResponse(results);
  } catch (error) {
    return errorResponse(error);
  }
}

/**
 * Coerce a CSV string value to the expected field type
 */
function coerceValue(value: unknown, field: FieldConfig): unknown {
  if (value === null || value === undefined || value === "") {
    return field.defaultValue ?? null;
  }

  const strValue = String(value).trim();

  switch (field.type) {
    case "number":
      const num = Number(strValue);
      return isNaN(num) ? null : num;

    case "boolean":
      return ["true", "1", "yes", "y"].includes(strValue.toLowerCase());

    case "date":
    case "datetime":
      const date = new Date(strValue);
      return isNaN(date.getTime()) ? null : date.toISOString();

    case "multiselect":
      return strValue.split(",").map((s) => s.trim()).filter(Boolean);

    case "json":
      try { return JSON.parse(strValue); } catch { return null; }

    default:
      return strValue;
  }
}
