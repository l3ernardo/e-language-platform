import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";

import {
  requireTeacher,
} from "@/lib/students/require-teacher";

import {
  ContentPackForm,
} from "../../components/content-pack-form";

async function NewContentPackContent() {
  await connection();
  await requireTeacher();

  return (
    <div className="min-w-0 max-w-4xl space-y-5">
      <Link
        href="/teacher/content/packs"
        className="text-sm font-medium text-brand-deep-navy underline-offset-4 hover:text-brand-violet hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:text-neutral-300"
      >
        ← All Learning Sequences
      </Link>

      <header className="space-y-2">
        <h2 className="text-2xl font-bold tracking-tight text-brand-deep-navy dark:text-neutral-100">
          New Learning Sequence
        </h2>

        <p className="text-sm text-brand-muted dark:text-neutral-400">
          Create a collection of reusable Building Blocks.
        </p>
      </header>

      <ContentPackForm />
    </div>
  );
}

export default function NewContentPackPage() {
  return (
    <Suspense
      fallback={
        <p role="status" className="text-sm text-brand-muted dark:text-neutral-400">
          Loading Learning Sequence form...
        </p>
      }
    >
      <NewContentPackContent />
    </Suspense>
  );
}