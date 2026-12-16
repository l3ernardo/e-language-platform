
"use client";

import { useState } from "react";

type Transcript = {
  id: string;
  filename: string;
  status: string;
  createdAt: string;
};

type Assessment = {
  sourceTranscriptId: string | null;
  observations: string | null;
  strengths: string | null;
  areasForImprovement: string | null;
  pronunciationNotes: string | null;
  nextSteps: string | null;
  publishedAt: string | null;
} | null;

type TranscriptFinding = {
  kind: "strength" | "development_area" | "observation";
  area:
    | "language_use"
    | "grammar"
    | "vocabulary"
    | "communication_strategy"
    | "other";
  observation: string;
  evidenceQuote: string | null;
  evidenceStatus: "supported" | "insufficient";
};

type TranscriptAnalysis = {
  observations: TranscriptFinding[];
  suggestedNextSteps: {
    suggestion: string;
    basedOnFindingIndexes: number[];
  }[];
  limitations: string[];
};

type AnalysisApiResponse = {
  success?: boolean;
  data?: {
    analysis: TranscriptAnalysis;
    model: string;
    provider: string;
  };
  error?: {
    message?: string;
  };
  message?: string;
};

type Props = {
  lessonBookingId: string;
  transcripts: Transcript[];
  assessment: Assessment;
};

export function TeacherClassAssessmentForm({
  lessonBookingId,
  transcripts,
  assessment,
}: Props) {
  const [sourceTranscriptId, setSourceTranscriptId] = useState(
    assessment?.sourceTranscriptId ?? "",
  );

  const [observations, setObservations] = useState(
    assessment?.observations ?? "",
  );
  const [strengths, setStrengths] = useState(
    assessment?.strengths ?? "",
  );
  const [areasForImprovement, setAreasForImprovement] = useState(
    assessment?.areasForImprovement ?? "",
  );
  const [pronunciationNotes, setPronunciationNotes] = useState(
    assessment?.pronunciationNotes ?? "",
  );
  const [nextSteps, setNextSteps] = useState(
    assessment?.nextSteps ?? "",
  );

  const currentSnapshot = JSON.stringify({
    sourceTranscriptId,
    observations,
    strengths,
    areasForImprovement,
    pronunciationNotes,
    nextSteps,
  });
  const [savedSnapshot, setSavedSnapshot] = useState(currentSnapshot);
  const isDirty = currentSnapshot !== savedSnapshot;

  const [publishedAt, setPublishedAt] = useState(assessment?.publishedAt ?? null);
  const [hasSavedAssessment, setHasSavedAssessment] = useState(Boolean(assessment));
  const [publishing, setPublishing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const [analyzing, setAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<TranscriptAnalysis | null>(null);
  const [analysisModel, setAnalysisModel] = useState<string | null>(null);

  const [editedFindings, setEditedFindings] = useState<
    Record<number, string>
  >({});

  const [editingFindings, setEditingFindings] = useState<
    Record<number, boolean>
  >({});

  const [reviewedFindings, setReviewedFindings] = useState<
    Record<number, "accepted" | "discarded">
  >({});

  const [reviewedNextSteps, setReviewedNextSteps] = useState<
    Record<number, "accepted" | "discarded">
  >({});

  async function handleAnalyzeTranscript() {
    if (!sourceTranscriptId || analyzing) {
      return;
    }

    setAnalyzing(true);
    setEditedFindings({});
    setEditingFindings({});
    setReviewedFindings({});
    setReviewedNextSteps({});
    setAnalysisError(null);
    setAnalysis(null);
    setAnalysisModel(null);

    try {
      const response = await fetch("/api/teacher/transcripts/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          lessonBookingId,
          transcriptId: sourceTranscriptId,
        }),
      });

      const result =
        (await response.json()) as AnalysisApiResponse;

      if (!response.ok || !result.data?.analysis) {
        throw new Error(
          result.error?.message ??
            result.message ??
            "Unable to analyze the transcript.",
        );
      }

      setAnalysis(result.data.analysis);

      setEditedFindings(
        Object.fromEntries(
          result.data.analysis.observations.map((finding, index) => [
            index,
            finding.observation,
          ]),
        ),
      );

      setAnalysisModel(result.data.model);
    } catch (err) {
      setAnalysisError(
        err instanceof Error
          ? err.message
          : "An unexpected analysis error occurred.",
      );
    } finally {
      setAnalyzing(false);
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setSaving(true);
    setError(null);
    setSuccess(false);

    try {
      const response = await fetch("/api/teacher/class-assessments", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          lessonBookingId,
          sourceTranscriptId: sourceTranscriptId || null,
          observations,
          strengths,
          areasForImprovement,
          pronunciationNotes,
          nextSteps,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error?.message ??
            result.message ??
            "Unable to save the assessment.",
        );
      }

      setSuccess(true);
      setHasSavedAssessment(true);
      setSavedSnapshot(currentSnapshot);
      setPublishedAt(null);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "An unexpected error occurred.",
      );
    } finally {
      setSaving(false);
    }
  }



  async function handlePublish() {
    if (!hasSavedAssessment || publishing || publishedAt) return;

    setPublishing(true);
    setError(null);

    try {
      const response = await fetch("/api/teacher/class-assessments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lessonBookingId }),
      });
      const result = await response.json();

      if (!response.ok || !result.data?.publishedAt) {
        throw new Error(
          result.error?.message ?? result.message ?? "Unable to publish feedback.",
        );
      }

      setPublishedAt(result.data.publishedAt);
      setSuccess(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "An unexpected publication error occurred.");
    } finally {
      setPublishing(false);
    }
  }

  function appendText(current: string, value: string): string {
    const normalized = value.trim();

    if (!normalized || current.includes(normalized)) {
      return current;
    }

    return current.trim()
      ? `${current.trim()}\n${normalized}`
      : normalized;
  }

  function acceptFinding(index: number, finding: TranscriptFinding) {
    if (finding.evidenceStatus !== "supported") {
      return;
    }

    const text = editedFindings[index] ?? finding.observation;

    switch (finding.kind) {
      case "strength":
        setStrengths((current) => appendText(current, text));
        break;

      case "development_area":
        setAreasForImprovement((current) => appendText(current, text));
        break;

      case "observation":
        setObservations((current) => appendText(current, text));
        break;
    }

    setReviewedFindings((current) => ({
      ...current,
      [index]: "accepted",
    }));

    setEditingFindings((current) => ({
      ...current,
      [index]: false,
    }));
  }

  function discardFinding(index: number) {
    setReviewedFindings((current) => ({
      ...current,
      [index]: "discarded",
    }));

    setEditingFindings((current) => ({
      ...current,
      [index]: false,
    }));
  }

  function acceptNextStep(index: number, suggestion: string) {
    setNextSteps((current) => appendText(current, suggestion));

    setReviewedNextSteps((current) => ({
      ...current,
      [index]: "accepted",
    }));
  }

  function discardNextStep(index: number) {
    setReviewedNextSteps((current) => ({
      ...current,
      [index]: "discarded",
    }));
  }

  const fields = [
    {
      label: "Observations",
      description: "General observations from the lesson.",
      value: observations,
      setter: setObservations,
    },
    {
      label: "Strengths",
      description: "What did the student do well?",
      value: strengths,
      setter: setStrengths,
    },
    {
      label: "Areas for improvement",
      description: "Which areas need further practice?",
      value: areasForImprovement,
      setter: setAreasForImprovement,
    },
    {
      label: "Pronunciation notes",
      description: "Teacher observations about pronunciation.",
      value: pronunciationNotes,
      setter: setPronunciationNotes,
    },
    {
      label: "Next steps",
      description: "Recommended activities and learning priorities.",
      value: nextSteps,
      setter: setNextSteps,
    },
  ];

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-6 rounded-lg border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900"
    >
      <div className="space-y-2">
        <h2 className="text-lg font-semibold">Assessment notes</h2>

        <p className="text-sm text-neutral-500">
          Record your professional observations. These notes form
          the teacher-reviewed assessment for this lesson.
        </p>
      </div>

      <div className="space-y-2">
        <label
          htmlFor="sourceTranscriptId"
          className="block text-sm font-medium"
        >
          Reference transcript
        </label>

        <select
          id="sourceTranscriptId"
          value={sourceTranscriptId}
          disabled={analyzing}
          onChange={(event) => {
            setSourceTranscriptId(event.target.value);
            setAnalysis(null);
            setAnalysisModel(null);
            setAnalysisError(null);
            setReviewedFindings({});
            setReviewedNextSteps({});
            setEditedFindings({});
            setEditingFindings({});
          }}
          className="w-full rounded-md border border-neutral-300 bg-transparent px-3 py-2 text-sm disabled:opacity-50 dark:border-neutral-700"
        >
          <option value="">No transcript selected</option>

          {transcripts
            .filter((transcript) => transcript.status === "READY")
            .map((transcript) => (
              <option key={transcript.id} value={transcript.id}>
                {transcript.filename} —{" "}
                {new Intl.DateTimeFormat("en-GB", {
                  timeZone: "UTC",
                }).format(new Date(transcript.createdAt))}
              </option>
            ))}
        </select>

        <p className="text-xs text-neutral-500">
          The transcript is supporting reference material.
          Your assessment remains your professional judgment.
        </p>
      </div>

      {sourceTranscriptId && (
        <section className="space-y-3 rounded-lg border border-blue-200 bg-blue-50 p-4 dark:border-blue-900 dark:bg-blue-950/30">
          <div>
            <h3 className="text-sm font-semibold">
              AI-assisted transcript analysis
            </h3>

            <p className="mt-1 text-xs text-neutral-600 dark:text-neutral-400">
              Generate suggestions from the selected transcript.
              Review all findings before using them in your assessment.
            </p>
          </div>

          <button
            type="button"
            onClick={handleAnalyzeTranscript}
            disabled={analyzing}
            className="rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {analyzing
              ? "Analyzing transcript..."
              : analysis
                ? "Analyze again"
                : "Analyze transcript"}
          </button>

          {analyzing && (
            <p
              role="status"
              className="text-sm text-neutral-600 dark:text-neutral-400"
            >
              The AI is reviewing the transcript. This may take a moment.
            </p>
          )}

          {analysisError && (
            <p role="alert" className="text-sm text-red-600">
              {analysisError}
            </p>
          )}

          {analysis && (
            <div className="space-y-4 border-t border-blue-200 pt-4 dark:border-blue-900">
              <div>
                <h4 className="text-sm font-semibold">
                  Analysis suggestions
                </h4>

                {analysisModel && (
                  <p className="mt-1 text-xs text-neutral-500">
                    Generated using {analysisModel}
                  </p>
                )}
              </div>

              {analysis.observations.length === 0 ? (
                <p className="text-sm text-neutral-600 dark:text-neutral-400">
                  No sufficiently supported observations were identified.
                </p>
              ) : (
                <div className="space-y-3">
                  {analysis.observations.map((finding, index) => {
                    const reviewStatus = reviewedFindings[index];
                    const isEditing = editingFindings[index] ?? false;
                    const findingText =
                      editedFindings[index] ?? finding.observation;

                    return (
                      <article
                        key={index}
                        className="rounded-md border border-neutral-200 bg-white p-3 dark:border-neutral-700 dark:bg-neutral-900"
                      >
                        <div className="flex flex-wrap gap-2 text-xs">
                          <span className="rounded bg-neutral-100 px-2 py-1 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">
                            {finding.kind.replace("_", " ")}
                          </span>

                          <span className="rounded bg-neutral-100 px-2 py-1 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">
                            {finding.area.replace("_", " ")}
                          </span>
                        </div>

                        {isEditing ? (
                          <textarea
                            value={findingText}
                            onChange={(event) =>
                              setEditedFindings((current) => ({
                                ...current,
                                [index]: event.target.value,
                              }))
                            }
                            maxLength={5000}
                            rows={3}
                            className="mt-3 w-full rounded-md border border-neutral-300 bg-transparent px-3 py-2 text-sm dark:border-neutral-700"
                          />
                        ) : (
                          <p className="mt-2 text-sm">{findingText}</p>
                        )}

                        {finding.evidenceQuote && (
                          <blockquote className="mt-2 border-l-2 border-blue-400 pl-3 text-sm italic text-neutral-600 dark:text-neutral-400">
                            &ldquo;{finding.evidenceQuote}&rdquo;
                          </blockquote>
                        )}

                        {finding.evidenceStatus === "insufficient" && (
                          <p className="mt-2 text-xs text-amber-700 dark:text-amber-400">
                            Insufficient transcript evidence. This
                            finding cannot be accepted into the assessment.
                          </p>
                        )}

                        {reviewStatus ? (
                          <p className="mt-3 text-xs font-medium text-neutral-500">
                            {reviewStatus === "accepted"
                              ? "Accepted into teacher assessment"
                              : "Discarded"}
                          </p>
                        ) : (
                          <div className="mt-3 flex flex-wrap gap-2">
                            {isEditing ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setEditingFindings((current) => ({
                                      ...current,
                                      [index]: false,
                                    }))
                                  }
                                  className="rounded-md border border-neutral-300 px-3 py-1.5 text-xs dark:border-neutral-700"
                                >
                                  Done editing
                                </button>

                                <button
                                  type="button"
                                  onClick={() =>
                                    setEditedFindings((current) => ({
                                      ...current,
                                      [index]: finding.observation,
                                    }))
                                  }
                                  className="rounded-md border border-neutral-300 px-3 py-1.5 text-xs dark:border-neutral-700"
                                >
                                  Reset text
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  setEditingFindings((current) => ({
                                    ...current,
                                    [index]: true,
                                  }))
                                }
                                className="rounded-md border border-neutral-300 px-3 py-1.5 text-xs dark:border-neutral-700"
                              >
                                Edit
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => acceptFinding(index, finding)}
                              disabled={
                                finding.evidenceStatus !== "supported" ||
                                isEditing ||
                                !findingText.trim()
                              }
                              className="rounded-md bg-green-700 px-3 py-1.5 text-xs font-medium text-white disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              Accept
                            </button>

                            <button
                              type="button"
                              onClick={() => discardFinding(index)}
                              className="rounded-md border border-red-300 px-3 py-1.5 text-xs text-red-700 dark:border-red-900 dark:text-red-400"
                            >
                              Discard
                            </button>
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}

              {analysis.suggestedNextSteps.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-sm font-semibold">
                    Suggested next steps
                  </h4>

                  <ul className="space-y-3">
                    {analysis.suggestedNextSteps.map((step, index) => {
                      const reviewStatus = reviewedNextSteps[index];

                      return (
                        <li
                          key={index}
                          className="rounded-md border border-neutral-200 bg-white p-3 text-sm dark:border-neutral-700 dark:bg-neutral-900"
                        >
                          <p>{step.suggestion}</p>

                          {step.basedOnFindingIndexes.length > 0 && (
                            <p className="mt-1 text-xs text-neutral-500">
                              Based on findings:{" "}
                              {step.basedOnFindingIndexes
                                .map((findingIndex) => findingIndex + 1)
                                .join(", ")}
                            </p>
                          )}

                          {reviewStatus ? (
                            <p className="mt-2 text-xs font-medium text-neutral-500">
                              {reviewStatus === "accepted"
                                ? "Accepted into teacher assessment"
                                : "Discarded"}
                            </p>
                          ) : (
                            <div className="mt-3 flex gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  acceptNextStep(index, step.suggestion)
                                }
                                className="rounded-md bg-green-700 px-3 py-1.5 text-xs font-medium text-white"
                              >
                                Accept
                              </button>

                              <button
                                type="button"
                                onClick={() => discardNextStep(index)}
                                className="rounded-md border border-red-300 px-3 py-1.5 text-xs text-red-700 dark:border-red-900 dark:text-red-400"
                              >
                                Discard
                              </button>
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}

              {analysis.limitations.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-sm font-semibold">
                    Analysis limitations
                  </h4>

                  <ul className="list-disc space-y-1 pl-5 text-xs text-neutral-600 dark:text-neutral-400">
                    {analysis.limitations.map((limitation, index) => (
                      <li key={index}>{limitation}</li>
                    ))}
                  </ul>
                </div>
              )}

              <p className="border-t border-blue-200 pt-3 text-xs text-neutral-600 dark:border-blue-900 dark:text-neutral-400">
                These are AI-generated suggestions, not official
                assessment results. Only accepted suggestions are
                copied into your assessment. Your professional
                judgment remains authoritative.
              </p>
            </div>
          )}
        </section>
      )}

      {fields.map((field) => (
        <div key={field.label} className="space-y-2">
          <label className="block text-sm font-medium">
            {field.label}
          </label>

          <p className="text-xs text-neutral-500">
            {field.description}
          </p>

          <textarea
            value={field.value}
            onChange={(event) => field.setter(event.target.value)}
            maxLength={10000}
            rows={4}
            className="w-full rounded-md border border-neutral-300 bg-transparent px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-neutral-400 dark:border-neutral-700"
          />
        </div>
      ))}

      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}

      {success && (
        <p role="status" className="text-sm text-green-700 dark:text-green-400">
          Assessment saved successfully.
        </p>
      )}

      {publishedAt ? (
        <p role="status" className="text-sm text-green-700 dark:text-green-400">
          Feedback published to the student.
        </p>
      ) : (
        <p className="text-xs text-neutral-500">
          {hasSavedAssessment
            ? "Save changes before publishing. Saving edits returns published feedback to draft."
            : "Save the assessment before publishing it to the student."}
        </p>
      )}

      <div className="flex flex-wrap justify-end gap-3">
        <button
          type="submit"
          disabled={saving || publishing}
          className="rounded-md border border-neutral-300 px-5 py-2.5 text-sm font-medium hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-neutral-700 dark:hover:bg-neutral-800"
        >
          {saving ? "Saving..." : "Save assessment"}
        </button>
        <button
          type="button"
          onClick={handlePublish}
          disabled={!hasSavedAssessment || isDirty || publishing || saving || Boolean(publishedAt)}
          className="rounded-md bg-neutral-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-neutral-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
        >
          {publishing ? "Publishing..." : publishedAt ? "Published" : "Publish feedback"}
        </button>
      </div>
    </form>
  );
}
