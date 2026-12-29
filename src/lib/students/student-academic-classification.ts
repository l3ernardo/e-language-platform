type AcademicClass = { status: string; bookingStatus: string; startsAt: Date; endsAt: Date };

export function classifyAcademicClass(item: AcademicClass, now: Date) {
  if (item.bookingStatus === "CONFIRMED") {
    if ((item.status === "COMPLETED" || item.status === "PUBLISHED") && item.endsAt <= now) return "completed";
    if (item.status === "PUBLISHED" && item.startsAt > now) return "upcoming";
    if (item.status === "PUBLISHED" && item.startsAt <= now && item.endsAt > now) return "ongoing";
  }
  if (item.bookingStatus === "REQUESTED" && item.status === "PUBLISHED" && item.startsAt > now) return "pending";
  return "other";
}
