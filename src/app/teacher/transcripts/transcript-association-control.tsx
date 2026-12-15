
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Select } from "@/app/components/ui/controls";
import { Button } from "@/app/components/ui/primitives";

type EligibleLesson = {
  id: string;
  student: {
    name: string;
  };
  lesson: {
    title: string;
    startsAt: Date;
  };
};

type TranscriptAssociationControlProps = {
  assetId: string;
  eligibleLessons: EligibleLesson[];
};

export function TranscriptAssociationControl({
  assetId,
  eligibleLessons,
}: TranscriptAssociationControlProps) {
  const router = useRouter();

  const [lessonBookingId, setLessonBookingId] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function handleAssociate() {
    if (!lessonBookingId || pending) return;

    setPending(true);
    setError("");

    try {
      const response = await fetch(
        "/api/teacher/transcripts/associations",
        {
          method: "POST",
          credentials: "same-origin",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            assetId,
            lessonBookingId,
          }),
        },
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        setError(
          typeof result.message === "string"
            ? result.message
            : "Unable to associate this transcript.",
        );
        return;
      }

      router.refresh();
    } catch {
      setError(
        "Unable to associate the transcript. Please try again.",
      );
    } finally {
      setPending(false);
    }
  }

  if (eligibleLessons.length === 0) {
    return (
      <p className="text-sm text-neutral-500">
        No eligible lessons available for association.
      </p>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Select
        value={lessonBookingId}
        onChange={(event) => setLessonBookingId(event.target.value)}
        disabled={pending}
        className="max-w-xs"
        aria-label="Select lesson to associate"
      >
        <option value="">Select a lesson</option>

        {eligibleLessons.map((booking) => (
          <option key={booking.id} value={booking.id}>
            {booking.student.name} — {booking.lesson.title} (
            {new Date(booking.lesson.startsAt).toLocaleDateString()})
          </option>
        ))}
      </Select>

      <Button
        type="button"
        onClick={handleAssociate}
        disabled={!lessonBookingId || pending}
        variant="outline"
      >
        {pending ? "Associating..." : "Associate with lesson"}
      </Button>

      {error && (
        <p role="alert" className="w-full text-sm text-red-700 dark:text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}

