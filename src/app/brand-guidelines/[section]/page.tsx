import { notFound } from "next/navigation";

import { ColorSwatch } from "@/components/brand/color-swatch";
import { GuidelineSection } from "@/components/brand/guideline-section";
import {
  brandSections,
  isBrandSectionId,
  type BrandSection,
} from "@/lib/brand/content";
import {
  brandColors,
  brandSpacing,
  brandTypography,
} from "@/lib/brand/tokens";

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
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#665AF1]">
          2WE Brand System
        </p>
        <h1 className="max-w-3xl text-3xl font-bold leading-tight text-[#030B28] sm:text-[32px]">
          {section.title}
        </h1>
        <p className="max-w-3xl text-base leading-7 text-[#5A6075]">
          {section.summary}
        </p>
      </header>

      <GuidelineSection
        eyebrow="Principle"
        title="Application principles"
        description="Apply these rules consistently across documentation, product and communication."
      >
        <ul className="grid gap-3 sm:grid-cols-2">
          {section.principles.map((principle) => (
            <li
              className="rounded-lg border border-[#DCE0E9] bg-[#F6F7FB] px-4 py-3 text-sm font-bold text-[#10172F]"
              key={principle}
            >
              {principle}
            </li>
          ))}
        </ul>
      </GuidelineSection>

      <SectionDetail section={section} />
    </article>
  );
}

function SectionDetail({ section }: { section: BrandSection }) {
  switch (section.id) {
    case "colors":
      return (
        <GuidelineSection
          eyebrow="Verified tokens"
          title="Approved palette"
          description="Use Turquoise sparingly and never for small text on white. Validate every color combination for accessible contrast."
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
          eyebrow="Type system"
          title="Poppins specimen"
          description="Poppins Regular is 400 and Poppins Bold is 700. Keep the custom logo lettering independent from typography."
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#DCE0E9] text-xs text-[#5A6075]">
                  <th className="py-3 pr-4">Application</th>
                  <th className="px-4 py-3">Size</th>
                  <th className="px-4 py-3">Weight</th>
                  <th className="px-4 py-3">Preview</th>
                </tr>
              </thead>
              <tbody>
                {brandTypography.map((item) => (
                  <tr className="border-b border-[#DCE0E9]" key={item.application}>
                    <td className="py-4 pr-4 text-sm text-[#10172F]">{item.application}</td>
                    <td className="px-4 py-4 text-sm text-[#5A6075]">{item.size}</td>
                    <td className="px-4 py-4 text-sm text-[#5A6075]">{item.weight}</td>
                    <td className={`px-4 py-4 text-[#10172F] ${item.style}`}>
                      A world to learn
                    </td>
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
            eyebrow="Official assets"
            title="Logo application"
            description="The approved vector artwork is not present in this repository. This module intentionally displays no reconstructed approximation."
          >
            <div className="grid gap-4 md:grid-cols-2">
              <div className="grid min-h-44 place-items-center rounded-lg border border-dashed border-[#DCE0E9] bg-[#F6F7FB] p-6 text-center">
                <div className="space-y-2">
                  <p className="text-sm font-bold text-[#10172F]">Approved logo preview unavailable</p>
                  <p className="max-w-sm text-xs leading-5 text-[#5A6075]">
                    Add the official Brand Assets v0.3 package before publishing logo examples or downloads.
                  </p>
                </div>
              </div>
              <div className="grid min-h-44 place-items-center rounded-lg border border-[#DCE0E9] bg-[#030B28] p-6 text-center">
                <p className="text-xs leading-5 text-white">Dark-background artwork also requires the approved asset package.</p>
              </div>
            </div>
          </GuidelineSection>
          <GuidelineSection
            eyebrow="Minimums and clear space"
            title="Usage rules"
            description="Initial digital recommendations are not certified universal limits."
          >
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {[
                ["2WE", "160 px without tagline", "440 px with tagline"],
                ["2WE Hub", "200 px without tagline", "540 px with tagline"],
                ["2WE Learning", "240 px without tagline", "640 px with tagline"],
                ["Symbol", "32 px minimum", "No tagline"],
              ].map(([name, primary, secondary]) => (
                <div className="rounded-lg border border-[#DCE0E9] p-4" key={name}>
                  <p className="font-bold">{name}</p>
                  <p className="mt-2 text-sm text-[#5A6075]">{primary}</p>
                  <p className="text-sm text-[#5A6075]">{secondary}</p>
                </div>
              ))}
            </div>
          </GuidelineSection>
        </>
      );
    case "design-system":
      return (
        <>
          <GuidelineSection
            eyebrow="Foundations"
            title="Spacing"
            description="Suggested implementation spacing, adapted to the existing Tailwind-based project."
          >
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {brandSpacing.map((spacing) => (
                <div className="rounded-lg border border-[#DCE0E9] p-4" key={spacing.token}>
                  <p className="font-bold">{spacing.name}</p>
                  <p className="mt-1 text-sm text-[#5A6075]">{spacing.value}</p>
                  <p className="mt-2 font-mono text-xs text-[#665AF1]">{spacing.token}</p>
                </div>
              ))}
            </div>
          </GuidelineSection>
          <GuidelineSection
            eyebrow="Component rule"
            title="Shared system, contextual variants"
            description="Hub and Learning should use the same components and visual identity, with differences limited to functional context."
          >
            <div className="flex flex-wrap gap-3">
              {["Primary button", "Secondary button", "Card", "Navigation", "Badge", "Alert", "Progress", "Table"].map((component) => (
                <span className="rounded-full border border-[#DCE0E9] bg-[#F6F7FB] px-3 py-2 text-sm font-bold" key={component}>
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
          eyebrow="Asset status"
          title="Approved package required"
          description="No official 2WE logo or raster asset package is currently present. Do not substitute screenshots or generated approximations."
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left">
              <thead>
                <tr className="border-b border-[#DCE0E9] text-xs text-[#5A6075]">
                  <th className="py-3 pr-4">Category</th>
                  <th className="px-4 py-3">Approved format</th>
                  <th className="px-4 py-3">Repository status</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ["Logo and symbol", "SVG", "Missing"],
                  ["Brand extensions", "SVG", "Missing"],
                  ["Raster applications", "PNG", "Missing"],
                  ["Print documentation", "PDF", "Missing"],
                  ["Primary typography", "WOFF2", "Poppins loaded through Next font optimization"],
                  ["Design tokens", "TypeScript", "Available in this module"],
                ].map(([category, format, status]) => (
                  <tr className="border-b border-[#DCE0E9]" key={category}>
                    <td className="py-4 pr-4 text-sm font-bold">{category}</td>
                    <td className="px-4 py-4 text-sm text-[#5A6075]">{format}</td>
                    <td className="px-4 py-4 text-sm text-[#5A6075]">{status}</td>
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
          eyebrow="Version 1.0 planning"
          title="Change classification"
          description="Identity changes require explicit approval. This documentation uses semantic versioning."
        >
          <div className="grid gap-3 md:grid-cols-3">
            {[
              ["Minor", "New examples and refinements", "e.g. v1.1"],
              ["Moderate", "New components or templates", "e.g. v1.2"],
              ["Major", "Approved identity changes", "e.g. v2.0"],
            ].map(([level, scope, version]) => (
              <div className="rounded-lg border border-[#DCE0E9] p-4" key={level}>
                <p className="font-bold">{level}</p>
                <p className="mt-2 text-sm leading-6 text-[#5A6075]">{scope}</p>
                <p className="mt-3 font-mono text-xs text-[#665AF1]">{version}</p>
              </div>
            ))}
          </div>
        </GuidelineSection>
      );
    default:
      return (
        <GuidelineSection
          eyebrow="Reference"
          title="Correct application"
          description="Use clear hierarchy, approved language and the parent 2WE identity. Avoid unapproved extensions or capabilities presented as available."
        >
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-lg border border-[#06C9D0] bg-[#F6F7FB] p-5">
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#10172F]">Correct</p>
              <p className="mt-3 text-sm leading-6 text-[#10172F]">
                Apply the shared identity with humane, readable and accessible communication.
              </p>
            </div>
            <div className="rounded-lg border border-[#5A6075] bg-white p-5">
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#10172F]">Avoid</p>
              <p className="mt-3 text-sm leading-6 text-[#5A6075]">
                Avoid unapproved colors, disconnected brand systems, reconstructed artwork or unsupported product claims.
              </p>
            </div>
          </div>
        </GuidelineSection>
      );
  }
}
