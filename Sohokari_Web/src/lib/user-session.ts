import type { UserRole } from "@/types/models";

/** What /api/auth/me tells the browser about the signed-in person. */
export type UserSession = {
  userId: string | null;
  role: UserRole | null;
  email: string | null;
  name: string | null;
  profilePhoto: string | null;
  hasSession: true;
};

const ROLES: readonly string[] = ["CUSTOMER", "PROVIDER", "ADMIN"] satisfies UserRole[];

function asRole(value: unknown): UserRole | null {
  return typeof value === "string" && ROLES.includes(value) ? (value as UserRole) : null;
}

/** From the access token alone. Its subject is the email, so there is no user id. */
export function sessionFromToken(payload: { sub?: string; role?: string; email?: string; name?: string }): UserSession {
  return {
    userId: null,
    role: asRole(payload.role),
    email: payload.email ?? payload.sub ?? null,
    name: payload.name ?? null,
    profilePhoto: null,
    hasSession: true,
  };
}

/** From the backend's /users/me: the real user id and the current photo. */
export function sessionFromProfile(profile: {
  id: string;
  name?: string | null;
  email?: string | null;
  role?: string | null;
  profilePhoto?: string | null;
}): UserSession {
  return {
    userId: profile.id,
    role: asRole(profile.role),
    email: profile.email ?? null,
    name: profile.name ?? null,
    profilePhoto: profile.profilePhoto || null,
    hasSession: true,
  };
}
