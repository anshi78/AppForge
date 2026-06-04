import prisma from "@/lib/db/prisma";
import { requireAuth, requireProjectAccess } from "@/lib/api/api-helpers";
import { successResponse, errorResponse, safeParseBody, Errors } from "@/lib/api/error-handler";
import { getRecord, updateRecord, deleteRecord } from "@/lib/db/entity-manager";
import type { AppConfig, EntityConfig } from "@/lib/types/config";

// GET /api/projects/[projectId]/entities/[entityName]/[recordId]
export async function GET(
  req: Request,
  { params }: { params: Promise<{ projectId: string; entityName: string; recordId: string }> }
) {
  try {
    const userId = await requireAuth();
    const { projectId, entityName, recordId } = await params;
    await requireProjectAccess(projectId, userId);

    const entity = await prisma.entity.findUnique({
      where: { projectId_name: { projectId, name: entityName } },
    });

    if (!entity) throw Errors.notFound(`Entity "${entityName}"`);

    const record = await getRecord(entity.id, recordId);
    if (!record) throw Errors.notFound("Record");

    return successResponse(record);
  } catch (error) {
    return errorResponse(error);
  }
}

// PUT /api/projects/[projectId]/entities/[entityName]/[recordId]
export async function PUT(
  req: Request,
  { params }: { params: Promise<{ projectId: string; entityName: string; recordId: string }> }
) {
  try {
    const userId = await requireAuth();
    const { projectId, entityName, recordId } = await params;
    await requireProjectAccess(projectId, userId);

    const body = await safeParseBody(req);
    if (!body) throw Errors.badRequest("Request body is required");

    // Get entity fields from config
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      select: { config: true },
    });
    if (!project) throw Errors.notFound("Project");

    const config = project.config as unknown as AppConfig;
    const entityConfig = config.entities?.find(
      (e: EntityConfig) => e.name.toLowerCase() === entityName.toLowerCase()
    );

    const fields = entityConfig?.fields || [];

    const result = await updateRecord(projectId, entityName, fields, recordId, body);
    if (!result.success) {
      throw Errors.validationError(result.errors);
    }

    return successResponse(result.data);
  } catch (error) {
    return errorResponse(error);
  }
}

// DELETE /api/projects/[projectId]/entities/[entityName]/[recordId]
export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ projectId: string; entityName: string; recordId: string }> }
) {
  try {
    const userId = await requireAuth();
    const { projectId, entityName, recordId } = await params;
    await requireProjectAccess(projectId, userId);

    const result = await deleteRecord(projectId, entityName, recordId);
    if (!result.success) {
      throw Errors.notFound("Record");
    }

    return successResponse({ message: "Record deleted" });
  } catch (error) {
    return errorResponse(error);
  }
}
