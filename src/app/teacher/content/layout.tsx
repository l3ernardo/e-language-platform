
import {
  Suspense,
  type ReactNode,
} from "react";

import { connection } from "next/server";

import {
  requireTeacher,
} from "@/lib/students/require-teacher";

import {
  ContentNavigation,
} from "./components/content-navigation";

import {
  CatalogStateProvider,
} from "./components/catalog-state-provider";

import {
  CatalogReturnNavigation,
} from "./components/catalog-return-navigation";

async function AuthorizedContentLayout({
  children,
}: {
  children: ReactNode;
}) {
  await connection();

  await requireTeacher();

  return (
    <CatalogStateProvider>
      <div className="@container min-w-0 space-y-5">
        <header className="min-w-0 space-y-4 rounded-xl border border-brand-border bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900 sm:p-5">
          <h1 className="text-3xl font-bold tracking-tight text-brand-deep-navy dark:text-neutral-100">Content Library</h1>
          <ContentNavigation />
        </header>

        <CatalogReturnNavigation />

        {children}
      </div>
    </CatalogStateProvider>
  );
}

export default function ContentLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <p
          role="status"
          className="p-6 text-sm text-brand-muted dark:text-neutral-400"
        >
          Loading Content Library...
        </p>
      }
    >
      <AuthorizedContentLayout>
        {children}
      </AuthorizedContentLayout>
    </Suspense>
  );
}
