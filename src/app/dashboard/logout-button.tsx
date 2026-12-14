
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
      className="rounded-md border px-4 py-2 text-sm font-medium hover:bg-gray-100"
    >
      Sign out
    </button>
  );
}
