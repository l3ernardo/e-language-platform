
import { Suspense } from "react";

import { requireAuth } from "@/lib/auth-authorization";
import { LogoutButton } from "./logout-button";

export default function DashboardPage() {
  return (
    <Suspense fallback={<p className="p-8">Loading dashboard...</p>}>
      <AuthenticatedDashboard />
    </Suspense>
  );
}

async function AuthenticatedDashboard() {
  const user = await requireAuth();

  return (
    <main className="min-h-screen p-8">
      <h1 className="text-3xl font-bold">Dashboard</h1>

      <section className="mt-6 rounded-lg border p-6">
        <h2 className="text-xl font-semibold">
          Welcome, {user.name}!
        </h2>

        <p className="mt-2 text-gray-600">
          You are successfully authenticated.
        </p>

        <p className="mt-4 text-sm">
          Email: {user.email}
        </p>

        <p className="mt-2 text-sm">
          Role: {user.role}
        </p>

        <LogoutButton />
      </section>
    </main>
  );
}
