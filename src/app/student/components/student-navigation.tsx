
"use client";

import Link from "next/link";
import { useEffect, useRef, type RefObject } from "react";
import { usePathname } from "next/navigation";

const navigationItems = [
  { label: "Dashboard", href: "/student" },
  { label: "My Learning", href: "/student/materials" },
  { label: "My Classes", href: "/student/lessons" },
  { label: "My Feedback", href: "/student/feedback" },
  { label: "My Profile", href: "/student/profile" },
] as const;

function isNavigationItemActive(
  pathname: string,
  href: string,
): boolean {
  if (href === "/student") {
    return pathname === href;
  }

  return (
    pathname === href ||
    pathname.startsWith(`${href}/`)
  );
}

export function StudentNavigation({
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
          Student Workspace
        </p>

        <nav
          aria-label="Student workspace navigation"
          className="mt-8 space-y-2"
        >
          {navigationItems.map((item) => {
            const active = isNavigationItemActive(
              pathname,
              item.href,
            );

            return (
              <Link
                key={item.href}
                ref={
                  item.href === "/student"
                    ? desktopOverviewLinkRef
                    : undefined
                }
                aria-current={active ? "page" : undefined}
                className={`block rounded-md px-3 py-2.5 text-sm font-medium outline-offset-2 focus-visible:outline-2 focus-visible:outline-neutral-900 dark:focus-visible:outline-neutral-100 ${
                  active
                    ? "bg-neutral-100 text-neutral-950 dark:bg-neutral-800 dark:text-neutral-100"
                    : "text-neutral-700 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800"
                }`}
                href={item.href}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </aside>

      <dialog
        ref={dialogRef}
        aria-labelledby="student-navigation-heading"
        className="fixed inset-y-0 left-0 m-0 h-dvh max-h-none w-[85vw] max-w-xs border-0 bg-transparent p-0 text-neutral-950 shadow-2xl backdrop:bg-black/50 dark:text-neutral-100 lg:hidden"
        id="student-navigation-drawer"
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
              id="student-navigation-heading"
            >
              Student Workspace navigation
            </h2>

            <button
              autoFocus
              aria-label="Close navigation menu"
              className="inline-flex size-10 shrink-0 items-center justify-center rounded-md border border-neutral-300 text-neutral-800 hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800 dark:focus-visible:outline-neutral-100"
              onClick={onClose}
              type="button"
            >
              <span
                aria-hidden="true"
                className="text-2xl leading-none"
              >
                ×
              </span>
            </button>
          </div>

          <nav
            aria-label="Student workspace navigation"
            className="mt-8 space-y-2"
          >
            {navigationItems.map((item) => {
              const active = isNavigationItemActive(
                pathname,
                item.href,
              );

              return (
                <Link
                  key={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`block rounded-md px-3 py-2.5 text-sm font-medium outline-offset-2 focus-visible:outline-2 focus-visible:outline-neutral-900 dark:focus-visible:outline-neutral-100 ${
                    active
                      ? "bg-neutral-100 text-neutral-950 dark:bg-neutral-800 dark:text-neutral-100"
                      : "text-neutral-700 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800"
                  }`}
                  href={item.href}
                  onClick={onClose}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </dialog>
    </>
  );
}