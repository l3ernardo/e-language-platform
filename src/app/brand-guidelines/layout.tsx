import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

import { BrandNavigation } from "@/components/brand/brand-navigation";
import styles from "./brand-guidelines.module.css";

export const metadata: Metadata = {
  title: "2WE Brand Guidelines",
  description: "The 2WE brand documentation and implementation reference.",
};

export default function BrandGuidelinesLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className={`${styles.brandGuide} min-h-screen bg-brand-surface text-brand-text`}>
      <aside className="border-b border-brand-border bg-white lg:fixed lg:inset-y-0 lg:left-0 lg:w-72 lg:border-b-0 lg:border-r">
        <div className="px-5 py-5 lg:h-dvh lg:overflow-y-auto">
          <Link
            className="inline-block rounded-sm text-xl font-bold outline-offset-4 focus-visible:outline-2 focus-visible:outline-brand-violet"
            href="/brand-guidelines/overview"
          >
            2WE Guidelines
          </Link>
          <p className="mt-1 text-xs text-brand-muted">
            Based on Brand Guidelines v0.5
          </p>
          <details className="mt-4 lg:hidden">
            <summary className="cursor-pointer rounded-md border border-brand-border px-3 py-2 text-sm font-semibold text-brand-text">
              Browse sections
            </summary>
            <div className="mt-4">
              <BrandNavigation />
            </div>
          </details>
          <div className="mt-5 hidden lg:block">
            <BrandNavigation />
          </div>
        </div>
      </aside>
      <main className="mx-auto max-w-6xl px-5 py-8 sm:px-8 lg:ml-72 lg:px-10 lg:py-10">
        {children}
      </main>
    </div>
  );
}
