export const brandColors = [
  { name: "Deep Navy", token: "color.brand.primary", hex: "#030B28", purpose: "Primary brand" },
  { name: "Violet", token: "color.brand.accent.violet", hex: "#665AF1", purpose: "Accent" },
  { name: "Turquoise", token: "color.brand.accent.turquoise", hex: "#06C9D0", purpose: "Accent" },
  { name: "White", token: "color.background.primary", hex: "#FFFFFF", purpose: "Background" },
  { name: "Surface", token: "color.background.surface", hex: "#F6F7FB", purpose: "Interface surface" },
  { name: "Text", token: "color.text.primary", hex: "#10172F", purpose: "Main text" },
  { name: "Border", token: "color.border.default", hex: "#DCE0E9", purpose: "Borders" },
  { name: "Text Muted", token: "color.text.secondary", hex: "#5A6075", purpose: "Secondary text" },
] as const;

export const brandTypography = [
  { application: "Page title", size: "32 px", weight: "700", style: "text-[32px] font-bold" },
  { application: "Section title", size: "24 px", weight: "700", style: "text-2xl font-bold" },
  { application: "Body text", size: "16 px", weight: "400", style: "text-base font-normal" },
  { application: "Buttons/actions", size: "14 px", weight: "700", style: "text-sm font-bold" },
  { application: "Secondary information", size: "12 px", weight: "400", style: "text-xs font-normal" },
] as const;

export const brandSpacing = [
  { name: "Compact", value: "8 px", token: "space.1" },
  { name: "Base", value: "16 px", token: "space.2" },
  { name: "Comfortable", value: "24 px", token: "space.3" },
  { name: "Section", value: "32 px", token: "space.4" },
  { name: "Page", value: "48 px", token: "space.6" },
] as const;
