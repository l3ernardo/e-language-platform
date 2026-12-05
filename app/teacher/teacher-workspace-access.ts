import { cache } from "react";

import { requirePermission } from "@/lib/auth-authorization";

export const requireTeacherWorkspaceAccess = cache(() =>
  requirePermission("teacher-workspace"),
);
