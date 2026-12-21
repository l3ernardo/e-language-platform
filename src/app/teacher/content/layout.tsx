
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
      <div className="space-y-6">
        <ContentNavigation />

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
