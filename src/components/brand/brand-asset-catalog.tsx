import {
  brandAssetGroups,
  brandAssetReferences,
} from "@/lib/brand/assets";
import { BrandStatusBadge } from "./brand-status-badge";
import { GuidelineSection } from "./guideline-section";

export function BrandAssetCatalog() {
  return (
    <>
      <GuidelineSection
        eyebrow="Source package inventory"
        title="Official asset files"
        description="This inventory records the files included in Brand Assets v0.3. Status badges describe their source-document status, not permission to publish them on the web."
      >
        <aside
          aria-labelledby="asset-publication-status"
          className="rounded-lg border border-amber-200 bg-amber-50 p-4"
        >
          <h3
            className="font-semibold text-amber-950"
            id="asset-publication-status"
          >
            Web publication pending verification
          </h3>
          <p className="mt-1 text-sm leading-6 text-amber-900">
            The handoff does not certify legal or digital availability. This
            page does not serve previews or downloads until that is confirmed.
          </p>
        </aside>

        <div className="divide-y divide-brand-border rounded-lg border border-brand-border">
          {brandAssetGroups.map((group) => (
            <section
              aria-labelledby={`${group.id}-title`}
              className="p-4 sm:p-5"
              key={group.id}
            >
              <div className="flex flex-wrap items-center gap-2">
                <h3
                  className="font-semibold text-brand-text"
                  id={`${group.id}-title`}
                >
                  {group.title}
                </h3>
                <BrandStatusBadge status={group.sourceStatus} />
                <span
                  aria-label={`Web publication status: ${group.publicationStatus}`}
                  className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-900"
                >
                  Publication pending
                </span>
              </div>
              <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-[minmax(8rem,0.3fr)_minmax(0,1fr)]">
                <dt className="font-medium text-brand-muted">Format</dt>
                <dd className="text-brand-text">{group.format}</dd>
                <dt className="font-medium text-brand-muted">Source folder</dt>
                <dd className="break-all font-mono text-xs text-brand-text">
                  docs/brand/{group.sourcePath}
                </dd>
                <dt className="font-medium text-brand-muted">Files</dt>
                <dd className="text-brand-text">{group.files.length}</dd>
              </dl>
              {group.note && (
                <p className="mt-3 text-sm leading-6 text-brand-muted">
                  {group.note}
                </p>
              )}
              <details className="mt-3 text-sm">
                <summary className="w-fit cursor-pointer font-medium text-brand-deep-navy underline decoration-brand-violet underline-offset-4">
                  View source filenames ({group.files.length})
                </summary>
                <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                  {group.files.map((file) => (
                    <li className="break-all" key={file}>
                      <code className="text-xs text-brand-text">{file}</code>
                    </li>
                  ))}
                </ul>
              </details>
            </section>
          ))}
        </div>
      </GuidelineSection>

      <GuidelineSection
        eyebrow="Reference material"
        title="Related visual references"
        description="These files are part of the wider handoff but are not all production-ready assets."
      >
        <dl className="divide-y divide-brand-border rounded-lg border border-brand-border px-4 sm:px-5">
          {brandAssetReferences.map((reference) => (
            <div className="grid gap-2 py-4 sm:grid-cols-[minmax(11rem,0.35fr)_minmax(0,1fr)] sm:gap-6" key={reference.id}>
              <dt className="flex flex-wrap items-center gap-2 self-start font-semibold text-brand-text">
                <span>{reference.title}</span>
                <BrandStatusBadge status={reference.sourceStatus} />
              </dt>
              <dd className="text-sm leading-6 text-brand-text">
                <p>{reference.note}</p>
                <ul className="mt-2 space-y-1">
                  {reference.sourcePaths.map((sourcePath) => (
                    <li className="break-all font-mono text-xs text-brand-muted" key={sourcePath}>
                      docs/brand/{sourcePath}
                    </li>
                  ))}
                </ul>
              </dd>
            </div>
          ))}
        </dl>
      </GuidelineSection>
    </>
  );
}
