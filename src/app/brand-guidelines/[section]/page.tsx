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
  brandColors,
  brandLogoMinimumWidths,
  brandTypography,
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
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {brandColors.map((color) => (
              <ColorSwatch key={color.token} {...color} />
            ))}
          </div>
        </GuidelineSection>
      );
    case "typography":
      return (
        <GuidelineSection
          eyebrow="Approved type references"
          title="Typography"
          description="Poppins Regular 400 and Bold 700 are the documented type family and weights. The initial size scale is a reference; adjust it for context, readability, and responsiveness."
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-600">
                  <th className="py-3 pr-4">Application</th>
                  <th className="px-4 py-3">Reference value</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Source and qualification</th>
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
        <>
          <GuidelineSection
            eyebrow="Approved digital recommendations"
            title="Minimum width and clear space"
            description="These are starting recommendations tested visually for digital use, not certification of legibility. Validate every application."
          >
            <div className="overflow-x-auto">
              <table className="w-full min-w-[480px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-600">
                    <th className="py-3 pr-4">Signature</th>
                    <th className="px-4 py-3">Without tagline</th>
                    <th className="px-4 py-3">With tagline</th>
                  </tr>
                </thead>
                <tbody>
                  {brandLogoMinimumWidths.map((item) => (
                    <tr className="border-b border-slate-200" key={item.signature}>
                      <td className="py-4 pr-4 text-sm font-bold text-slate-900">
                        {item.signature}
                      </td>
                      <td className="px-4 py-4 text-sm text-slate-700">
                        {item.withoutTagline}
                      </td>
                      <td className="px-4 py-4 text-sm text-slate-700">
                        {item.withTagline}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="max-w-3xl text-sm leading-6 text-slate-600">
              Clear space: keep at least half the approximate diameter of a
              symbol head from the visible artwork to nearby elements. Account
              for the SVG&apos;s internal margins. At smaller sizes, omit the
              tagline or use the official symbol; the 16 px favicon is a
              navigation exception.
            </p>
          </GuidelineSection>
          <BrandDocumentGroups groups={brandLogoUsage} />
        </>
      );
    case "design-system":
      return <BrandDocumentGroups groups={brandDesignSystem} />;
    case "assets":
      return (
        <GuidelineSection
          eyebrow="Approved source package"
          title="Official assets"
          description="The handoff identifies these approved source assets. This page does not embed previews or serve downloads. Legal and digital availability still require verification; confirm RGB-to-CMYK conversion with the printer before print use."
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
          eyebrow="Unavailable"
          title="Governance policy is not documented"
          description="The current brand materials do not record an approved owner, review process, or versioning policy."
        >
          <p className="text-sm leading-6 text-slate-600">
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
          <p className="text-sm leading-6 text-slate-600">
            Add content only after its source and approval status are verified.
          </p>
        </GuidelineSection>
      );
  }
}
