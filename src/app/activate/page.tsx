
import { Suspense } from "react";
import type { Metadata } from "next";

import { ActivationForm } from "./activation-form";

export const metadata: Metadata = {
  title: "Activate account",
  referrer: "no-referrer",
  robots: {
    index: false,
    follow: false,
  },
};

type ActivationPageProps = {
  searchParams: Promise<{
    token?: string | string[];
  }>;
};

async function ActivationContent({
  searchParams,
}: ActivationPageProps) {
  const params = await searchParams;
  const token = params.token;

  if (
    typeof token !== "string" ||
    !/^[a-f0-9]{64}$/.test(token)
  ) {
    return (
      <p role="alert">
        Invalid invitation link. Contact your administrator.
      </p>
    );
  }

  return <ActivationForm token={token} />;
}

export default function ActivationPage({
  searchParams,
}: ActivationPageProps) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-neutral-50 p-6 dark:bg-neutral-950">
      <div className="w-full max-w-md space-y-6 rounded-xl border border-neutral-200 bg-white p-8 dark:border-neutral-800 dark:bg-neutral-900">

        <section className="space-y-2">
          <h1 className="text-2xl font-semibold">
            Activate your account
          </h1>

          <p className="text-sm text-neutral-600 dark:text-neutral-400">
            Welcome to the Teaching Workspace.
            Create your password to get started.
          </p>
        </section>

        <Suspense fallback={<p>Loading invitation...</p>}>
          <ActivationContent searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
