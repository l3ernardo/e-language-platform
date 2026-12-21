import { describe, expect, it } from "vitest";

import {
  brandAssets,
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
  brandColors,
  brandLogoMinimumWidths,
  brandTypography,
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
        application: "Primary typeface",
        value: "Poppins",
        status: "approved",
      }),
    );
    expect(brandTypography).toContainEqual(
      expect.objectContaining({
        application: "Page title",
        value: "32 px / 700",
        status: "approved",
      }),
    );
    expect(brandLogoMinimumWidths).toContainEqual({
      signature: "2WE Learning",
      withoutTagline: "240 px",
      withTagline: "640 px",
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

  it("does not present spacing or component specifications as approved", () => {
    expect(findEntry(brandDesignSystem, "design-spacing")?.status).toBe("unavailable");
    expect(findEntry(brandDesignSystem, "design-components")?.status).toBe("unavailable");
  });

  it("distinguishes official assets from editorial concepts still pending", () => {
    expect(brandAssets.find((asset) => asset.category === "Logo")?.status).toBe("approved");
    expect(brandAssets.find((asset) => asset.category === "Editorial")?.status).toBe(
      "provisional",
    );
    expect(brandSections.find((section) => section.id === "assets")?.status).toBe(
      "approved",
    );
  });
});
