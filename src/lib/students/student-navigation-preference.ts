export const STUDENT_SIDEBAR_COOKIE = "2connect-student-sidebar";

export function parseStudentSidebarPreference(value: string | undefined): boolean {
  return value === "expanded";
}

export function studentSidebarCookie(expanded: boolean): string {
  return `${STUDENT_SIDEBAR_COOKIE}=${expanded ? "expanded" : "collapsed"}; Path=/student; Max-Age=31536000; SameSite=Lax`;
}

export function isStudentNavigationActive(pathname: string, href: string): boolean {
  return href === "/student" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
}
