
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
      label: "Overview",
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

function NavigationIcon({ href }: { href: string }) {
  const paths: Record<string, string> = {
    "/teacher": "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
    "/teacher/students": "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M22 21v-2a4 4 0 0 0-3-4 M16 3a4 4 0 0 1 0 8",
    "/teacher/calendar": "M4 5h16v16H4z M8 3v4 M16 3v4 M4 10h16 M8 14h2 M14 14h2 M8 17h2",
    "/teacher/content": "M4 5h4v15H4z M10 5h4v15h-4z M16 6l4-1 3 14-4 1z",
    "/teacher/transcripts": "M5 3h14v18H5z M8 8h8 M8 12h8 M8 16h5",
  };

  return <svg aria-hidden="true" className="size-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d={paths[href]} /></svg>;
}

function workspaceLinkClass(
  isActive: boolean,
): string {
  return [
    "mb-1 flex items-center gap-3 rounded-md border-l-4 px-3 py-2.5 text-sm font-medium transition-colors duration-[180ms] motion-reduce:transition-none outline-offset-2 focus-visible:outline-2 focus-visible:outline-brand-accent-ink dark:focus-visible:outline-brand-accent",

    isActive
      ? "border-brand-accent bg-brand-accent-soft font-semibold text-brand-charcoal dark:bg-brand-accent dark:text-brand-on-accent"
      : "border-transparent text-brand-ink hover:bg-brand-accent-soft hover:text-brand-charcoal dark:text-neutral-300 dark:hover:bg-brand-accent-soft dark:hover:text-brand-charcoal",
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
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-60 border-r border-workspace-border bg-workspace-surface px-4 py-6 dark:border-neutral-800 dark:bg-neutral-950 lg:block">
        <p className="px-3 text-sm font-semibold tracking-wide text-neutral-900 dark:text-neutral-100">
          <span className="text-xl font-bold tracking-tight text-brand-ink dark:text-white">2connect<span className="text-brand-accent">.</span></span>
          <span className="mt-2 block text-xs font-medium text-brand-ink dark:text-neutral-300">Learning Platform</span>
        </p>

        <nav
          aria-label="Teacher workspace navigation"
          className="mt-8"
        >
          <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-widest text-brand-ink dark:text-neutral-400">Workspace</p>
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
                <NavigationIcon href={item.href} />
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
        <div className="h-full overflow-y-auto bg-workspace-surface px-4 py-5 dark:bg-neutral-950">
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
                  <NavigationIcon href={item.href} />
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
