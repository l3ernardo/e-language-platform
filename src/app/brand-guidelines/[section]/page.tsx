import { notFound } from "next/navigation";

import { BrandAssetCatalog } from "@/components/brand/brand-asset-catalog";
import { BrandDocumentGroups } from "@/components/brand/brand-document-groups";
import { BrandStatusBadge } from "@/components/brand/brand-status-badge";
import { ColorSwatch } from "@/components/brand/color-swatch";
import { GuidelineSection } from "@/components/brand/guideline-section";
import {
  brandSections,
  isBrandSectionId,
  type BrandSection,
} from "@/lib/brand/content";
import {
  brandApplications,
  brandDesignSystem,
  brandImagery,
  brandLogoUsage,
  brandSocialMedia,
  brandVisualIdentity,
  brandVoice,
} from "@/lib/brand/guidance";
import { brandArchitecture, brandOverview } from "@/lib/brand/overview";
import { brandStrategy } from "@/lib/brand/strategy";
import {
  brandColorGroups,
  brandLogoMinimumWidths,
  brandTypography,
  brandTypographyScale,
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
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-violet">
          2WE Brand System
        </p>
        <h1 className="max-w-3xl text-3xl font-bold leading-tight text-brand-text sm:text-[32px]">
          {section.title}
        </h1>
        <p className="max-w-3xl text-base leading-7 text-brand-muted">
          {section.summary}
        </p>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <BrandStatusBadge status={section.status} />
          <p className="text-brand-muted">{statusDescription(section.status)}</p>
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
                className="rounded-lg border border-brand-border bg-brand-surface px-4 py-3 text-sm font-bold text-brand-text"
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
      return "Documented in the current approved brand source.";
    case "provisional":
      return "Some guidance is provisional or not fully specified.";
    case "unavailable":
      return "No approved guidance is available for this item.";
  }
}

function SectionDetail({ section }: { section: BrandSection }) {
  switch (section.id) {
    case "overview":
      return <BrandDocumentGroups groups={brandOverview} />;
    case "strategy":
      return <BrandDocumentGroups groups={brandStrategy} />;
    case "architecture":
      return <BrandDocumentGroups groups={brandArchitecture} />;
    case "visual-identity":
      return <BrandDocumentGroups groups={brandVisualIdentity} />;
    case "imagery":
      return <BrandDocumentGroups groups={brandImagery} />;
    case "voice":
      return <BrandDocumentGroups groups={brandVoice} />;
    case "applications":
      return <BrandDocumentGroups groups={brandApplications} />;
    case "social-media":
      return <BrandDocumentGroups groups={brandSocialMedia} />;
    case "colors":
      return (
        <GuidelineSection
          eyebrow="Approved interface references"
          title="2WE color system"
          description="Use these operational interface references. Check contrast in each actual context; turquoise is not suitable for small text on white. Logo gradients are defined in the official artwork."
        >
          <div className="space-y-7">
            {brandColorGroups.map((group) => (
              <section aria-labelledby={`${group.id}-title`} key={group.id}>
                <div className="mb-4 space-y-1">
                  <h3
                    className="text-xl font-bold text-brand-text"
                    id={`${group.id}-title`}
                  >
                    {group.title}
                  </h3>
                  <p className="max-w-3xl text-sm leading-6 text-brand-muted">
                    {group.description}
                  </p>
                  <p className="text-xs text-brand-muted">
                    Source: {group.source}
                  </p>
                </div>
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {group.colors.map((color) => (
                    <ColorSwatch
                      key={color.token}
                      name={color.name}
                      token={color.token}
                      hex={color.hex}
                      usage={color.usage}
                      status={color.status}
                      evidence={color.evidence}
                    />
                  ))}
                </div>
              </section>
            ))}
          </div>
        </GuidelineSection>
      );
    case "typography":
      return (
        <>
          <GuidelineSection
            eyebrow="Approved type family"
            title="Poppins: one family, two weights"
            description="The manual specifies Poppins Regular 400 and Bold 700, with different documented uses."
          >
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-brand-border text-xs text-brand-muted">
                    <th className="py-3 pr-4">Weight</th>
                    <th className="px-4 py-3">Documented use</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Source</th>
                  </tr>
                </thead>
                <tbody>
                  {brandTypography.map((item) => (
                    <tr className="border-b border-brand-border" key={item.weight}>
                      <td className="py-4 pr-4 text-sm font-semibold text-brand-text">
                        {item.weight}
                      </td>
                      <td className="px-4 py-4 text-sm text-brand-muted">
                        {item.usage}
                      </td>
                      <td className="px-4 py-4">
                        <BrandStatusBadge status={item.status} />
                      </td>
                      <td className="px-4 py-4 text-sm text-brand-muted">
                        {item.evidence}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </GuidelineSection>
          <GuidelineSection
            eyebrow="Initial reference scale"
            title="Type-size references"
            description="These are starting references for interfaces and materials. Adjust them for context, readability, and responsiveness."
          >
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-brand-border text-xs text-brand-muted">
                    <th className="py-3 pr-4">Application</th>
                    <th className="px-4 py-3">Reference value</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Source and qualification</th>
                  </tr>
                </thead>
                <tbody>
                  {brandTypographyScale.map((item) => (
                    <tr className="border-b border-brand-border" key={item.application}>
                      <td className="py-4 pr-4 text-sm text-brand-text">
                        {item.application}
                      </td>
                      <td className="px-4 py-4 text-sm text-brand-muted">
                        {item.value}
                      </td>
                      <td className="px-4 py-4">
                        <BrandStatusBadge status={item.status} />
                      </td>
                      <td className="px-4 py-4 text-sm text-brand-muted">
                        {item.evidence}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </GuidelineSection>
        </>
      );
    case "logo":
      return (
        <>
          <GuidelineSection
            eyebrow="Approved digital recommendations"
            title="Minimum width recommendations"
            description="These are starting recommendations tested visually for digital use, not certification of legibility. Validate every application."
          >
            <div className="overflow-x-auto">
              <table className="w-full min-w-[480px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-brand-border text-xs text-brand-muted">
                    <th className="py-3 pr-4">Signature</th>
                    <th className="px-4 py-3">Without tagline</th>
                    <th className="px-4 py-3">With tagline</th>
                  </tr>
                </thead>
                <tbody>
                  {brandLogoMinimumWidths.map((item) => (
                    <tr className="border-b border-brand-border" key={item.signature}>
                      <td className="py-4 pr-4 text-sm font-bold text-brand-text">
                        {item.signature}
                      </td>
                      <td className="px-4 py-4 text-sm text-brand-text">
                        {item.withoutTagline}
                      </td>
                      <td className="px-4 py-4 text-sm text-brand-text">
                        {item.withTagline}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-xs text-brand-muted">
              Source: Brand Guidelines v0.5, p. 11.
            </p>
            <p className="mt-3 max-w-3xl text-sm leading-6 text-brand-muted">
              In smaller spaces, omit the tagline or use the official symbol.
              The 16 px favicon is a navigation exception.
            </p>
          </GuidelineSection>
          <GuidelineSection
            eyebrow="Brand Guidelines v0.5, p. 11"
            title="Clear space"
            description="Keep at least half the approximate diameter of a symbol head between visible artwork and nearby elements. Account for the SVG's internal margins."
          >
            <p className="max-w-3xl text-sm leading-6 text-brand-muted">
              This is an initial recommendation. Preserve the clear space
              around the visible artwork when selecting an official logo
              variant.
            </p>
          </GuidelineSection>
          <BrandDocumentGroups groups={brandLogoUsage} />
        </>
      );
    case "design-system":
      return <BrandDocumentGroups groups={brandDesignSystem} />;
    case "assets":
      return <BrandAssetCatalog />;
    case "governance":
      return (
        <GuidelineSection
          eyebrow="Unavailable"
          title="Governance policy is not documented"
          description="The current brand materials do not record an approved owner, review process, or versioning policy."
        >
          <p className="text-sm leading-6 text-brand-muted">
            Add governance guidance only after the responsible owner confirms it.
          </p>
        </GuidelineSection>
      );
    default:
      return (
        <GuidelineSection
          eyebrow="Unavailable"
          title="No approved guidance recorded"
          description="This section has no content from an approved source."
        >
          <p className="text-sm leading-6 text-brand-muted">
            Add content only after its source and approval status are verified.
          </p>
        </GuidelineSection>
      );
  }
}
