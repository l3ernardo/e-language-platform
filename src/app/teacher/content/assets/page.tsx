
import { Suspense } from "react";
import { connection } from "next/server";

import {
  requireTeacher,
} from "@/lib/students/require-teacher";

import {
  getManagedAssetCatalog,
} from "@/lib/content/content-query-service";

import {
  RESOURCE_TYPE_LABELS,
} from "@/lib/content/content-catalog";

import {
  isDevelopmentAssetAccessEnabled,
} from "@/lib/content/asset-upload-policy";

import {
  AssetUploadForm,
} from "../components/asset-upload-form";

import {
  AssetDeleteButton,
} from "../components/asset-delete-button";

function formatSize(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MiB`;
  }

  if (bytes >= 1024) {
    return `${(bytes / 1024).toFixed(1)} KiB`;
  }

  return `${bytes} B`;
}

const statusLabels = {
  PENDING: "Pending verification",
  READY: "Ready — development",
  FAILED: "Upload failed",
  DELETING: "Deletion pending",
  DELETED: "Deleted",
} as const;

const statusStyles = {
  PENDING:
    "bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-200",

  READY:
    "bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200",

  FAILED:
    "bg-red-50 text-red-800 dark:bg-red-950 dark:text-red-200",

  DELETING:
    "bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-200",

  DELETED:
    "bg-brand-surface text-brand-muted dark:bg-neutral-800 dark:text-neutral-300",
} as const;

async function MyStuffContent() {
  await connection();

  await requireTeacher();

  const assets =
    await getManagedAssetCatalog();

  const enabled =
    isDevelopmentAssetAccessEnabled();

  const totalBytes = assets.reduce(
    (total, asset) => total + asset.sizeBytes,
    0,
  );

  const readyCount = assets.filter(
    (asset) => asset.status === "READY",
  ).length;

  return (
    <div className="min-w-0 space-y-5">
      <header className="space-y-2">
        <h2 className="text-2xl font-bold tracking-tight text-brand-deep-navy dark:text-neutral-100">
          My Stuff
        </h2>

        <p className="max-w-2xl text-sm leading-6 text-brand-muted dark:text-neutral-400">
          Keep your teaching files organized
          and ready to reuse in your
          learning materials.
        </p>
      </header>

      <dl
        aria-label="My Stuff summary"
        className="grid grid-cols-2 gap-3 @min-[42rem]:grid-cols-3"
      >
        <div className="rounded-xl border border-brand-border bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
          <dt className="text-sm text-brand-muted dark:text-neutral-400">
            Total files
          </dt>

          <dd className="mt-2 text-3xl font-bold tabular-nums text-brand-deep-navy dark:text-neutral-100">
            {assets.length}
          </dd>
        </div>

        <div className="rounded-xl border border-brand-border bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
          <dt className="text-sm text-brand-muted dark:text-neutral-400">
            Ready files
          </dt>

          <dd className="mt-2 text-3xl font-bold tabular-nums text-brand-deep-navy dark:text-neutral-100">
            {readyCount}
          </dd>
        </div>

        <div className="col-span-2 rounded-xl border border-brand-border bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900 @min-[42rem]:col-span-1">
          <dt className="text-sm text-brand-muted dark:text-neutral-400">
            Reserved storage
          </dt>

          <dd className="mt-2 break-words text-3xl font-bold tabular-nums text-brand-deep-navy dark:text-neutral-100">
            {formatSize(totalBytes)}
          </dd>
        </div>
      </dl>

      {enabled ? (
        <>
          <aside className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-200">
            <p className="font-medium">
              Development file storage
            </p>

            <p className="mt-1 leading-6">
              Files are stored privately on the local
              filesystem. Production access and malware
              clearance have not been enabled.
            </p>
          </aside>

          <AssetUploadForm />
        </>
      ) : (
        <aside className="rounded-xl border border-brand-border bg-brand-surface/50 p-4 text-sm text-brand-muted dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-400">
          File uploads, downloads and deletion are
          currently disabled.
        </aside>
      )}

      <section
        aria-labelledby="my-files-heading"
        className="space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3
            id="my-files-heading"
            className="text-lg font-semibold text-brand-deep-navy dark:text-neutral-100"
          >
            My files
          </h3>

          <p className="text-sm text-brand-muted dark:text-neutral-400">
            {assets.length}{" "}
            {assets.length === 1
              ? "file"
              : "files"}
          </p>
        </div>

        {assets.length === 0 ? (
          <div className="space-y-3 rounded-xl border border-dashed border-brand-border bg-brand-surface/50 p-8 text-center dark:border-neutral-700 dark:bg-neutral-900">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="mx-auto size-10 text-brand-violet"
            >
              <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" />
            </svg>

            <h4 className="font-semibold text-brand-deep-navy dark:text-neutral-100">
              No files yet
            </h4>

            <p className="mx-auto max-w-sm text-sm leading-6 text-brand-muted dark:text-neutral-400">
              {enabled
                ? "Upload documents, images, audio or interactive HTML to start building your personal collection."
                : "Your stored learning files will appear here."}
            </p>
          </div>
        ) : (
          <div
            role="region"
            aria-label="My files table"
            tabIndex={0}
            className="overflow-x-auto rounded-xl border border-brand-border bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:border-neutral-800 dark:bg-neutral-900"
          >
            <table className="w-full text-left text-sm text-brand-text dark:text-neutral-200">
              <thead className="bg-[#f5f4fa] text-brand-deep-navy dark:bg-neutral-800 dark:text-neutral-300">
                <tr>
                  <th scope="col" className="p-3">
                    Filename
                  </th>

                  <th scope="col" className="p-3">
                    Type
                  </th>

                  <th scope="col" className="p-3">
                    Size
                  </th>

                  <th scope="col" className="p-3">
                    Status
                  </th>

                  <th scope="col" className="p-3">
                    References
                  </th>

                  <th scope="col" className="p-3">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody>
                {assets.map((asset) => {
                  const canDelete =
                    asset._count.resources === 0 &&
                    (
                      asset.status === "READY" ||
                      asset.status === "FAILED" ||
                      asset.status === "DELETING"
                    );

                  return (
                    <tr
                      key={asset.id}
                      className="border-t border-brand-border transition-colors hover:bg-[#f5f4fa] dark:border-neutral-800 dark:hover:bg-neutral-800/50"
                    >
                      <td className="max-w-xs break-all p-3 font-medium text-brand-deep-navy dark:text-neutral-100">
                        {asset.originalFilename}
                      </td>

                      <td className="p-3">
                        {
                          RESOURCE_TYPE_LABELS[
                            asset.resourceType
                          ]
                        }
                      </td>

                      <td className="whitespace-nowrap p-3">
                        {formatSize(asset.sizeBytes)}
                      </td>

                      <td className="p-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${statusStyles[asset.status]}`}
                        >
                          {statusLabels[asset.status]}
                        </span>
                      </td>

                      <td className="p-3 tabular-nums">
                        {asset._count.resources}
                      </td>

                      <td className="p-3">
                        {enabled ? (
                          <div className="flex flex-wrap items-start gap-2">
                            {asset.status === "READY" && (
                              <a
                                href={`/api/teacher/content/assets/${encodeURIComponent(asset.id)}`}
                                download={
                                  asset.originalFilename
                                }
                                aria-label={`Download ${asset.originalFilename}`}
                                className="rounded-lg border border-brand-border px-3 py-2 text-xs font-medium text-brand-deep-navy transition-colors hover:bg-brand-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-violet dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800"
                              >
                                Download
                              </a>
                            )}

                            {canDelete && (
                              <AssetDeleteButton
                                key={`${asset.id}-${asset.revision}`}
                                assetId={asset.id}
                                filename={
                                  asset.originalFilename
                                }
                                revision={asset.revision}
                                retry={
                                  asset.status ===
                                  "DELETING"
                                }
                              />
                            )}

                            {asset._count.resources > 0 && (
                              <span className="text-xs text-brand-muted dark:text-neutral-400">
                                In use
                              </span>
                            )}

                            {asset.status === "PENDING" && (
                              <span className="text-xs text-brand-muted dark:text-neutral-400">
                                Awaiting verification
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-brand-muted dark:text-neutral-400">
                            Unavailable
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default function MyStuffPage() {
  return (
    <Suspense
      fallback={
        <p
          role="status"
          className="text-sm text-brand-muted dark:text-neutral-400"
        >
          Loading My Stuff...
        </p>
      }
    >
      <MyStuffContent />
    </Suspense>
  );
}
