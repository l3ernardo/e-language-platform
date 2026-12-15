
import { Suspense } from "react";

import { resolveDashboardRoute } from "./dashboard-resolver";

export default function DashboardPage() {
  return (
    <Suspense fallback={<p role="status" className="p-8">Loading workspace...</p>}>
      <WorkspaceResolver />
    </Suspense>
  );
}

async function WorkspaceResolver() {
  return resolveDashboardRoute();
}
