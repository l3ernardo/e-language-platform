/** Display colors only; lesson and availability semantics remain in the domain services. */
export const lessonCalendarPalette = {
  Reserved: { backgroundColor: "#1D4ED8", borderColor: "#1E40AF", textColor: "#FFFFFF" },
  Confirmed: { backgroundColor: "#166534", borderColor: "#14532D", textColor: "#FFFFFF" },
  Draft: { backgroundColor: "#EEEBFA", borderColor: "#8071C8", textColor: "#40318B" },
  Cancelled: { backgroundColor: "#B91C1C", borderColor: "#991B1B", textColor: "#FFFFFF" },
  Completed: { backgroundColor: "#4B5563", borderColor: "#374151", textColor: "#FFFFFF" },
} as const;

export const availabilityCalendarPalette = {
  configured: { backgroundColor: "#E5E7EB", borderColor: "#D1D5DB", textColor: "#374151" },
  unavailable: { backgroundColor: "#FEE2E2", borderColor: "#FCA5A5", textColor: "#991B1B" },
} as const;
