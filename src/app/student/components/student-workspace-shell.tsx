"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";

import { WorkspaceIcon } from "@/components/workspace/workspace-icons";
import { LogoutButton } from "@/app/dashboard/logout-button";
import { StudentNavigation } from "./student-navigation";
import { studentSidebarCookie } from "@/lib/students/student-navigation-preference";

const DESKTOP_MEDIA_QUERY = "(min-width: 64rem)";

export function StudentWorkspaceShell({
  children,
  displayName,
  profileImage,
  initialSidebarExpanded,
}: {
  children: ReactNode;
  displayName: string;
  profileImage: string | null;
  initialSidebarExpanded: boolean;
}) {
  const pathname = usePathname();
  const [isNavigationOpen, setIsNavigationOpen] = useState(false);
  const [expanded, setExpanded] = useState(initialSidebarExpanded);
  const toggleSidebar = () => {
    const next = !expanded;
    setExpanded(next);
    document.cookie = studentSidebarCookie(next) + (window.location.protocol === "https:" ? "; Secure" : "");
  };
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const desktopOverviewLinkRef = useRef<HTMLAnchorElement>(null);

  const closeNavigation = useCallback(() => {
    setIsNavigationOpen(false);
  }, []);

  const restoreNavigationFocus = useCallback(() => {
    if (window.matchMedia(DESKTOP_MEDIA_QUERY).matches) {
      desktopOverviewLinkRef.current?.focus();
      return;
    }

    menuButtonRef.current?.focus();
  }, []);

  useEffect(() => {
    const desktopMediaQuery = window.matchMedia(DESKTOP_MEDIA_QUERY);
    const closeNavigationOnDesktop = (event: MediaQueryListEvent) => {
      if (event.matches) {
        setIsNavigationOpen(false);
      }
    };

    desktopMediaQuery.addEventListener("change", closeNavigationOnDesktop);

    return () => {
      desktopMediaQuery.removeEventListener("change", closeNavigationOnDesktop);
    };
  }, []);

  const initials = displayName.trim().split(/\s+/).slice(0, 2).map(part => Array.from(part)[0]?.toUpperCase()).join("") || "S";
  const isDashboard = pathname === "/student";
  const pageTitle = pathname.startsWith("/student/lessons") ? "My Classes" : pathname.startsWith("/student/materials") ? "My Learning" : pathname.startsWith("/student/feedback") ? "My Feedback" : "My Profile";

  return (
    <div className="min-h-screen bg-[#f5f4fa] font-sans text-brand-text dark:bg-neutral-950 dark:text-neutral-100">
      <StudentNavigation
        desktopOverviewLinkRef={desktopOverviewLinkRef}
        expanded={expanded}
        onToggle={toggleSidebar}
        isOpen={isNavigationOpen}
        onClose={closeNavigation}
        onDialogClose={restoreNavigationFocus}
      />

      <div className={`min-h-screen min-w-0 motion-safe:transition-[padding-left] motion-safe:duration-[180ms] ${expanded ? "lg:pl-[248px]" : "lg:pl-[72px]"}`}>
        <header className="sticky top-0 z-30 flex min-h-[60px] flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-brand-border bg-white/95 px-4 py-3 backdrop-blur-sm dark:border-neutral-800 dark:bg-neutral-950/95 sm:px-6 lg:flex-nowrap lg:px-6 lg:py-0">
          <div className="flex min-w-0 items-center gap-3">
            <button
              ref={menuButtonRef}
              aria-controls="student-navigation-drawer"
              aria-expanded={isNavigationOpen}
              aria-label="Open navigation menu"
              className="inline-flex size-10 shrink-0 items-center justify-center rounded-md border border-brand-border text-brand-deep-navy hover:bg-brand-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800 lg:hidden"
              onClick={() => setIsNavigationOpen(true)}
              type="button"
            >
              <span aria-hidden="true" className="flex flex-col gap-1">
                <span className="h-0.5 w-5 rounded bg-current" />
                <span className="h-0.5 w-5 rounded bg-current" />
                <span className="h-0.5 w-5 rounded bg-current" />
              </span>
            </button>
            <WorkspaceIcon name="GraduationCap" className="size-6 shrink-0 text-brand-violet" />
            <p className="min-w-0 break-words text-base font-bold tracking-tight text-brand-deep-navy dark:text-neutral-100">
              Student Space
            </p>
          </div>

          <div className="ml-auto flex min-w-0 max-w-full flex-wrap items-center justify-end gap-x-3 gap-y-2">
            {profileImage ? (
              <img src={profileImage} alt={displayName} title={displayName} className="size-9 shrink-0 rounded-full object-cover" />
            ) : <span role="img" title={displayName} aria-label={displayName} className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#eeebfa] text-xs font-bold text-[#5141a5] dark:bg-violet-950 dark:text-violet-200">
              {initials}
            </span>}
            <LogoutButton variant="text" />
          </div>
        </header>

        <main className="mx-auto w-full min-w-0 max-w-[1440px] px-4 py-5 sm:px-6 sm:py-6">
          {!isDashboard && <h1 className="sr-only">{pageTitle}</h1>}
          {children}
        </main>
      </div>
    </div>
  );
}
