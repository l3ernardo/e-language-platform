import type { BrandValueStatus } from "./types";

type BrandColorCategory = "brand-palette" | "interface-neutrals";

type BrandColor = {
  category: BrandColorCategory;
  name: string;
  token: string;
  hex: string;
  usage: string;
  status: BrandValueStatus;
  evidence: string;
};

type BrandColorGroup = {
  id: BrandColorCategory;
  title: string;
  description: string;
  source: string;
  colors: readonly BrandColor[];
};

export const brandColors: readonly BrandColor[] = [
  {
    category: "brand-palette",
    name: "Deep Navy",
    token: "colors.navy",
    hex: "#030B28",
    usage: "Brand base; use navy text as the base for light interfaces.",
    status: "approved",
    evidence: "Brand Guidelines v0.5, p. 8. Operational interface reference; logo gradients are in the official artwork.",
  },
  {
    category: "brand-palette",
    name: "Violet",
    token: "colors.violet",
    hex: "#665AF1",
    usage: "Accent color.",
    status: "approved",
    evidence: "Brand Guidelines v0.5, p. 8.",
  },
  {
    category: "brand-palette",
    name: "Turquoise",
    token: "colors.turquoise",
    hex: "#06C9D0",
    usage: "Accent color; not suitable for small text on white.",
    status: "approved",
    evidence: "Brand Guidelines v0.5, p. 8.",
  },
  {
    category: "brand-palette",
    name: "White",
    token: "colors.white",
    hex: "#FFFFFF",
    usage: "Breathing room.",
    status: "approved",
    evidence: "Brand Guidelines v0.5, p. 8.",
  },
  {
    category: "interface-neutrals",
    name: "Surface",
    token: "colors.surface",
    hex: "#F6F7FB",
    usage: "Light interface surface.",
    status: "approved",
    evidence: "Brand Guidelines v0.5, p. 8.",
  },
  {
    category: "interface-neutrals",
    name: "Text",
    token: "colors.text",
    hex: "#10172F",
    usage: "Interface text.",
    status: "approved",
    evidence: "Brand Guidelines v0.5, p. 8.",
  },
  {
    category: "interface-neutrals",
    name: "Border",
    token: "colors.border",
    hex: "#DCE0E9",
    usage: "Interface borders.",
    status: "approved",
    evidence: "Brand Guidelines v0.5, p. 8.",
  },
  {
    category: "interface-neutrals",
    name: "Muted Text",
    token: "colors.textMuted",
    hex: "#5A6075",
    usage: "Muted interface text.",
    status: "approved",
    evidence: "Brand Guidelines v0.5, p. 8.",
  },
];

export const brandColorGroups: readonly BrandColorGroup[] = [
  {
    id: "brand-palette",
    title: "Brand palette",
    description:
      "Deep Navy is the base; Violet and Turquoise are accents; White provides breathing room.",
    source: "Brand Guidelines v0.5, p. 8.",
    colors: brandColors.filter((color) => color.category === "brand-palette"),
  },
  {
    id: "interface-neutrals",
    title: "Interface neutrals",
    description:
      "Surface, Text, Muted Text, and Border are documented neutral references for interface use.",
    source: "Brand Guidelines v0.5, p. 8.",
    colors: brandColors.filter(
      (color) => color.category === "interface-neutrals",
    ),
  },
] as const;

export const brandTypography = [
  {
    weight: "Regular 400",
    usage: "Hub and Learning signatures, the tagline, and body text.",
    status: "approved",
    evidence: "Brand Guidelines v0.5, p. 9.",
  },
  {
    weight: "Bold 700",
    usage: "Titles, subtitles, and actions.",
    status: "approved",
    evidence: "Brand Guidelines v0.5, p. 9.",
  },
] as const satisfies readonly {
  weight: string;
  usage: string;
  status: BrandValueStatus;
  evidence: string;
}[];

export const brandTypographyScale = [
  {
    application: "Page title",
    value: "32 px / 700",
    status: "approved",
    evidence:
      "Brand Guidelines v0.5, p. 9. Initial reference; adjust for context, readability, and responsiveness.",
  },
  {
    application: "Section title",
    value: "24 px / 700",
    status: "approved",
    evidence:
      "Brand Guidelines v0.5, p. 9. Initial reference; adjust for context, readability, and responsiveness.",
  },
  {
    application: "Body text",
    value: "16 px / 400",
    status: "approved",
    evidence:
      "Brand Guidelines v0.5, p. 9. Initial reference; adjust for context, readability, and responsiveness.",
  },
  {
    application: "Buttons and actions",
    value: "14 px / 700",
    status: "approved",
    evidence:
      "Brand Guidelines v0.5, p. 9. Initial reference; adjust for context, readability, and responsiveness.",
  },
  {
    application: "Secondary information",
    value: "12 px / 400",
    status: "approved",
    evidence:
      "Brand Guidelines v0.5, p. 9. Initial reference; adjust for context, readability, and responsiveness.",
  },
] as const satisfies readonly {
  application: string;
  value: string;
  status: BrandValueStatus;
  evidence: string;
}[];

export const brandLogoMinimumWidths = [
  { signature: "2WE", withoutTagline: "160 px", withTagline: "440 px" },
  { signature: "2WE Hub", withoutTagline: "200 px", withTagline: "540 px" },
  { signature: "2WE Learning", withoutTagline: "240 px", withTagline: "640 px" },
  { signature: "Symbol", withoutTagline: "32 px", withTagline: "--" },
] as const;
