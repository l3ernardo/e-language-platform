
import {
    isUserRole,
    type UserRole,
  } from "@/lib/auth-roles";
  
  export const PERMISSIONS = [
    "teacher-workspace",
    "student-learning-space",
    "administrative-functions",
  ] as const;
  
  export type Permission = (typeof PERMISSIONS)[number];
  
  const ROLE_PERMISSIONS: Record<UserRole, readonly Permission[]> = {
    ADMIN: [
      "teacher-workspace",
      "student-learning-space",
      "administrative-functions",
    ],
    TEACHER: [
      "teacher-workspace",
    ],
    STUDENT: [
      "student-learning-space",
    ],
  };
  
  export function canAccessPermission(
    role: unknown,
    permission: Permission,
  ): boolean {
    if (!isUserRole(role)) {
      return false;
    }
  
    return ROLE_PERMISSIONS[role].includes(permission);
  }
  