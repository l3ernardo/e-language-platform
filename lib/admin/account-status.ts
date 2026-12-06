
export const ACCOUNT_STATUSES = [
  "ACTIVE",
  "PENDING_ACTIVATION",
  "SUSPENDED",
] as const;

export type AccountStatus =
  (typeof ACCOUNT_STATUSES)[number];

type AccountStatusInput = {
  banned: boolean | null;
  banExpires: Date | null;
  accounts: { id: string }[];
};

export function getAccountStatus(
  user: AccountStatusInput,
  now = new Date(),
): AccountStatus {
  const suspended =
    Boolean(user.banned) &&
    (!user.banExpires || user.banExpires >= now);

  if (suspended) {
    return "SUSPENDED";
  }

  if (user.accounts.length === 0) {
    return "PENDING_ACTIVATION";
  }

  return "ACTIVE";
}

export const ACCOUNT_STATUS_LABELS: Record<
  AccountStatus,
  string
> = {
  ACTIVE: "Active",
  PENDING_ACTIVATION: "Pending activation",
  SUSPENDED: "Suspended",
};
