import { describe, expect, it } from "vitest";

import {
  brandSections,
  isBrandSectionId,
} from "@/lib/brand/content";
import { brandColors, brandTypography } from "@/lib/brand/tokens";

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

  it("contains the verified 2WE palette and Poppins scale", () => {
    expect(brandColors).toContainEqual(
      expect.objectContaining({
        name: "Deep Navy",
        hex: "#030B28",
      }),
    );
    expect(brandColors).toContainEqual(
      expect.objectContaining({
        name: "Violet",
        hex: "#665AF1",
      }),
    );
    expect(brandColors).toContainEqual(
      expect.objectContaining({
        name: "Turquoise",
        hex: "#06C9D0",
      }),
    );
    expect(brandTypography).toContainEqual(
      expect.objectContaining({
        application: "Page title",
        size: "32 px",
        weight: "700",
      }),
    );
  });
});
