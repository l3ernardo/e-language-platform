/** Assignment dates use the English UI locale and UTC calendar date. */
const assignmentDateFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC",
  year: "numeric",
  month: "short",
  day: "numeric",
});

export function formatAssignmentDate(value: Date): string {
  return assignmentDateFormatter.format(new Date(value));
}
