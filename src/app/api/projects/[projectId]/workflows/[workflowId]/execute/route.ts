import { requireAuth, requireProjectAccess } from "@/lib/api/api-helpers";
import { successResponse, errorResponse, safeParseBody } from "@/lib/api/error-handler";
import { triggerWorkflow } from "@/lib/workflows/workflow-engine";

// POST /api/projects/[projectId]/workflows/[workflowId]/execute
export async function POST(
  req: Request,
  { params }: { params: Promise<{ projectId: string; workflowId: string }> }
) {
  try {
    const userId = await requireAuth();
    const { projectId, workflowId } = await params;
    await requireProjectAccess(projectId, userId);

    const body = await safeParseBody(req);
    const input = (body || {}) as Record<string, unknown>;

    const result = await triggerWorkflow(workflowId, projectId, input);

    return successResponse(result);
  } catch (error) {
    return errorResponse(error);
  }
}
