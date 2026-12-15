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
    <div className="space-y-6">
      <Link
        href="/teacher/content/packs"
        className="text-sm text-neutral-600 hover:underline dark:text-neutral-400"
      >
        ← All Learning Sequences
      </Link>

      <header className="space-y-2">
        <h2 className="text-2xl font-semibold">
          New Learning Sequence
        </h2>

        <p className="text-sm text-neutral-600 dark:text-neutral-400">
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
        <p role="status" className="text-sm">
          Loading Learning Sequence form...
        </p>
      }
    >
      <NewContentPackContent />
    </Suspense>
  );
}