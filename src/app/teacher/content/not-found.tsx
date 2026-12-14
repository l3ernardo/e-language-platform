
import Link from "next/link";

export default function ContentNotFound() {
  return (
    <section className="space-y-4 rounded-lg border border-neutral-200 bg-white p-8 dark:border-neutral-800 dark:bg-neutral-900">
      <h2 className="text-xl font-semibold">
        Content not found
      </h2>

      <p className="max-w-lg text-sm leading-6 text-neutral-600 dark:text-neutral-400">
        The requested content does not exist
        or is not available to your account.
      </p>

      <Link
        href="/teacher/content"
        className="inline-flex rounded-md border border-neutral-300 px-4 py-2.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 dark:border-neutral-700"
      >
        Return to Content Library
      </Link>
    </section>
  );
}
