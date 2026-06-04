import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/auth-options";
import { Errors } from "@/lib/api/error-handler";

/**
 * Get the current authenticated user's ID.
 * Throws Errors.unauthorized() if not authenticated.
 */
export async function requireAuth(): Promise<string> {
  const session = await getServerSession(authOptions);
  if (!session?.user || !(session.user as { id?: string }).id) {
    throw Errors.unauthorized();
  }
  return (session.user as { id: string }).id;
}

/**
 * Verify that a project belongs to the current user.
 */
export async function requireProjectAccess(projectId: string, userId: string): Promise<void> {
  const { default: prisma } = await import("@/lib/db/prisma");
  const project = await prisma.project.findFirst({
    where: { id: projectId, userId },
  });
  if (!project) {
    throw Errors.notFound("Project");
  }
}
