import { getStudentMeetingAccess } from "@/lib/meetings/student-meeting-access";

type StudentMeetingAccessProps = {
  lessonId: string;
};

export async function StudentMeetingAccess({
  lessonId,
}: StudentMeetingAccessProps) {
  const result = await getStudentMeetingAccess({
    lessonId,
  });

  return (
    <section
      aria-labelledby="meeting-access-heading"
      className="space-y-4 rounded-lg border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900"
    >
      <div className="space-y-1">
        <h3
          id="meeting-access-heading"
          className="text-lg font-semibold"
        >
          Online classroom
        </h3>

        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          Google Meet
        </p>
      </div>

      {result.success ? (
        <a
          href={result.data.meetingUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700 focus-visible:outline-2 focus-visible:outline-offset-2 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
        >
          Join meeting
        </a>
      ) : (
        <p
          role="status"
          className="text-sm text-neutral-500"
        >
          Meeting access is currently unavailable.
        </p>
      )}
    </section>
  );
}