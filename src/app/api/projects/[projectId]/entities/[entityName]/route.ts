import prisma from "@/lib/db/prisma";
import { requireAuth, requireProjectAccess } from "@/lib/api/api-helpers";
import { successResponse, errorResponse, safeParseBody, Errors, parseQueryParams } from "@/lib/api/error-handler";
import { createRecord, queryRecords } from "@/lib/db/entity-manager";
import type { AppConfig, EntityConfig, FieldConfig } from "@/lib/types/config";

/**
 * Get entity fields from project config by entity name.
 */
async function getEntityFields(projectId: string, entityName: string): Promise<FieldConfig[]> {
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

  return entity.fields || [];
}

// GET /api/projects/[projectId]/entities/[entityName] — List records
export async function GET(
  req: Request,
  { params }: { params: Promise<{ projectId: string; entityName: string }> }
) {
  try {
    const userId = await requireAuth();
    const { projectId, entityName } = await params;
    await requireProjectAccess(projectId, userId);

    const queryParams = parseQueryParams(req.url);

    const result = await queryRecords(projectId, entityName, {
      page: queryParams.page ? parseInt(queryParams.page) : 1,
      pageSize: queryParams.pageSize ? parseInt(queryParams.pageSize) : 20,
      sortBy: queryParams.sortBy,
      sortOrder: queryParams.sortOrder as "asc" | "desc" | undefined,
      search: queryParams.search,
    });

    return successResponse(result.data, result.meta as unknown as Record<string, unknown>);
  } catch (error) {
    return errorResponse(error);
  }
}

// POST /api/projects/[projectId]/entities/[entityName] — Create record
export async function POST(
  req: Request,
  { params }: { params: Promise<{ projectId: string; entityName: string }> }
) {
  try {
    const userId = await requireAuth();
    const { projectId, entityName } = await params;
    await requireProjectAccess(projectId, userId);

    const body = await safeParseBody(req);
    if (!body) throw Errors.badRequest("Request body is required");

    const fields = await getEntityFields(projectId, entityName);
    const result = await createRecord(projectId, entityName, fields, body);

    if (!result.success) {
      throw Errors.validationError(result.errors);
    }

    return successResponse(result.data, undefined, 201);
  } catch (error) {
    return errorResponse(error);
  }
}
