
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

function formatSize(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MiB`;
  }

  if (bytes >= 1024) {
    return `${(bytes / 1024).toFixed(1)} KiB`;
  }

  return `${bytes} B`;
}

async function ManagedAssetsContent() {
  await connection();
  await requireTeacher();

  const assets = await getManagedAssetCatalog();

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h2 className="text-2xl font-semibold tracking-tight">
          Managed Assets
        </h2>

        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          Private files available for your Learning Capsules.
        </p>
      </header>

      <aside className="rounded-lg border border-neutral-200 p-4 text-sm text-neutral-600 dark:border-neutral-800 dark:text-neutral-400">
        Uploads and file retrieval will become available
        after the asset service and security integration.
      </aside>

      {assets.length === 0 ? (
        <div className="space-y-2 rounded-lg border border-dashed border-neutral-300 bg-white p-8 text-center dark:border-neutral-700 dark:bg-neutral-900">
          <h3 className="font-semibold">
            No managed assets yet
          </h3>

          <p className="text-sm text-neutral-500">
            Uploaded documents, images and audio will appear here.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900">
          <table className="w-full text-left text-sm">
            <thead className="bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">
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
              </tr>
            </thead>

            <tbody>
              {assets.map((asset) => (
                <tr
                  key={asset.id}
                  className="border-t border-neutral-200 dark:border-neutral-800"
                >
                  <td className="max-w-xs break-all p-3 font-medium">
                    {asset.originalFilename}
                  </td>

                  <td className="p-3">
                    {RESOURCE_TYPE_LABELS[
                      asset.resourceType
                    ]}
                  </td>

                  <td className="whitespace-nowrap p-3">
                    {formatSize(asset.sizeBytes)}
                  </td>

                  <td className="p-3">
                    {asset.status}
                  </td>

                  <td className="p-3 tabular-nums">
                    {asset._count.resources}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default function ManagedAssetsPage() {
  return (
    <Suspense
      fallback={
        <p role="status" className="text-sm">
          Loading Managed Assets...
        </p>
      }
    >
      <ManagedAssetsContent />
    </Suspense>
  );
}
