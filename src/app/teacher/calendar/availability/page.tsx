import { AvailabilityEditor } from "@/app/teacher/calendar/availability-editor";
import {
  getSchedulingSettings,
  getSchedulingTimeZoneOptions,
} from "@/lib/scheduling/availability-service";

import { Suspense } from "react";

async function TeacherAvailabilityContent() {
  
  const settings = await getSchedulingSettings();
  const timeZoneOptions = getSchedulingTimeZoneOptions();

  return (
    <div className="space-y-8">
      <header className="space-y-2 rounded-xl bg-brand-charcoal p-6 text-white">
        <h2 className="text-2xl font-semibold tracking-tight">
          Manage teaching availability
        </h2>
        <p className="max-w-3xl text-sm leading-6 text-neutral-300">
          Set your recurring weekly hours and dates that replace them. These
          settings describe availability, not confirmed or bookable lessons.
        </p>
      </header>
      <AvailabilityEditor
        key={settings.revision}
        settings={settings}
        timeZoneOptions={timeZoneOptions}
      />
    </div>
  );
}

export default function TeacherAvailabilityPage() {
  return (
    <Suspense
      fallback={
        <div role="status" className="p-6 text-sm text-neutral-500">
          Loading availability...
        </div>
      }
    >
      <TeacherAvailabilityContent />
    </Suspense>
  );
}
