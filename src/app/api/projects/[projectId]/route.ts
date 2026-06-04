import prisma from "@/lib/db/prisma";
import { requireAuth, requireProjectAccess } from "@/lib/api/api-helpers";
import { successResponse, errorResponse, safeParseBody, Errors } from "@/lib/api/error-handler";
import { validateConfig } from "@/lib/validation/config-validator";
import { syncEntities } from "@/lib/db/schema-manager";
import type { AppConfig } from "@/lib/types/config";

// GET /api/projects/[projectId] — Get a single project
export async function GET(
  req: Request,
  { params }: { params: Promise<{ projectId: string }> }
) {
  try {
    const userId = await requireAuth();
    const { projectId } = await params;
    await requireProjectAccess(projectId, userId);

    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: {
        entities: {
          include: { _count: { select: { records: { where: { deletedAt: null } } } } },
        },
        _count: { select: { workflows: true } },
      },
    });

    if (!project) throw Errors.notFound("Project");

    return successResponse(project);
  } catch (error) {
    return errorResponse(error);
  }
}

// PUT /api/projects/[projectId] — Update a project
export async function PUT(
  req: Request,
  { params }: { params: Promise<{ projectId: string }> }
) {
  try {
    const userId = await requireAuth();
    const { projectId } = await params;
    await requireProjectAccess(projectId, userId);

    const body = await safeParseBody(req);
    if (!body) throw Errors.badRequest("Request body is required");

    const updateData: Record<string, unknown> = {};

    if (body.name !== undefined) updateData.name = String(body.name);
    if (body.description !== undefined) updateData.description = String(body.description);
    if (body.status !== undefined) updateData.status = String(body.status);

    // Handle config update with validation and schema sync
    if (body.config !== undefined) {
      const result = validateConfig(body.config);
      updateData.config = result.config;

      // Sync entity schemas to DB
      const appConfig = result.config as AppConfig;
      if (appConfig.entities && appConfig.entities.length > 0) {
        await syncEntities(projectId, appConfig.entities);
      }
    }

    const project = await prisma.project.update({
      where: { id: projectId },
      data: updateData,
    });

    return successResponse(project);
  } catch (error) {
    return errorResponse(error);
  }
}

// DELETE /api/projects/[projectId] — Delete a project
export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ projectId: string }> }
) {
  try {
    const userId = await requireAuth();
    const { projectId } = await params;
    await requireProjectAccess(projectId, userId);

    await prisma.project.delete({ where: { id: projectId } });

    return successResponse({ message: "Project deleted" });
  } catch (error) {
    return errorResponse(error);
  }
}
