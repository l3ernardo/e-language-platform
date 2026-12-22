
"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { usePathname } from "next/navigation";

import {
  LogoutButton,
} from "@/app/dashboard/logout-button";

import {
  TeacherNavigation,
} from "@/app/teacher/components/teacher-navigation";

const DESKTOP_MEDIA_QUERY =
  "(min-width: 64rem)";

function matchesRoute(
  pathname: string,
  route: string,
): boolean {
  return (
    pathname === route ||
    pathname.startsWith(`${route}/`)
  );
}

function getWorkspacePageTitle(
  pathname: string,
): string {
  if (
    matchesRoute(
      pathname,
      "/teacher/content",
    )
  ) {
    return "Content Library";
  }

  if (
    matchesRoute(
      pathname,
      "/teacher/calendar/availability",
    )
  ) {
    return "Availability settings";
  }

  if (
    matchesRoute(
      pathname,
      "/teacher/calendar",
    )
  ) {
    return "Calendar";
  }

  if (
    matchesRoute(
      pathname,
      "/teacher/students",
    )
  ) {
    return "Students";
  }

  return "Dashboard";
}

export function TeacherWorkspaceShell({
  children,
  displayName,
  isTeacher,
}: {
  children: ReactNode;

  displayName: string;

  isTeacher: boolean;
}) {
  const pathname = usePathname();

  const [
    isMobileNavigationOpen,
    setIsMobileNavigationOpen,
  ] = useState(false);

  const menuButtonRef =
    useRef<HTMLButtonElement>(null);

  const desktopOverviewLinkRef =
    useRef<HTMLAnchorElement>(null);

  const pageTitle =
    getWorkspacePageTitle(pathname);

  const closeMobileNavigation =
    useCallback(() => {
      setIsMobileNavigationOpen(false);
    }, []);

  const restoreNavigationFocus =
    useCallback(() => {
      if (
        window.matchMedia(
          DESKTOP_MEDIA_QUERY,
        ).matches
      ) {
        desktopOverviewLinkRef.current
          ?.focus();

        return;
      }

      menuButtonRef.current?.focus();
    }, []);

  useEffect(() => {
    const desktopMediaQuery =
      window.matchMedia(
        DESKTOP_MEDIA_QUERY,
      );

    const closeNavigationOnDesktop = (
      event: MediaQueryListEvent,
    ) => {
      if (event.matches) {
        setIsMobileNavigationOpen(false);
      }
    };

    desktopMediaQuery.addEventListener(
      "change",
      closeNavigationOnDesktop,
    );

    return () => {
      desktopMediaQuery.removeEventListener(
        "change",
        closeNavigationOnDesktop,
      );
    };
  }, []);

  return (
    <div className="min-h-screen bg-brand-surface font-sans text-brand-text dark:bg-neutral-950 dark:text-neutral-100">
      <TeacherNavigation
        desktopOverviewLinkRef={
          desktopOverviewLinkRef
        }
        isOpen={isMobileNavigationOpen}
        isTeacher={isTeacher}
        onClose={closeMobileNavigation}
        onDialogClose={
          restoreNavigationFocus
        }
      />

      <main className="min-h-screen lg:pl-60">
        <header className="sticky top-0 z-30 flex min-h-16 flex-wrap items-center justify-between gap-x-4 gap-y-3 border-b border-brand-border bg-white/95 px-4 py-3 backdrop-blur-sm dark:border-neutral-800 dark:bg-neutral-950/95 sm:px-6 lg:flex-nowrap lg:px-8 lg:py-0">
          <div className="flex min-w-0 items-center gap-3">
            <button
              ref={menuButtonRef}
              aria-controls="teacher-navigation-drawer"
              aria-expanded={
                isMobileNavigationOpen
              }
              aria-label="Open navigation menu"
              className="inline-flex size-10 shrink-0 items-center justify-center rounded-md border border-brand-border text-brand-deep-navy hover:bg-brand-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800 lg:hidden"
              onClick={() =>
                setIsMobileNavigationOpen(
                  true,
                )
              }
              type="button"
            >
              <span
                aria-hidden="true"
                className="flex flex-col gap-1"
              >
                <span className="h-0.5 w-5 rounded bg-current" />

                <span className="h-0.5 w-5 rounded bg-current" />

                <span className="h-0.5 w-5 rounded bg-current" />
              </span>
            </button>

            <h1 className="min-w-0 text-xl font-semibold tracking-tight text-brand-deep-navy dark:text-neutral-100">
              {pageTitle}
            </h1>
          </div>

          <div className="ml-auto flex min-w-0 max-w-full flex-wrap items-center justify-end gap-x-3 gap-y-2">
            <span className="max-w-56 break-words text-right text-sm text-brand-muted dark:text-neutral-300">
              {displayName}
            </span>

            <LogoutButton />
          </div>
        </header>

        <div className="mx-auto w-full max-w-[1152px] px-5 py-8 sm:px-8 sm:py-10">
          {children}
        </div>
      </main>
    </div>
  );
}
