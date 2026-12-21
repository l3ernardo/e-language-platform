import type { BrandValueStatus } from "./types";

export const brandColors = [
  {
    name: "Deep Navy",
    token: "color.brand.primary",
    hex: "#030B28",
    proposedUse: "Previously labeled primary brand color",
    status: "provisional",
    evidence: "Asserted in the previous foundation test; no primary approval source is recorded.",
  },
  {
    name: "Violet",
    token: "color.brand.accent.violet",
    hex: "#665AF1",
    proposedUse: "Previously labeled accent",
    status: "provisional",
    evidence: "Asserted in the previous foundation test; no primary approval source is recorded.",
  },
  {
    name: "Turquoise",
    token: "color.brand.accent.turquoise",
    hex: "#06C9D0",
    proposedUse: "Previously labeled accent",
    status: "provisional",
    evidence: "Asserted in the previous foundation test; no primary approval source is recorded.",
  },
] as const satisfies readonly {
  name: string;
  token: string;
  hex: string;
  proposedUse: string;
  status: BrandValueStatus;
  evidence: string;
}[];

export const unavailableBrandColors = [
  {
    name: "Primary background",
    previousToken: "color.background.primary",
    status: "unavailable",
    note: "No approved hex value is recorded.",
  },
  {
    name: "Surface background",
    previousToken: "color.background.surface",
    status: "unavailable",
    note: "No approved hex value is recorded.",
  },
  {
    name: "Primary text",
    previousToken: "color.text.primary",
    status: "unavailable",
    note: "No approved hex value is recorded.",
  },
  {
    name: "Border",
    previousToken: "color.border.default",
    status: "unavailable",
    note: "No approved hex value is recorded.",
  },
  {
    name: "Secondary text",
    previousToken: "color.text.secondary",
    status: "unavailable",
    note: "No approved hex value is recorded.",
  },
] as const satisfies readonly {
  name: string;
  previousToken: string;
  status: BrandValueStatus;
  note: string;
}[];

export const brandTypography = [
  {
    application: "Primary typeface",
    value: "Poppins",
    status: "provisional",
    evidence: "Named in the previous foundation draft; no approved type source or font package is recorded.",
  },
  {
    application: "Page title",
    value: "32 px / 700",
    status: "provisional",
    evidence: "Implementation value from the previous draft; no approved type scale is recorded.",
  },
  {
    application: "Section title",
    value: "24 px / 700",
    status: "provisional",
    evidence: "Implementation value from the previous draft; no approved type scale is recorded.",
  },
  {
    application: "Body text",
    value: "16 px / 400",
    status: "provisional",
    evidence: "Implementation value from the previous draft; no approved type scale is recorded.",
  },
  {
    application: "Buttons/actions",
    value: "14 px / 700",
    status: "provisional",
    evidence: "Implementation value from the previous draft; no approved type scale is recorded.",
  },
  {
    application: "Secondary information",
    value: "12 px / 400",
    status: "provisional",
    evidence: "Implementation value from the previous draft; no approved type scale is recorded.",
  },
] as const satisfies readonly {
  application: string;
  value: string;
  status: BrandValueStatus;
  evidence: string;
}[];

export const brandSpacing = [
  { name: "Compact", value: "8 px", token: "space.1", status: "provisional" },
  { name: "Base", value: "16 px", token: "space.2", status: "provisional" },
  { name: "Comfortable", value: "24 px", token: "space.3", status: "provisional" },
  { name: "Section", value: "32 px", token: "space.4", status: "provisional" },
  { name: "Page", value: "48 px", token: "space.6", status: "provisional" },
] as const satisfies readonly {
  name: string;
  value: string;
  token: string;
  status: BrandValueStatus;
}[];
