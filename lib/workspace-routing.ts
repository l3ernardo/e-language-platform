export function getWorkspaceDestination(
  role: unknown,
  studentProfileStatus?: string | null,
) {
  if (role === "ADMIN") {
    return "/admin";
  }

  if (role === "TEACHER") {
    return "/teacher";
  }

  if (role === "STUDENT" && studentProfileStatus === "ACTIVE") {
    return "/student";
  }

  return "/unauthorized";
}
