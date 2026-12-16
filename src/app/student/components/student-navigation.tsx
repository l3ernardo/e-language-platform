"use client";

import Link from "next/link";
import { useEffect, useRef, type RefObject } from "react";
import { usePathname } from "next/navigation";
import { WorkspaceBrand } from "@/components/workspace/workspace-brand";
import { isStudentNavigationActive } from "@/lib/students/student-navigation-preference";

const navigationItems = [
  { label: "Dashboard", href: "/student", icon: "LayoutDashboard" },
  { label: "My Learning", href: "/student/materials", icon: "BookOpen" },
  { label: "My Classes", href: "/student/lessons", icon: "CalendarDays" },
  { label: "My Feedback", href: "/student/feedback", icon: "MessagesSquare" },
  { label: "My Profile", href: "/student/profile", icon: "UserRound" },
] as const;

const iconPaths = {
  LayoutDashboard: "M3 3h7v10H3z M14 3h7v6h-7z M3 17h7v4H3z M14 13h7v8h-7z",
  BookOpen: "M12 6c-3-3-6-3-10-2v15c4-1 7-1 10 2 3-3 6-3 10-2V4c-4-1-7-1-10 2z M12 6v15",
  CalendarDays: "M3 5h18v16H3z M7 3v4 M17 3v4 M3 10h18 M7 14h2 M15 14h2 M7 18h2",
  MessagesSquare: "M3 3h15v12H8l-5 4z M21 7v14l-5-4h-5",
  UserRound: "M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9z M4 21v-2a8 8 0 0 1 16 0v2",
  PanelLeftOpen: "M3 3h18v18H3z M9 3v18 M13 9l3 3-3 3",
  PanelLeftClose: "M3 3h18v18H3z M9 3v18 M16 9l-3 3 3 3",
} as const;

function NavigationIcon({ name }: { name: keyof typeof iconPaths }) {
  return <svg aria-hidden="true" focusable="false" className="size-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={iconPaths[name]} /></svg>;
}

function linkClass(active: boolean, collapsed: boolean) {
  return [
    "group relative flex min-h-11 items-center gap-3 rounded-md text-sm font-medium outline-offset-2 focus-visible:outline-2 focus-visible:outline-neutral-900 dark:focus-visible:outline-neutral-100 motion-safe:transition-colors motion-safe:duration-[180ms]",
    collapsed ? "justify-center px-0" : "px-3",
    active ? "bg-neutral-200 font-semibold text-neutral-950 dark:bg-neutral-800 dark:text-neutral-100" : "text-neutral-700 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800",
  ].join(" ");
}

export function StudentNavigation({
  desktopOverviewLinkRef,
  expanded,
  onToggle,
  isOpen,
  onClose,
  onDialogClose,
}: {
  desktopOverviewLinkRef: RefObject<HTMLAnchorElement | null>;
  expanded: boolean;
  onToggle: () => void;
  isOpen: boolean;
  onClose: () => void;
  onDialogClose: () => void;
}) {
  const pathname = usePathname();
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen && !dialog.open) dialog.showModal();
    else if (!isOpen && dialog.open) dialog.close();
  }, [isOpen]);

  return (
    <>
      <aside id="student-desktop-sidebar" className={`fixed inset-y-0 left-0 z-40 hidden flex-col border-r [@media(max-height:400px)]:overflow-y-auto border-neutral-200 bg-white px-3 py-4 dark:border-neutral-800 dark:bg-neutral-950 lg:flex motion-safe:transition-[width] motion-safe:duration-[180ms] ${expanded ? "w-[248px]" : "w-[72px]"}`}>
        <div className="min-w-0 overflow-hidden">
          <WorkspaceBrand workspace="student" collapsed={!expanded} />
        </div>
        <nav aria-label="Student workspace navigation" className="mt-6 min-h-0 space-y-2 [@media(max-height:480px)]:mt-2 [@media(max-height:480px)]:space-y-0">
          {navigationItems.map(item => {
            const active = isStudentNavigationActive(pathname, item.href);
            return (
              <Link key={item.href} ref={item.href === "/student" ? desktopOverviewLinkRef : undefined} href={item.href}
                aria-current={active ? "page" : undefined} aria-label={item.label} title={!expanded ? item.label : undefined}
                className={linkClass(active, !expanded)}>
                <NavigationIcon name={item.icon} />
                {expanded ? <span className="min-w-0 truncate">{item.label}</span> : (
                  <span aria-hidden="true" className="pointer-events-none absolute left-full [@media(max-height:400px)]:hidden top-1/2 z-50 ml-3 -translate-y-1/2 whitespace-nowrap rounded-md bg-neutral-900 px-3 py-2 text-xs text-white opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 dark:bg-neutral-100 dark:text-neutral-900">{item.label}</span>
                )}
              </Link>
            );
          })}
        </nav>
        <button type="button" onClick={onToggle} aria-controls="student-desktop-sidebar" aria-expanded={expanded}
          aria-label={expanded ? "Collapse sidebar" : "Expand sidebar"}
          className={`mt-auto flex min-h-11 shrink-0 items-center gap-3 rounded-md border border-neutral-200 text-sm font-medium text-neutral-700 hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 dark:border-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-800 ${expanded ? "px-3" : "justify-center"}`}>
          <NavigationIcon name={expanded ? "PanelLeftClose" : "PanelLeftOpen"} />
          {expanded && <span className="min-w-0 truncate">Collapse sidebar</span>}
        </button>
      </aside>
      <dialog ref={dialogRef} aria-labelledby="student-navigation-heading"
        className="fixed inset-y-0 left-0 m-0 h-dvh max-h-none w-[85vw] max-w-xs border-0 bg-transparent p-0 text-neutral-950 shadow-2xl backdrop:bg-black/50 dark:text-neutral-100 lg:hidden"
        id="student-navigation-drawer" onCancel={event => { event.preventDefault(); onClose(); }}
        onClick={event => { if (event.target === event.currentTarget) onClose(); }}
        onClose={onDialogClose}>
        <div className="h-full overflow-y-auto bg-white px-4 py-5 dark:bg-neutral-950">
          <div className="flex items-start justify-between gap-3">
            <h2 id="student-navigation-heading" className="sr-only">Student Space navigation</h2>
            <div className="min-w-0 flex-1"><WorkspaceBrand workspace="student" /></div>
            <button autoFocus aria-label="Close navigation menu" type="button" onClick={onClose}
              className="inline-flex size-10 shrink-0 items-center justify-center rounded-md border border-neutral-300 text-neutral-800 hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800 dark:focus-visible:outline-neutral-100">
              <span aria-hidden="true" className="text-2xl leading-none">×</span>
            </button>
          </div>
          <nav aria-label="Student workspace navigation" className="mt-8 space-y-2">
            {navigationItems.map(item => (
              <Link key={item.href} href={item.href} onClick={onClose}
                aria-current={isStudentNavigationActive(pathname, item.href) ? "page" : undefined}
                className={linkClass(isStudentNavigationActive(pathname, item.href), false)}>
                <NavigationIcon name={item.icon} />
                <span className="min-w-0 break-words">{item.label}</span>
              </Link>
            ))}
          </nav>
        </div>
      </dialog>
    </>
  );
}
