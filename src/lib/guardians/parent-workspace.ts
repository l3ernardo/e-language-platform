import { cache } from "react";

import { requirePermission } from "@/lib/auth-authorization";

export const requireParentWorkspaceAccess = cache(() =>
  requirePermission("parent-learning-space"),
);
