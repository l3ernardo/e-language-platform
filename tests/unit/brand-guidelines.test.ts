import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { join } from "node:path";

import { brandAssetGroups, brandAssetReferences } from "@/lib/brand/assets";
import {
  brandSections,
  isBrandSectionId,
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
  brandColors,
  brandLogoMinimumWidths,
  brandTypography,
  brandTypographyScale,
} from "@/lib/brand/tokens";
import type { BrandDocumentGroup } from "@/lib/brand/types";

function findEntry(
  groups: readonly BrandDocumentGroup[],
  id: string,
) {
  return groups.flatMap((group) => group.entries).find((entry) => entry.id === id);
}

describe("2WE brand guidelines module", () => {
  it("provides the documented navigation sections", () => {
    expect(brandSections.map((section) => section.id)).toEqual([
      "overview",
      "strategy",
      "architecture",
      "visual-identity",
      "logo",
      "colors",
      "typography",
      "design-system",
      "imagery",
      "voice",
      "applications",
      "social-media",
      "assets",
      "governance",
    ]);
  });

  it("only recognizes declared section routes", () => {
    expect(isBrandSectionId("colors")).toBe(true);
    expect(isBrandSectionId("unknown")).toBe(false);
  });

  it("records the approved operational color references and their qualification", () => {
    expect(brandColors).toHaveLength(8);
    expect(brandColorGroups.map((group) => group.id)).toEqual([
      "brand-palette",
      "interface-neutrals",
    ]);
    expect(brandColorGroups.map((group) => group.colors.length)).toEqual([4, 4]);
    expect(brandColorGroups.every((group) => group.source.includes("p. 8"))).toBe(
      true,
    );
    expect(brandColors).toContainEqual(
      expect.objectContaining({
        name: "Deep Navy",
        hex: "#030B28",
        status: "approved",
      }),
    );
    expect(brandColors).toContainEqual(
      expect.objectContaining({
        name: "Surface",
        hex: "#F6F7FB",
        status: "approved",
      }),
    );
    expect(brandColors).toContainEqual(
      expect.objectContaining({
        name: "Turquoise",
        usage: expect.stringContaining("small text on white"),
      }),
    );
    expect(brandColors.every((color) => color.evidence.includes("Brand Guidelines v0.5"))).toBe(true);
  });

  it("records approved typography references and qualified logo recommendations", () => {
    expect(brandTypography).toContainEqual(
      expect.objectContaining({
        weight: "Regular 400",
        usage: expect.stringContaining("tagline"),
        status: "approved",
      }),
    );
    expect(brandTypography).toContainEqual(
      expect.objectContaining({
        weight: "Bold 700",
        usage: expect.stringContaining("Titles"),
        status: "approved",
      }),
    );
    expect(brandTypographyScale).toContainEqual(
      expect.objectContaining({
        application: "Page title",
        value: "32 px / 700",
        status: "approved",
      }),
    );
    expect(
      brandTypographyScale.every((item) =>
        item.evidence.includes("Initial reference"),
      ),
    ).toBe(true);
    expect(brandLogoMinimumWidths).toContainEqual({
      signature: "2WE Learning",
      withoutTagline: "240 px",
      withTagline: "640 px",
    });
    expect(brandLogoMinimumWidths).toContainEqual({
      signature: "Symbol",
      withoutTagline: "32 px",
      withTagline: "--",
    });
  });

  it("marks documented overview statements approved and keeps missing statements explicit", () => {
    expect(findEntry(brandOverview, "purpose")?.status).toBe("approved");
    expect(findEntry(brandOverview, "vision")?.status).toBe("approved");
    expect(findEntry(brandOverview, "mission")?.status).toBe("unavailable");
    expect(findEntry(brandOverview, "central-idea")?.content).toBe(
      "Connection transforms learning.",
    );
    expect(findEntry(brandOverview, "tagline")?.status).toBe("approved");
    expect(findEntry(brandOverview, "validated-problems")?.status).toBe("unavailable");
    expect(brandArchitecture[0].source).toContain("Brand Guidelines v0.5");
  });

  it("uses documented strategy while keeping research and a separate promise unavailable", () => {
    expect(findEntry(brandStrategy, "hub-audience")?.status).toBe("approved");
    expect(findEntry(brandStrategy, "personality-attributes")?.status).toBe("approved");
    expect(findEntry(brandStrategy, "technology-in-service")?.status).toBe("approved");
    expect(findEntry(brandStrategy, "competitive-evidence")?.status).toBe("unavailable");
    expect(findEntry(brandStrategy, "approved-promise")?.status).toBe("unavailable");
    expect(findEntry(brandStrategy, "tagline")?.status).toBe("approved");
  });

  it("keeps qualified guidance for identity, imagery, voice, social, and applications", () => {
    const documentedGroups = [
      ...brandVisualIdentity,
      ...brandLogoUsage,
      ...brandImagery,
      ...brandVoice,
      ...brandApplications,
      ...brandSocialMedia,
    ];

    expect(documentedGroups.every((group) => group.source)).toBe(true);
    expect(findEntry(brandImagery, "chewie-boundaries")?.content).toContain(
      "virtual assistant",
    );
    expect(findEntry(brandSocialMedia, "social-strategy")?.status).toBe("unavailable");
    expect(findEntry(brandApplications, "capability-claims")?.content).toContain(
      "not yet available",
    );
  });

  it("documents the source-defined logo variants without adding new rules", () => {
    expect(findEntry(brandVisualIdentity, "variant-color")?.content).toContain(
      "light backgrounds",
    );
    expect(
      findEntry(brandVisualIdentity, "variant-dark-background")?.content,
    ).toContain("lettering and tagline are white");
    expect(
      findEntry(brandVisualIdentity, "variant-monochrome-navy")?.content,
    ).toContain("one dark color");
    expect(
      findEntry(brandVisualIdentity, "variant-monochrome-white")?.content,
    ).toContain("one light color");
    expect(
      brandVisualIdentity.find((group) => group.id === "logo-variants")?.source,
    ).toContain("p. 10");
  });

  it("does not present spacing or component specifications as approved", () => {
    expect(findEntry(brandDesignSystem, "design-spacing")?.status).toBe("unavailable");
    expect(findEntry(brandDesignSystem, "design-components")?.status).toBe("unavailable");
  });

  it("catalogs the source package without treating it as cleared for web publication", () => {
    expect(brandAssetGroups).toHaveLength(8);
    expect(
      brandAssetGroups.reduce((total, group) => total + group.files.length, 0),
    ).toBe(63);
    expect(brandAssetGroups.every((group) => group.sourceStatus === "approved")).toBe(
      true,
    );
    expect(
      brandAssetGroups.every(
        (group) => group.publicationStatus === "pending-review",
      ),
    ).toBe(true);
    expect(
      brandAssetGroups.find((group) => group.id === "typography")?.files,
    ).toContain("OFL.txt");
    expect(brandAssetGroups.find((group) => group.id === "favicon")?.files).toEqual([
      "favicon.ico",
    ]);
  });

  it("references files that exist in the source documentation", () => {
    for (const group of brandAssetGroups) {
      for (const file of group.files) {
        expect(
          existsSync(
            join(process.cwd(), "docs", "brand", group.sourcePath, file),
          ),
          `${group.sourcePath}/${file}`,
        ).toBe(true);
      }
    }

    for (const reference of brandAssetReferences) {
      for (const sourcePath of reference.sourcePaths) {
        expect(
          existsSync(join(process.cwd(), "docs", "brand", sourcePath)),
          sourcePath,
        ).toBe(true);
      }
    }
  });

  it("keeps reference-only and pending materials distinct from production assets", () => {
    expect(
      brandAssetReferences.find((reference) => reference.id === "chewie")?.note,
    ).toContain("not a set of separate transparent production assets");
    expect(
      brandAssetReferences.find(
        (reference) => reference.id === "editorial-signatures",
      )?.sourceStatus,
    ).toBe("provisional");
    expect(brandSections.find((section) => section.id === "assets")?.status).toBe(
      "provisional",
    );
  });
});
