export const TEACHER_SIDEBAR_COOKIE = "2we-teacher-sidebar";

export function parseTeacherSidebarPreference(value: string | undefined): boolean {
  // The Teacher workspace has always opened with expanded desktop navigation.
  return value !== "collapsed";
}

export function teacherSidebarCookie(expanded: boolean): string {
  return `${TEACHER_SIDEBAR_COOKIE}=${expanded ? "expanded" : "collapsed"}; Path=/teacher; Max-Age=31536000; SameSite=Lax`;
}

export function isTeacherNavigationActive(pathname: string, href: string): boolean {
  return href === "/teacher" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
}
