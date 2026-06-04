import { NextResponse } from "next/server";
import prisma from "@/lib/db/prisma";
import { requireAuth } from "@/lib/api/api-helpers";
import { successResponse, errorResponse, safeParseBody, Errors } from "@/lib/api/error-handler";
import { validateConfig } from "@/lib/validation/config-validator";

// GET /api/projects — List all projects for the authenticated user
export async function GET() {
  try {
    const userId = await requireAuth();

    const projects = await prisma.project.findMany({
      where: { userId },
      include: {
        _count: {
          select: { entities: true, workflows: true },
        },
      },
      orderBy: { updatedAt: "desc" },
    });

    return successResponse(projects);
  } catch (error) {
    return errorResponse(error);
  }
}

// POST /api/projects — Create a new project
export async function POST(req: Request) {
  try {
    const userId = await requireAuth();
    const body = await safeParseBody(req);

    if (!body) {
      throw Errors.badRequest("Request body is required");
    }

    const { name, description, config } = body as {
      name?: string;
      description?: string;
      config?: unknown;
    };

    if (!name || typeof name !== "string") {
      throw Errors.badRequest("Project name is required");
    }

    // Validate config if provided
    let validatedConfig = {};
    if (config) {
      const result = validateConfig(config);
      validatedConfig = result.config;
    }

    const project = await prisma.project.create({
      data: {
        name,
        description: description || "",
        config: validatedConfig as Record<string, unknown>,
        userId,
      },
    });

    return successResponse(project, undefined, 201);
  } catch (error) {
    return errorResponse(error);
  }
}
