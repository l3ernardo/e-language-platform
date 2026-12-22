import { availabilityCalendarPalette, lessonCalendarPalette } from "@/components/calendar/calendar-presentation";

export function CalendarLegend() {
  return (
    <section aria-label="Calendar legend" className="space-y-3 rounded-lg border border-brand-border bg-[#f5f4fa] p-3 dark:border-neutral-800 dark:bg-neutral-800/40">
      <ul className="flex flex-wrap gap-x-4 gap-y-2 text-xs font-medium text-brand-muted dark:text-neutral-300">
        {Object.entries(lessonCalendarPalette).map(([label, colors]) => (
          <li key={label} className="flex items-center gap-2">
            <span aria-hidden="true" className="size-3 shrink-0 rounded-sm border" style={{ backgroundColor: colors.backgroundColor, borderColor: colors.borderColor }} />
            {label}
          </li>
        ))}
        <li className="flex items-center gap-2"><span aria-hidden="true" className="size-3 shrink-0 rounded-sm border" style={{ backgroundColor: availabilityCalendarPalette.configured.backgroundColor, borderColor: availabilityCalendarPalette.configured.borderColor }} />Teaching hours</li>
        <li className="flex items-center gap-2"><span aria-hidden="true" className="size-3 shrink-0 rounded-sm border" style={{ backgroundColor: availabilityCalendarPalette.unavailable.backgroundColor, borderColor: availabilityCalendarPalette.unavailable.borderColor }} />Unavailable</li>
      </ul>
      <p className="text-xs leading-5 text-brand-muted dark:text-neutral-400">Teaching hours do not guarantee bookable time. Draft lessons do not reserve availability.</p>
    </section>
  );
}
