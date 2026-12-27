import { isUserRole, type UserRole } from "@/lib/auth-roles";

export const PROFILE_FIELDS = [
  "personal.name", "personal.preferredName", "personal.email", "personal.phone",
  "personal.dateOfBirth", "personal.guardianContact", "learning.language",
  "learning.proficiencyLevel", "learning.goals", "learning.currentFocus",
  "enrollment.status", "enrollment.statusReason", "enrollment.statusHistory",
  "enrollment.expectedReturnDate", "academic.progress", "academic.attendance",
  "academic.assessments", "academic.publishedFeedback", "academic.privateNotes",
  "academic.internalRecords",
] as const;

export type ProfileField = (typeof PROFILE_FIELDS)[number];
export type ProfileFieldAction = "VIEW" | "EDIT" | "MANAGE";
type FieldGrants = Partial<Record<ProfileField, readonly ProfileFieldAction[]>>;

const TEACHER_GRANTS = Object.fromEntries(
  PROFILE_FIELDS.map((field) => [field, ["VIEW", "EDIT", "MANAGE"] as const]),
) as unknown as Record<ProfileField, readonly ProfileFieldAction[]>;

const STUDENT_VIEW_FIELDS: readonly ProfileField[] = [
  "personal.name", "personal.preferredName", "personal.email", "personal.phone",
  "learning.language", "learning.proficiencyLevel", "learning.goals",
  "learning.currentFocus", "enrollment.status", "academic.progress",
  "academic.attendance", "academic.assessments", "academic.publishedFeedback",
];

const PARENT_VIEW_FIELDS: readonly ProfileField[] = [
  "personal.name", "personal.preferredName", "learning.language",
  "learning.proficiencyLevel", "learning.goals", "learning.currentFocus",
  "enrollment.status", "academic.progress", "academic.attendance",
  "academic.publishedFeedback",
];

const viewOnly = (fields: readonly ProfileField[]): FieldGrants =>
  Object.fromEntries(fields.map((field) => [field, ["VIEW"]]));

const ROLE_FIELD_GRANTS: Record<UserRole, FieldGrants> = {
  ADMIN: {},
  TEACHER: TEACHER_GRANTS,
  STUDENT: { ...viewOnly(STUDENT_VIEW_FIELDS), "personal.preferredName": ["VIEW", "EDIT"], "personal.phone": ["VIEW", "EDIT"], "learning.goals": ["VIEW", "EDIT"] },
  PARENT: viewOnly(PARENT_VIEW_FIELDS),
};

export function canAccessProfileField(
  role: unknown,
  field: ProfileField,
  action: ProfileFieldAction = "VIEW",
): boolean {
  if (!isUserRole(role)) return false;
  return ROLE_FIELD_GRANTS[role][field]?.includes(action) ?? false;
}

export function getPermittedProfileValue<T>(
  role: unknown,
  field: ProfileField,
  value: T,
): T | null {
  return canAccessProfileField(role, field) ? value : null;
}
