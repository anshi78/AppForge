import prisma from "@/lib/db/prisma";
import { requireAuth, requireProjectAccess } from "@/lib/api/api-helpers";
import { successResponse, errorResponse, safeParseBody, Errors } from "@/lib/api/error-handler";

// GET /api/projects/[projectId]/workflows — List workflows
export async function GET(
  req: Request,
  { params }: { params: Promise<{ projectId: string }> }
) {
  try {
    const userId = await requireAuth();
    const { projectId } = await params;
    await requireProjectAccess(projectId, userId);

    const workflows = await prisma.workflow.findMany({
      where: { projectId },
      include: {
        _count: { select: { executions: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return successResponse(workflows);
  } catch (error) {
    return errorResponse(error);
  }
}

// POST /api/projects/[projectId]/workflows — Create workflow
export async function POST(
  req: Request,
  { params }: { params: Promise<{ projectId: string }> }
) {
  try {
    const userId = await requireAuth();
    const { projectId } = await params;
    await requireProjectAccess(projectId, userId);

    const body = await safeParseBody(req);
    if (!body) throw Errors.badRequest("Request body is required");

    const { name, description, trigger, conditions, actions, enabled } = body as {
      name?: string;
      description?: string;
      trigger?: Record<string, unknown>;
      conditions?: unknown[];
      actions?: unknown[];
      enabled?: boolean;
    };

    if (!name) throw Errors.badRequest("Workflow name is required");
    if (!trigger) throw Errors.badRequest("Workflow trigger is required");

    const workflow = await prisma.workflow.create({
      data: {
        name,
        description: description || "",
        trigger: trigger as any,
        conditions: (conditions || []) as any,
        actions: (actions || []) as any,
        enabled: enabled !== false,
        projectId,
      },
    });

    return successResponse(workflow, undefined, 201);
  } catch (error) {
    return errorResponse(error);
  }
}
