import { isUserRole, type UserRole } from "@/lib/auth-roles";

export const PROFILE_FIELDS = [
  "personal.name",
  "personal.preferredName",
  "personal.email",
  "personal.phone",
  "personal.dateOfBirth",
  "personal.guardianContact",
  "learning.language",
  "learning.proficiencyLevel",
  "learning.goals",
  "learning.currentFocus",
  "enrollment.status",
  "enrollment.statusReason",
  "enrollment.statusHistory",
  "enrollment.expectedReturnDate",
  "academic.progress",
  "academic.attendance",
  "academic.assessments",
  "academic.publishedFeedback",
  "academic.privateNotes",
  "academic.internalRecords",
] as const;

export type ProfileField = (typeof PROFILE_FIELDS)[number];
export type ProfileFieldAction = "VIEW" | "EDIT" | "MANAGE";

type FieldGrants = Partial<
  Record<ProfileField, readonly ProfileFieldAction[]>
>;

// Every key is generated from PROFILE_FIELDS; the assertion bridges the
// limitation that Object.fromEntries cannot preserve the tuple's key union.
const TEACHER_GRANTS = Object.fromEntries(
  PROFILE_FIELDS.map((field) => [
    field,
    ["VIEW", "EDIT", "MANAGE"] as const,
  ]),
) as unknown as Record<ProfileField, readonly ProfileFieldAction[]>;

const STUDENT_VIEW_FIELDS: readonly ProfileField[] = [
  "personal.name",
  "personal.preferredName",
  "personal.email",
  "personal.phone",
  "learning.language",
  "learning.proficiencyLevel",
  "learning.goals",
  "learning.currentFocus",
  "enrollment.status",
  "academic.progress",
  "academic.attendance",
  "academic.assessments",
  "academic.publishedFeedback",
];

const PARENT_VIEW_FIELDS: readonly ProfileField[] = [
  "personal.name",
  "personal.preferredName",
  "learning.language",
  "learning.proficiencyLevel",
  "learning.goals",
  "enrollment.status",
  "academic.progress",
  "academic.attendance",
  "academic.publishedFeedback",
];

const viewOnly = (fields: readonly ProfileField[]): FieldGrants =>
  Object.fromEntries(fields.map((field) => [field, ["VIEW"]]));

const ROLE_FIELD_GRANTS: Record<UserRole, FieldGrants> = {
  // Platform administration is not student-profile access. Account identity
  // metadata is exposed through the dedicated Identity & Access services.
  ADMIN: {},
  TEACHER: TEACHER_GRANTS,
  STUDENT: viewOnly(STUDENT_VIEW_FIELDS),
  PARENT: viewOnly(PARENT_VIEW_FIELDS),
};

/**
 * Central field-level policy for student profile experiences.
 *
 * This is a capability policy, not a replacement for resource ownership checks.
 * Callers must still scope student records to the authenticated user, teacher
 * authorization scope, or an active guardian-student relationship.
 */
export function canAccessProfileField(
  role: unknown,
  field: ProfileField,
  action: ProfileFieldAction = "VIEW",
): boolean {
  if (!isUserRole(role)) {
    return false;
  }

  return ROLE_FIELD_GRANTS[role][field]?.includes(action) ?? false;
}

export function getPermittedProfileValue<T>(
  role: unknown,
  field: ProfileField,
  value: T,
): T | null {
  return canAccessProfileField(role, field) ? value : null;
}
