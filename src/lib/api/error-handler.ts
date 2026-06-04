import { NextResponse } from "next/server";
import type { ApiError, ApiResponse } from "@/lib/types/config";

// ─── Standardized Error Handling ───────────────────────────────────────────────

export class AppError extends Error {
  constructor(
    public code: string,
    message: string,
    public statusCode: number = 400,
    public details?: Record<string, unknown>
  ) {
    super(message);
    this.name = "AppError";
  }
}

/**
 * Create a success response.
 */
export function successResponse<T>(data: T, meta?: Record<string, unknown>, status = 200) {
  const body: ApiResponse<T> = { success: true, data };
  if (meta) {
    body.meta = meta as ApiResponse["meta"];
  }
  return NextResponse.json(body, { status });
}

/**
 * Create an error response from an AppError or unknown error.
 */
export function errorResponse(error: unknown): NextResponse {
  if (error instanceof AppError) {
    const body: ApiResponse = {
      success: false,
      error: {
        code: error.code,
        message: error.message,
        details: error.details,
      },
    };
    return NextResponse.json(body, { status: error.statusCode });
  }

  // Unknown error — don't leak internals
  console.error("Unhandled API error:", error);
  const body: ApiResponse = {
    success: false,
    error: {
      code: "INTERNAL_ERROR",
      message: "An unexpected error occurred",
    },
  };
  return NextResponse.json(body, { status: 500 });
}

/**
 * Wrap an async handler with error catching.
 */
export function withErrorHandler(
  handler: (req: Request, context: { params: Promise<Record<string, string>> }) => Promise<NextResponse>
) {
  return async (req: Request, context: { params: Promise<Record<string, string>> }) => {
    try {
      return await handler(req, context);
    } catch (error) {
      return errorResponse(error);
    }
  };
}

// ─── Common Error Factories ────────────────────────────────────────────────────

export const Errors = {
  notFound: (resource: string) =>
    new AppError("NOT_FOUND", `${resource} not found`, 404),

  unauthorized: () =>
    new AppError("UNAUTHORIZED", "Authentication required", 401),

  forbidden: () =>
    new AppError("FORBIDDEN", "You don't have permission to access this resource", 403),

  badRequest: (message: string, details?: Record<string, unknown>) =>
    new AppError("BAD_REQUEST", message, 400, details),

  validationError: (errors: Array<{ field: string; message: string }>) =>
    new AppError("VALIDATION_ERROR", "Validation failed", 422, { errors }),

  conflict: (message: string) =>
    new AppError("CONFLICT", message, 409),

  tooManyRequests: () =>
    new AppError("TOO_MANY_REQUESTS", "Rate limit exceeded", 429),
} as const;

/**
 * Parse JSON body safely — never throws.
 */
export async function safeParseBody(req: Request): Promise<Record<string, unknown> | null> {
  try {
    const text = await req.text();
    if (!text) return null;
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/**
 * Parse query params from URL.
 */
export function parseQueryParams(url: string): Record<string, string> {
  try {
    const { searchParams } = new URL(url);
    const params: Record<string, string> = {};
    searchParams.forEach((value, key) => {
      params[key] = value;
    });
    return params;
  } catch {
    return {};
  }
}
