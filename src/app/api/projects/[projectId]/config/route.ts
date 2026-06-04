import prisma from "@/lib/db/prisma";
import { requireAuth, requireProjectAccess } from "@/lib/api/api-helpers";
import { successResponse, errorResponse, safeParseBody, Errors } from "@/lib/api/error-handler";
import { validateConfig } from "@/lib/validation/config-validator";
import { syncEntities } from "@/lib/db/schema-manager";
import type { AppConfig } from "@/lib/types/config";

// GET /api/projects/[projectId]/config — Get project config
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
      select: { config: true },
    });

    if (!project) throw Errors.notFound("Project");

    // Validate and return with warnings
    const result = validateConfig(project.config);

    return successResponse({
      config: result.config,
      valid: result.valid,
      warnings: result.warnings,
      errors: result.errors,
    });
  } catch (error) {
    return errorResponse(error);
  }
}

// PUT /api/projects/[projectId]/config — Update project config
export async function PUT(
  req: Request,
  { params }: { params: Promise<{ projectId: string }> }
) {
  try {
    const userId = await requireAuth();
    const { projectId } = await params;
    await requireProjectAccess(projectId, userId);

    const body = await safeParseBody(req);
    if (!body) throw Errors.badRequest("Config body is required");

    // The body IS the config (or wrapped in { config: ... })
    const rawConfig = body.config !== undefined ? body.config : body;
    const result = validateConfig(rawConfig);

    // Update project config
    await prisma.project.update({
      where: { id: projectId },
      data: { config: result.config as unknown as Record<string, unknown> },
    });

    // Sync entity schemas
    const appConfig = result.config as AppConfig;
    let syncResults = null;
    if (appConfig.entities && appConfig.entities.length > 0) {
      syncResults = await syncEntities(projectId, appConfig.entities);
    }

    return successResponse({
      config: result.config,
      valid: result.valid,
      warnings: result.warnings,
      errors: result.errors,
      schemaSync: syncResults,
    });
  } catch (error) {
    return errorResponse(error);
  }
}
