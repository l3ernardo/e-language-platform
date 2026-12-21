import type { BrandValueStatus } from "./types";

export const brandColors = [
  {
    name: "Deep Navy",
    token: "colors.navy",
    hex: "#030B28",
    usage: "Brand base; use navy text as the base for light interfaces.",
    status: "approved",
    evidence: "Brand Guidelines v0.5, p. 8. Operational interface reference; logo gradients are in the official artwork.",
  },
  {
    name: "Violet",
    token: "colors.violet",
    hex: "#665AF1",
    usage: "Accent color.",
    status: "approved",
    evidence: "Brand Guidelines v0.5, p. 8.",
  },
  {
    name: "Turquoise",
    token: "colors.turquoise",
    hex: "#06C9D0",
    usage: "Accent color; not suitable for small text on white.",
    status: "approved",
    evidence: "Brand Guidelines v0.5, p. 8.",
  },
  {
    name: "White",
    token: "colors.white",
    hex: "#FFFFFF",
    usage: "Breathing room.",
    status: "approved",
    evidence: "Brand Guidelines v0.5, p. 8.",
  },
  {
    name: "Surface",
    token: "colors.surface",
    hex: "#F6F7FB",
    usage: "Light interface surface.",
    status: "approved",
    evidence: "Brand Guidelines v0.5, p. 8.",
  },
  {
    name: "Text",
    token: "colors.text",
    hex: "#10172F",
    usage: "Interface text.",
    status: "approved",
    evidence: "Brand Guidelines v0.5, p. 8.",
  },
  {
    name: "Border",
    token: "colors.border",
    hex: "#DCE0E9",
    usage: "Interface borders.",
    status: "approved",
    evidence: "Brand Guidelines v0.5, p. 8.",
  },
  {
    name: "Muted Text",
    token: "colors.textMuted",
    hex: "#5A6075",
    usage: "Muted interface text.",
    status: "approved",
    evidence: "Brand Guidelines v0.5, p. 8.",
  },
] as const satisfies readonly {
  name: string;
  token: string;
  hex: string;
  usage: string;
  status: BrandValueStatus;
  evidence: string;
}[];

export const brandTypography = [
  {
    application: "Primary typeface",
    value: "Poppins",
    status: "approved",
    evidence: "Brand Guidelines v0.5, p. 9; Poppins font files and OFL license are listed in Brand Assets v0.3.",
  },
  {
    application: "Regular weight",
    value: "400",
    status: "approved",
    evidence: "Brand Guidelines v0.5, p. 9.",
  },
  {
    application: "Bold weight",
    value: "700",
    status: "approved",
    evidence: "Brand Guidelines v0.5, p. 9.",
  },
  {
    application: "Page title",
    value: "32 px / 700",
    status: "approved",
    evidence: "Initial reference scale; adjust for context, readability, and responsiveness.",
  },
  {
    application: "Section title",
    value: "24 px / 700",
    status: "approved",
    evidence: "Initial reference scale; adjust for context, readability, and responsiveness.",
  },
  {
    application: "Body text",
    value: "16 px / 400",
    status: "approved",
    evidence: "Initial reference scale; adjust for context, readability, and responsiveness.",
  },
  {
    application: "Buttons and actions",
    value: "14 px / 700",
    status: "approved",
    evidence: "Initial reference scale; adjust for context, readability, and responsiveness.",
  },
  {
    application: "Secondary information",
    value: "12 px / 400",
    status: "approved",
    evidence: "Initial reference scale; adjust for context, readability, and responsiveness.",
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
  { signature: "Symbol", withoutTagline: "32 px", withTagline: "Not applicable" },
] as const;
