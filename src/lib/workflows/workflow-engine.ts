import prisma from "@/lib/db/prisma";
import type { WorkflowConfig, WorkflowCondition, WorkflowAction } from "@/lib/types/config";

// ─── Workflow Engine ───────────────────────────────────────────────────────────
// Executes workflow actions based on triggers and conditions.

export interface WorkflowContext {
  projectId: string;
  entityName?: string;
  record?: Record<string, unknown>;
  trigger: string;
  userId?: string;
}

/**
 * Execute workflows that match the given trigger and context.
 */
export async function executeWorkflows(
  context: WorkflowContext
): Promise<Array<{ workflowId: string; name: string; status: string; output?: unknown; error?: string }>> {
  const workflows = await prisma.workflow.findMany({
    where: {
      projectId: context.projectId,
      enabled: true,
    },
  });

  const results: Array<{ workflowId: string; name: string; status: string; output?: unknown; error?: string }> = [];

  for (const workflow of workflows) {
    const trigger = workflow.trigger as { type: string; entity?: string };

    // Check if trigger matches
    if (trigger.type !== context.trigger) continue;
    if (trigger.entity && trigger.entity !== context.entityName) continue;

    // Check conditions
    const conditions = (workflow.conditions as unknown as WorkflowCondition[]) || [];
    if (!evaluateConditions(conditions, context.record || {})) continue;

    // Execute workflow
    const execution = await prisma.workflowExecution.create({
      data: {
        workflowId: workflow.id,
        projectId: context.projectId,
        status: "running",
        input: (context.record || {}) as any,
      },
    });

    try {
      const actions = (workflow.actions as unknown as WorkflowAction[]) || [];
      const output = await executeActions(actions, context);

      await prisma.workflowExecution.update({
        where: { id: execution.id },
        data: {
          status: "completed",
          output: output as any,
          completedAt: new Date(),
        },
      });

      results.push({
        workflowId: workflow.id,
        name: workflow.name,
        status: "completed",
        output,
      });
    } catch (error) {
      const errorMsg = (error as Error).message;

      await prisma.workflowExecution.update({
        where: { id: execution.id },
        data: {
          status: "failed",
          error: errorMsg,
          completedAt: new Date(),
        },
      });

      results.push({
        workflowId: workflow.id,
        name: workflow.name,
        status: "failed",
        error: errorMsg,
      });
    }
  }

  return results;
}

/**
 * Evaluate workflow conditions against record data.
 */
function evaluateConditions(
  conditions: WorkflowCondition[],
  data: Record<string, unknown>
): boolean {
  if (conditions.length === 0) return true;

  return conditions.every((condition) => {
    const fieldValue = data[condition.field];
    const targetValue = condition.value;

    try {
      switch (condition.operator) {
        case "eq":
          return fieldValue === targetValue;
        case "neq":
          return fieldValue !== targetValue;
        case "gt":
          return Number(fieldValue) > Number(targetValue);
        case "gte":
          return Number(fieldValue) >= Number(targetValue);
        case "lt":
          return Number(fieldValue) < Number(targetValue);
        case "lte":
          return Number(fieldValue) <= Number(targetValue);
        case "contains":
          return String(fieldValue).includes(String(targetValue));
        case "not_contains":
          return !String(fieldValue).includes(String(targetValue));
        case "in":
          return Array.isArray(targetValue) && targetValue.includes(fieldValue);
        case "not_in":
          return Array.isArray(targetValue) && !targetValue.includes(fieldValue);
        default:
          return true; // Unknown operator — pass through
      }
    } catch {
      return false; // Evaluation error — condition fails
    }
  });
}

/**
 * Execute a list of workflow actions.
 */
async function executeActions(
  actions: WorkflowAction[],
  context: WorkflowContext
): Promise<Record<string, unknown>> {
  const output: Record<string, unknown> = { actions: [] };

  for (const action of actions) {
    try {
      const result = await executeSingleAction(action, context);
      (output.actions as unknown[]).push({ type: action.type, status: "success", result });
    } catch (error) {
      (output.actions as unknown[]).push({ type: action.type, status: "failed", error: (error as Error).message });
    }
  }

  return output;
}

/**
 * Execute a single workflow action.
 */
async function executeSingleAction(
  action: WorkflowAction,
  context: WorkflowContext
): Promise<unknown> {
  switch (action.type) {
    case "log":
      const logMessage = action.config.message || "Workflow action executed";
      console.log(`[Workflow] ${logMessage}`, { projectId: context.projectId, entity: context.entityName });
      return { logged: logMessage };

    case "create_record":
      if (action.config.entity && action.config.data) {
        const { createRecord } = await import("@/lib/db/entity-manager");
        const result = await createRecord(
          context.projectId,
          String(action.config.entity),
          [], // Fields will be fetched from config
          action.config.data as Record<string, unknown>
        );
        return result;
      }
      return { skipped: "Missing entity or data in action config" };

    case "update_record":
      if (action.config.entity && action.config.recordId && action.config.data) {
        const { updateRecord } = await import("@/lib/db/entity-manager");
        const result = await updateRecord(
          context.projectId,
          String(action.config.entity),
          [],
          String(action.config.recordId),
          action.config.data as Record<string, unknown>
        );
        return result;
      }
      return { skipped: "Missing entity, recordId, or data" };

    case "send_notification":
      // Log the notification (in production, integrate with email/push service)
      console.log(`[Notification] ${action.config.title || "Notification"}: ${action.config.message || ""}`);
      return { notified: true, title: action.config.title, message: action.config.message };

    case "webhook":
      if (action.config.url) {
        const webhookRes = await fetch(String(action.config.url), {
          method: String(action.config.method || "POST"),
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            trigger: context.trigger,
            entity: context.entityName,
            record: context.record,
            ...((action.config.payload as Record<string, unknown>) || {}),
          }),
        });
        return { status: webhookRes.status, ok: webhookRes.ok };
      }
      return { skipped: "Missing webhook URL" };

    case "transform_data":
      // Apply field transformations to the triggering record
      if (context.record && action.config.transforms) {
        const transformed = { ...context.record };
        const transforms = action.config.transforms as Record<string, string>;
        for (const [field, expression] of Object.entries(transforms)) {
          try {
            // Simple expression evaluation (safe subset)
            if (expression === "uppercase") {
              transformed[field] = String(transformed[field] || "").toUpperCase();
            } else if (expression === "lowercase") {
              transformed[field] = String(transformed[field] || "").toLowerCase();
            } else if (expression === "now") {
              transformed[field] = new Date().toISOString();
            }
          } catch {
            // Skip failed transforms
          }
        }
        return { transformed };
      }
      return { skipped: "No transforms configured" };

    default:
      return { skipped: `Unknown action type: ${action.type}` };
  }
}

/**
 * Manually trigger a workflow by ID.
 */
export async function triggerWorkflow(
  workflowId: string,
  projectId: string,
  input?: Record<string, unknown>
): Promise<{ status: string; output?: unknown; error?: string }> {
  const workflow = await prisma.workflow.findFirst({
    where: { id: workflowId, projectId },
  });

  if (!workflow) return { status: "failed", error: "Workflow not found" };
  if (!workflow.enabled) return { status: "failed", error: "Workflow is disabled" };

  const trigger = workflow.trigger as { type: string; entity?: string };

  const context: WorkflowContext = {
    projectId,
    entityName: trigger.entity,
    record: input || {},
    trigger: "manual",
  };

  const execution = await prisma.workflowExecution.create({
    data: {
      workflowId: workflow.id,
      projectId,
      status: "running",
      input: (input || {}) as any,
    },
  });

  try {
    const actions = (workflow.actions as unknown as WorkflowAction[]) || [];
    const output = await executeActions(actions, context);

    await prisma.workflowExecution.update({
      where: { id: execution.id },
      data: { status: "completed", output: output as any, completedAt: new Date() },
    });

    return { status: "completed", output };
  } catch (error) {
    const errorMsg = (error as Error).message;
    await prisma.workflowExecution.update({
      where: { id: execution.id },
      data: { status: "failed", error: errorMsg, completedAt: new Date() },
    });
    return { status: "failed", error: errorMsg };
  }
}
