"use client";

import Link from "next/link";
import { useEffect, useRef, type RefObject } from "react";
import { usePathname } from "next/navigation";

export function TeacherNavigation({
  desktopOverviewLinkRef,
  isOpen,
  onClose,
  onDialogClose,
}: {
  desktopOverviewLinkRef: RefObject<HTMLAnchorElement | null>;
  isOpen: boolean;
  onClose: () => void;
  onDialogClose: () => void;
}) {
  const pathname = usePathname();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const isOverviewActive = pathname === "/teacher";

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) {
      return;
    }

    if (isOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-60 border-r border-neutral-200 bg-white px-4 py-6 dark:border-neutral-800 dark:bg-neutral-950 lg:block">
        <p className="px-3 text-sm font-semibold tracking-wide text-neutral-900 dark:text-neutral-100">
          Teacher Workspace
        </p>
        <nav aria-label="Teacher workspace navigation" className="mt-8">
          <Link
            ref={desktopOverviewLinkRef}
            aria-current={isOverviewActive ? "page" : undefined}
            className="block rounded-md bg-neutral-100 px-3 py-2.5 text-sm font-medium text-neutral-950 outline-offset-2 focus-visible:outline-2 focus-visible:outline-neutral-900 dark:bg-neutral-800 dark:text-neutral-100 dark:focus-visible:outline-neutral-100"
            href="/teacher"
          >
            Overview
          </Link>
        </nav>
      </aside>

      <dialog
        ref={dialogRef}
        aria-labelledby="teacher-navigation-heading"
        className="fixed inset-y-0 left-0 m-0 h-dvh max-h-none w-[85vw] max-w-xs border-0 bg-transparent p-0 text-neutral-950 shadow-2xl backdrop:bg-black/50 dark:text-neutral-100 lg:hidden"
        id="teacher-navigation-drawer"
        onCancel={onClose}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            onClose();
          }
        }}
        onClose={onDialogClose}
      >
        <div className="h-full overflow-y-auto bg-white px-4 py-5 dark:bg-neutral-950">
          <div className="flex items-center justify-between gap-3">
            <h2
              className="text-sm font-semibold tracking-wide"
              id="teacher-navigation-heading"
            >
              Teacher Workspace navigation
            </h2>
            <button
              autoFocus
              aria-label="Close navigation menu"
              className="inline-flex size-10 shrink-0 items-center justify-center rounded-md border border-neutral-300 text-neutral-800 hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800 dark:focus-visible:outline-neutral-100"
              onClick={onClose}
              type="button"
            >
              <span aria-hidden="true" className="text-2xl leading-none">
                ×
              </span>
            </button>
          </div>

          <nav aria-label="Teacher workspace navigation" className="mt-8">
            <Link
              aria-current={isOverviewActive ? "page" : undefined}
              className="block rounded-md bg-neutral-100 px-3 py-2.5 text-sm font-medium text-neutral-950 outline-offset-2 focus-visible:outline-2 focus-visible:outline-neutral-900 dark:bg-neutral-800 dark:text-neutral-100 dark:focus-visible:outline-neutral-100"
              href="/teacher"
              onClick={onClose}
            >
              Overview
            </Link>
          </nav>
        </div>
      </dialog>
    </>
  );
}