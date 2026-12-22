import type { User } from "@shared/schema";

export const OFFICIAL_ROLES = new Set(["admin", "talento", "operaciones"]);

export function isOfficialRole(role: string | null | undefined): boolean {
  return typeof role === "string" && OFFICIAL_ROLES.has(role);
}

export function ownsUserResource(
  authenticatedUserId: number,
  resourceUserId: number | null | undefined,
): boolean {
  return resourceUserId === authenticatedUserId;
}

export function canReadUserRegistrations(
  authenticatedUser: Pick<User, "id" | "role">,
  requestedUserId: number,
): boolean {
  return authenticatedUser.role === "admin" || authenticatedUser.id === requestedUserId;
}

export function isSeedRouteAvailable(nodeEnv: string | undefined): boolean {
  return nodeEnv !== "production";
}
