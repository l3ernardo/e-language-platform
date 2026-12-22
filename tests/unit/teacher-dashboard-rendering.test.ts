import { createElement, type ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: ComponentProps<"a">) => createElement("a", { ...props, href }, children),
}));
vi.mock("next/navigation", () => ({ usePathname: () => "/teacher" }));
vi.mock("@/components/brand/brand-logo", () => ({ BrandLogo: () => createElement("span", null, "2WE") }));

import { TeacherNavigation } from "@/app/teacher/components/teacher-navigation";
import { DashboardIndicators } from "@/app/teacher/components/dashboard/dashboard-indicators";
import { PendingActions } from "@/app/teacher/components/dashboard/pending-actions";
import { TodaysClasses } from "@/app/teacher/components/dashboard/todays-classes";
import type { DashboardClass } from "@/lib/dashboard/todays-classes-query";

const lesson: DashboardClass = {
  id: "class-1", title: "First Encounters", kind: "INDIVIDUAL", status: "PUBLISHED",
  startsAt: "2026-12-22T12:00:00.000Z", endsAt: "2026-12-22T13:00:00.000Z",
  duration: 60, studentNames: ["Emma Johnson"], meetingUrl: "https://meet.google.com/abc-defg-hij",
  href: "/teacher/calendar/lessons/class-1",
};

describe("teacher dashboard presentation", () => {
  it("renders live counts and the real destination links", () => {
    const html = renderToStaticMarkup(createElement(DashboardIndicators, { activeStudents: 12, pendingActionsCount: 2 }));
    expect(html).toContain("12</p>");
    expect(html).toContain("2</p>");
    expect(html).toContain('href="/teacher/students?status=ACTIVE"');
    expect(html).toContain('href="#needs-your-attention"');
  });
  it("renders today's real class, local time, class details and safe Meet link", () => {
    const html = renderToStaticMarkup(createElement(TodaysClasses, { classes: [lesson], timeZone: "America/Sao_Paulo" }));
    expect(html).toContain("First Encounters");
    expect(html).toContain("09:00");
    expect(html).toContain("Emma Johnson");
    expect(html).toContain('href="/teacher/calendar/lessons/class-1"');
    expect(html).toContain('href="https://meet.google.com/abc-defg-hij"');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain("1 class");
  });
  it("preserves completed classes without inventing a Meet link", () => {
    const html = renderToStaticMarkup(createElement(TodaysClasses, { classes: [{ ...lesson, status: "COMPLETED", meetingUrl: null }], timeZone: "UTC" }));
    expect(html).toContain("Completed");
    expect(html).toContain("View class");
    expect(html).not.toContain("Join Meet");
  });
  it("renders timezone and empty states", () => {
    expect(renderToStaticMarkup(createElement(TodaysClasses, { classes: [], timeZone: null }))).toContain("/teacher/calendar/availability");
    expect(renderToStaticMarkup(createElement(TodaysClasses, { classes: [], timeZone: "UTC" }))).toContain("No classes scheduled for today");
    expect(renderToStaticMarkup(createElement(PendingActions, { actions: [], timeZone: "UTC" }))).toContain("all caught up");
  });
  it("never exposes teacher-only links in the non-teacher shell", () => {
    const props = { desktopOverviewLinkRef: { current: null }, expanded: true, onToggle: vi.fn(), isOpen: false, onClose: vi.fn(), onDialogClose: vi.fn() };
    const limited = renderToStaticMarkup(createElement(TeacherNavigation, { ...props, isTeacher: false }));
    expect(limited).toContain('href="/teacher"');
    for (const path of ["students", "calendar", "content", "transcripts"]) expect(limited).not.toContain(`href="/teacher/${path}"`);
    const teacher = renderToStaticMarkup(createElement(TeacherNavigation, { ...props, isTeacher: true }));
    for (const path of ["students", "calendar", "content", "transcripts"]) expect(teacher).toContain(`href="/teacher/${path}"`);
  });
});
