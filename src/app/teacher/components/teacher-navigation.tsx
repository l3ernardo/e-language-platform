
"use client";

import Link from "next/link";

import {
  useEffect,
  useRef,
  type RefObject,
} from "react";

import { usePathname } from "next/navigation";

type WorkspaceNavigationItem = {
  href: string;
  label: string;
  teacherOnly: boolean;
  exact: boolean;
};

const workspaceNavigationItems:
  readonly WorkspaceNavigationItem[] = [
    {
      href: "/teacher",
      label: "Dashboard",
      teacherOnly: false,
      exact: true,
    },
    {
      href: "/teacher/students",
      label: "Students",
      teacherOnly: true,
      exact: false,
    },
    {
      href: "/teacher/calendar",
      label: "Calendar",
      teacherOnly: true,
      exact: false,
    },
    {
      href: "/teacher/content",
      label: "Content Library",
      teacherOnly: true,
      exact: false,
    },
    {
      href: "/teacher/transcripts",
      label: "Transcripts",
      teacherOnly: true,
      exact: false,
    },
  ];

function isNavigationItemActive(
  pathname: string,
  item: WorkspaceNavigationItem,
): boolean {
  if (item.exact) {
    return pathname === item.href;
  }

  return (
    pathname === item.href ||
    pathname.startsWith(`${item.href}/`)
  );
}

function workspaceLinkClass(
  isActive: boolean,
): string {
  return [
    "mb-1 block rounded-md px-3 py-2.5 text-sm font-medium outline-offset-2 focus-visible:outline-2 focus-visible:outline-neutral-900 dark:focus-visible:outline-neutral-100",

    isActive
      ? "bg-neutral-100 text-neutral-950 dark:bg-neutral-800 dark:text-neutral-100"
      : "text-neutral-700 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800",
  ].join(" ");
}

export function TeacherNavigation({
  desktopOverviewLinkRef,
  isOpen,
  isTeacher,
  onClose,
  onDialogClose,
}: {
  desktopOverviewLinkRef:
    RefObject<HTMLAnchorElement | null>;

  isOpen: boolean;

  isTeacher: boolean;

  onClose: () => void;

  onDialogClose: () => void;
}) {
  const pathname = usePathname();

  const dialogRef =
    useRef<HTMLDialogElement>(null);

  const visibleItems =
    workspaceNavigationItems.filter(
      (item) =>
        !item.teacherOnly || isTeacher,
    );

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
        <div className="px-3">
          <p className="text-base font-bold tracking-tight text-neutral-900 dark:text-neutral-100">2Connect</p>
          <p className="text-[9px] font-semibold tracking-[0.18em] text-neutral-500">LANGUAGE SCHOOL</p>
        </div>
        <p className="mt-8 px-3 text-[10px] font-semibold tracking-[0.16em] text-neutral-400">TEACHER SPACE</p>

        <nav
          aria-label="Teacher workspace navigation"
          className="mt-8"
        >
          {visibleItems.map((item) => {
            const active =
              isNavigationItemActive(
                pathname,
                item,
              );

            return (
              <Link
                key={item.href}
                ref={
                  item.href === "/teacher"
                    ? desktopOverviewLinkRef
                    : undefined
                }
                aria-current={
                  active ? "page" : undefined
                }
                className={
                  workspaceLinkClass(active)
                }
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
        aria-labelledby="teacher-navigation-heading"
        className="fixed inset-y-0 left-0 m-0 h-dvh max-h-none w-[85vw] max-w-xs border-0 bg-transparent p-0 text-neutral-950 shadow-2xl backdrop:bg-black/50 dark:text-neutral-100 lg:hidden"
        id="teacher-navigation-drawer"
        onCancel={onClose}
        onClick={(event) => {
          if (
            event.target ===
            event.currentTarget
          ) {
            onClose();
          }
        }}
        onClose={onDialogClose}
      >
        <div className="h-full overflow-y-auto bg-white px-4 py-5 dark:bg-neutral-950">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-base font-bold tracking-tight">2Connect</p>
              <p className="text-[9px] font-semibold tracking-[0.18em] text-neutral-500">LANGUAGE SCHOOL</p>
              <h2 className="mt-5 text-[10px] font-semibold tracking-[0.16em] text-neutral-400" id="teacher-navigation-heading">
                TEACHER SPACE
              </h2>
            </div>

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
            aria-label="Teacher workspace navigation"
            className="mt-8"
          >
            {visibleItems.map((item) => {
              const active =
                isNavigationItemActive(
                  pathname,
                  item,
                );

              return (
                <Link
                  key={item.href}
                  aria-current={
                    active ? "page" : undefined
                  }
                  className={
                    workspaceLinkClass(active)
                  }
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
