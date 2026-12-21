import { describe, expect, it } from "vitest";

import {
  brandAssets,
  brandSections,
  isBrandSectionId,
} from "@/lib/brand/content";
import { brandOverview } from "@/lib/brand/overview";
import { brandStrategy } from "@/lib/brand/strategy";
import {
  brandColors,
  brandSpacing,
  brandTypography,
  unavailableBrandColors,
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

  it("keeps unverified color values explicitly provisional", () => {
    expect(brandColors).toContainEqual(
      expect.objectContaining({
        name: "Deep Navy",
        hex: "#030B28",
        status: "provisional",
      }),
    );
    expect(brandColors).toContainEqual(
      expect.objectContaining({
        name: "Violet",
        hex: "#665AF1",
        status: "provisional",
      }),
    );
    expect(brandColors).toContainEqual(
      expect.objectContaining({
        name: "Turquoise",
        hex: "#06C9D0",
        status: "provisional",
      }),
    );
    expect(brandColors.every((color) => color.status === "provisional")).toBe(true);
  });

  it("does not treat proposed type or spacing values as approved tokens", () => {
    expect(brandTypography).toContainEqual(
      expect.objectContaining({
        application: "Page title",
        value: "32 px / 700",
        status: "provisional",
      }),
    );
    expect(brandTypography.every((item) => item.status === "provisional")).toBe(true);
    expect(brandSpacing.every((item) => item.status === "provisional")).toBe(true);
    expect(brandTypography.every((item) => !("style" in item))).toBe(true);
  });

  it("records missing neutral values and official brand assets as unavailable", () => {
    expect(unavailableBrandColors.length).toBeGreaterThan(0);
    expect(unavailableBrandColors.every((color) => color.status === "unavailable")).toBe(true);
    expect(unavailableBrandColors.every((color) => !("hex" in color))).toBe(true);
    expect(brandAssets.every((asset) => asset.status === "unavailable")).toBe(true);
    expect(brandSections.find((section) => section.id === "logo")?.status).toBe("unavailable");
  });

  it("provides the overview topics and marks missing statements unavailable", () => {
    expect(brandOverview.map((group) => group.title)).toEqual([
      "Brand introduction",
      "Brand essence",
      "Brand architecture",
      "Brand positioning",
    ]);
    expect(findEntry(brandOverview, "purpose")?.status).toBe("unavailable");
    expect(findEntry(brandOverview, "vision")?.status).toBe("unavailable");
    expect(findEntry(brandOverview, "mission")?.status).toBe("unavailable");
    expect(findEntry(brandOverview, "central-idea")?.status).toBe("provisional");
    expect(findEntry(brandOverview, "validated-problems")?.status).toBe("unavailable");
  });

  it("provides strategy topics and keeps audience and promise claims qualified", () => {
    expect(brandStrategy.map((group) => group.title)).toEqual([
      "Target audiences",
      "Value proposition",
      "Brand personality",
      "Brand principles",
      "Brand differentiation",
      "Brand promise",
    ]);
    expect(findEntry(brandStrategy, "hub-audience")?.content).toContain(
      "Independent teachers",
    );
    expect(findEntry(brandStrategy, "competitive-evidence")?.status).toBe("unavailable");
    expect(findEntry(brandStrategy, "approved-promise")?.status).toBe("unavailable");
    expect(findEntry(brandStrategy, "working-promise")?.status).toBe("provisional");
  });
});
