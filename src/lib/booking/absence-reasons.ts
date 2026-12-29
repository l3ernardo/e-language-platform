export const ABSENCE_REASONS = [
  { value: "HEALTH", label: "Health reasons" },
  { value: "PERSONAL_FAMILY", label: "Personal or family circumstances" },
  { value: "WORK_STUDY", label: "Work or study commitments" },
  { value: "TECHNICAL", label: "Technical difficulties" },
  { value: "OTHER", label: "Other" },
] as const;

export const ABSENCE_REASON_VALUES = ["HEALTH", "PERSONAL_FAMILY", "WORK_STUDY", "TECHNICAL", "OTHER"] as const;
export const ABSENCE_DETAILS_MAX_LENGTH = 1000;

export function getAbsenceReasonLabel(reason: string | null | undefined) {
  return ABSENCE_REASONS.find((option) => option.value === reason)?.label ?? null;
}
