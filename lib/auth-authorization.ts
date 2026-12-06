
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";
import {
  isUserRole,
  type UserRole,
} from "@/lib/auth-roles";

import {
  canAccessPermission,
  type Permission,
} from "@/lib/auth-permissions";

import { prisma } from "@/lib/prisma";


export async function getCurrentUser() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    return null;
  }

  const currentUser = await prisma.user.findUnique({
    where: {
      id: session.user.id,
    },
    select: {
      role: true,
      banned: true,
      banExpires: true,
    },
  });

  if (!currentUser) {
    return null;
  }

  const suspended =
    Boolean(currentUser.banned) &&
    (!currentUser.banExpires ||
      currentUser.banExpires >= new Date());

  if (suspended) {
    return null;
  }

  return {
    ...session.user,
    role: currentUser.role,
  };
}


export async function requireAuth() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/sign-in");
  }

  return user;
}

export async function requireRole(
  allowedRoles: UserRole | UserRole[],
) {
  const user = await requireAuth();

  const roles = Array.isArray(allowedRoles)
    ? allowedRoles
    : [allowedRoles];

  if (!isUserRole(user.role) || !roles.includes(user.role)) {
    redirect("/unauthorized");
  }

  return user;
}

export async function requirePermission(
  permission: Permission,
) {
  const user = await requireAuth();

  if (!canAccessPermission(user.role, permission)) {
    redirect("/unauthorized");
  }

  return user;
}