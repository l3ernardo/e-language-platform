import { notFound } from "next/navigation";

import { BrandDocumentGroups } from "@/components/brand/brand-document-groups";
import { BrandStatusBadge } from "@/components/brand/brand-status-badge";
import { ColorSwatch } from "@/components/brand/color-swatch";
import { GuidelineSection } from "@/components/brand/guideline-section";
import {
  brandAssets,
  brandSections,
  isBrandSectionId,
  type BrandSection,
} from "@/lib/brand/content";
import { brandOverview } from "@/lib/brand/overview";
import { brandStrategy } from "@/lib/brand/strategy";
import {
  brandColors,
  brandSpacing,
  brandTypography,
  unavailableBrandColors,
} from "@/lib/brand/tokens";
import type { BrandValueStatus } from "@/lib/brand/types";

export function generateStaticParams() {
  return brandSections.map((section) => ({ section: section.id }));
}

export default async function BrandSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section: sectionId } = await params;
  if (!isBrandSectionId(sectionId)) notFound();

  const section = brandSections.find((item) => item.id === sectionId);
  if (!section) notFound();

  return (
    <article className="space-y-6">
      <header className="space-y-3">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-700">
          2WE Brand System
        </p>
        <h1 className="max-w-3xl text-3xl font-bold leading-tight text-slate-900 sm:text-[32px]">
          {section.title}
        </h1>
        <p className="max-w-3xl text-base leading-7 text-slate-600">
          {section.summary}
        </p>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <BrandStatusBadge status={section.status} />
          <p className="text-slate-600">{statusDescription(section.status)}</p>
        </div>
      </header>

      {section.principles.length > 0 && (
        <GuidelineSection
          eyebrow="Provisional statements"
          title="Draft content for review"
          description="These statements are unverified and should not be treated as approved brand rules."
        >
          <ul className="grid gap-3 sm:grid-cols-2">
            {section.principles.map((principle) => (
              <li
                className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-bold text-slate-800"
                key={principle}
              >
                {principle}
              </li>
            ))}
          </ul>
        </GuidelineSection>
      )}

      <SectionDetail section={section} />
    </article>
  );
}

function statusDescription(status: BrandValueStatus) {
  switch (status) {
    case "approved":
      return "Approved from a recorded primary source.";
    case "provisional":
      return "Draft material only; approval has not been verified.";
    case "unavailable":
      return "No approved source or asset is available.";
  }
}

function SectionDetail({ section }: { section: BrandSection }) {
  switch (section.id) {
    case "overview":
      return <BrandDocumentGroups groups={brandOverview} />;
    case "strategy":
      return <BrandDocumentGroups groups={brandStrategy} />;
    case "colors":
      return (
        <>
          <GuidelineSection
            eyebrow="Provisional values"
            title="Previously listed colors"
            description="These hex values appeared in the previous foundation draft. No primary source confirming approval was found."
          >
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {brandColors.map((color) => (
                <ColorSwatch key={color.token} {...color} />
              ))}
            </div>
          </GuidelineSection>
          <GuidelineSection
            eyebrow="Unavailable values"
            title="Neutral color values"
            description="The previous draft named these semantic roles, but no approved hex values are recorded."
          >
            <ul className="grid gap-3 sm:grid-cols-2">
              {unavailableBrandColors.map((color) => (
                <li className="rounded-lg border border-slate-200 p-4" key={color.previousToken}>
                  <p className="font-bold text-slate-900">{color.name}</p>
                  <p className="mt-1 break-all font-mono text-xs text-slate-600">
                    Previously proposed: {color.previousToken}
                  </p>
                  <p className="mt-2 text-sm text-slate-600">
                    Status: {color.status}. {color.note}
                  </p>
                </li>
              ))}
            </ul>
          </GuidelineSection>
        </>
      );
    case "typography":
      return (
        <GuidelineSection
          eyebrow="Provisional values"
          title="Previous typography proposal"
          description="No approved type specification or official font package is recorded. Values below are listed for review only."
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-600">
                  <th className="py-3 pr-4">Application</th>
                  <th className="px-4 py-3">Proposed value</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Evidence</th>
                </tr>
              </thead>
              <tbody>
                {brandTypography.map((item) => (
                  <tr className="border-b border-slate-200" key={item.application}>
                    <td className="py-4 pr-4 text-sm text-slate-900">{item.application}</td>
                    <td className="px-4 py-4 text-sm text-slate-600">{item.value}</td>
                    <td className="px-4 py-4 text-sm capitalize text-slate-600">{item.status}</td>
                    <td className="px-4 py-4 text-sm text-slate-600">{item.evidence}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GuidelineSection>
      );
    case "logo":
      return (
        <GuidelineSection
          eyebrow="Unavailable"
          title="Official logo assets and usage guidance"
          description="No approved artwork is shown or recreated. No minimum-size or clear-space values are provided because no approved specifications were found."
        >
          <ul className="space-y-3">
            {brandAssets
              .filter((asset) => asset.category === "Logo" || asset.category === "Logo guidance")
              .map((asset) => (
                <li
                  className="rounded-lg border border-slate-200 bg-slate-50 p-4"
                  key={asset.name}
                  role="status"
                >
                  <p className="font-bold text-slate-900">{asset.name}</p>
                  <p className="mt-1 text-sm text-slate-600">
                    Status: {asset.status}. {asset.note}
                  </p>
                </li>
              ))}
          </ul>
        </GuidelineSection>
      );
    case "design-system":
      return (
        <>
          <GuidelineSection
            eyebrow="Provisional values"
            title="Previous spacing proposal"
            description="These implementation values have no recorded approval source and are not confirmed brand tokens."
          >
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {brandSpacing.map((spacing) => (
                <div className="rounded-lg border border-slate-200 p-4" key={spacing.token}>
                  <p className="font-bold text-slate-900">{spacing.name}</p>
                  <p className="mt-1 text-sm text-slate-600">{spacing.value}</p>
                  <p className="mt-2 break-all font-mono text-xs text-slate-600">{spacing.token}</p>
                  <p className="mt-2 text-xs capitalize text-amber-800">{spacing.status}</p>
                </div>
              ))}
            </div>
          </GuidelineSection>
          <GuidelineSection
            eyebrow="Provisional inventory"
            title="Potential shared components"
            description="This list is a draft inventory, not an approved component specification."
          >
            <div className="flex flex-wrap gap-3">
              {["Primary button", "Secondary button", "Card", "Navigation", "Badge", "Alert", "Progress", "Table"].map((component) => (
                <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-bold" key={component}>
                  {component}
                </span>
              ))}
            </div>
          </GuidelineSection>
        </>
      );
    case "assets":
      return (
        <GuidelineSection
          eyebrow="Unavailable assets"
          title="Official source files"
          description="The repository does not contain the approved files listed below. No previews or substitute artwork are generated."
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-600">
                  <th className="py-3 pr-4">Asset or specification</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Status and details</th>
                </tr>
              </thead>
              <tbody>
                {brandAssets.map((asset) => (
                  <tr className="border-b border-slate-200" key={asset.name}>
                    <td className="py-4 pr-4 text-sm font-bold text-slate-900">{asset.name}</td>
                    <td className="px-4 py-4 text-sm text-slate-600">{asset.category}</td>
                    <td className="px-4 py-4 text-sm text-slate-600">
                      <span className="capitalize">{asset.status}</span>: {asset.note}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GuidelineSection>
      );
    case "governance":
      return (
        <GuidelineSection
          eyebrow="Provisional"
          title="Governance decisions are not recorded"
          description="No approved owner, review process, or versioning policy was found. The previous version examples are removed until a source is available."
        >
          <p className="text-sm leading-6 text-slate-600">
            Record governance decisions only after the responsible owner confirms them.
          </p>
        </GuidelineSection>
      );
    default:
      return (
        <GuidelineSection
          eyebrow="Provisional examples"
          title="Illustrative copy only"
          description="These examples do not define approved visual or verbal rules."
        >
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-5">
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-slate-800">Draft</p>
              <p className="mt-3 text-sm leading-6 text-slate-800">
                A possible direction for clear, human communication.
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-5">
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-slate-800">Not approved</p>
              <p className="mt-3 text-sm leading-6 text-slate-600">
                Do not use this sample as final brand guidance.
              </p>
            </div>
          </div>
        </GuidelineSection>
      );
  }
}
