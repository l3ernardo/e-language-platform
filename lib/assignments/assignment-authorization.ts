type AccountState = {
  id: string;
  role: string;
  banned: boolean | null;
  banExpires: Date | null;
};

export function isAccountSuspended(
  account: AccountState,
  now = new Date(),
): boolean {
  return (
    Boolean(account.banned) &&
    (
      account.banExpires === null ||
      account.banExpires >= now
    )
  );
}

export function isCurrentTeacher(
  account: AccountState,
  now = new Date(),
): boolean {
  return (
    account.role === "TEACHER" &&
    !isAccountSuspended(account, now)
  );
}

export function isCurrentStudent(
  account: AccountState,
  now = new Date(),
): boolean {
  return (
    account.role === "STUDENT" &&
    !isAccountSuspended(account, now)
  );
}

export function isActiveLinkedStudent(
  student: {
    status: string;
    userId: string | null;
  },
  authenticatedUserId: string,
): boolean {
  return (
    student.status === "ACTIVE" &&
    student.userId === authenticatedUserId
  );
}
