
"use client";

import { authClient } from "@/lib/auth-client";
import { useRouter } from "next/navigation";

export function LogoutButton() {
  const router = useRouter();

  async function handleLogout() {
    try {
      const { error } = await authClient.signOut();

      if (error) {
        console.error("Logout failed:", error);
        return;
      }

      router.replace("/sign-in");
      router.refresh();
    } catch (error) {
      console.error("Unexpected logout error:", error);
    }
  }

  return (
    <button
      onClick={handleLogout}
      className="rounded-md border border-brand-deep-navy bg-white px-4 py-2 text-sm font-medium text-brand-deep-navy hover:bg-brand-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:hover:bg-neutral-800"
    >
      Sign out
    </button>
  );
}
