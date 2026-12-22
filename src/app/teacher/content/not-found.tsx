
import Link from "next/link";

export default function ContentNotFound() {
  return (
    <section className="space-y-4 rounded-xl border border-brand-border bg-white p-8 dark:border-neutral-800 dark:bg-neutral-900">
      <h2 className="text-xl font-bold text-brand-deep-navy dark:text-neutral-100">
        Content not found
      </h2>

      <p className="max-w-lg text-sm leading-6 text-brand-muted dark:text-neutral-400">
        The requested content does not exist
        or is not available to your account.
      </p>

      <Link
        href="/teacher/content"
        className="inline-flex min-h-11 rounded-lg border border-brand-border px-4 py-2.5 text-sm font-medium text-brand-deep-navy hover:bg-brand-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800"
      >
        Return to Content Library
      </Link>
    </section>
  );
}
