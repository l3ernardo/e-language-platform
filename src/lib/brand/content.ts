import type { BrandValueStatus } from "./types";

export type BrandSectionId =
  | "overview"
  | "strategy"
  | "architecture"
  | "visual-identity"
  | "logo"
  | "colors"
  | "typography"
  | "design-system"
  | "imagery"
  | "voice"
  | "applications"
  | "social-media"
  | "assets"
  | "governance";

export type BrandSection = {
  id: BrandSectionId;
  title: string;
  summary: string;
  principles: readonly string[];
  keywords: readonly string[];
  status: BrandValueStatus;
};

export const brandSections: readonly BrandSection[] = [
  {
    id: "overview",
    title: "Overview",
    summary: "Approved brand core and positioning from Brand Guidelines v0.5, with undocumented items identified.",
    principles: [],
    keywords: ["brand", "2WE", "ecosystem", "purpose", "vision", "mission", "tagline", "Hub", "Learning"],
    status: "approved",
  },
  {
    id: "strategy",
    title: "Brand Strategy",
    summary: "Approved audience descriptions, value messages, beliefs, personality, and voice from Brand Guidelines v0.5.",
    principles: [],
    keywords: ["essence", "audiences", "value proposition", "personality", "principles", "differentiation", "promise", "teachers", "learners"],
    status: "approved",
  },
  {
    id: "architecture",
    title: "Brand Architecture",
    summary: "2WE is the parent ecosystem connecting the complementary Hub and Learning fronts.",
    principles: [],
    keywords: ["Hub", "Learning", "parent", "business", "architecture"],
    status: "approved",
  },
  {
    id: "visual-identity",
    title: "Visual Identity",
    summary: "Use the official artwork and supplied variants without altering the drawing, proportions, colors, or gradients.",
    principles: [],
    keywords: ["logo", "color", "typography", "variants", "symbol", "signature"],
    status: "approved",
  },
  {
    id: "logo",
    title: "Logo",
    summary: "Approved artwork use, initial digital size recommendations, and clear-space guidance from Brand Guidelines v0.5.",
    principles: [],
    keywords: ["logo", "symbol", "signature", "clear space", "minimum size", "Hub", "Learning"],
    status: "approved",
  },
  {
    id: "colors",
    title: "Colors",
    summary: "Approved operational interface color references; verify contrast in each actual application.",
    principles: [],
    keywords: ["palette", "HEX", "contrast", "swatch", "token", "navy", "violet", "turquoise"],
    status: "approved",
  },
  {
    id: "typography",
    title: "Typography",
    summary: "Poppins Regular 400 and Bold 700, with an initial responsive type scale.",
    principles: [],
    keywords: ["Poppins", "font", "scale", "heading", "body", "weight"],
    status: "approved",
  },
  {
    id: "design-system",
    title: "Design System",
    summary: "Color and typography references are documented; spacing and component specifications are not.",
    principles: [],
    keywords: ["components", "buttons", "cards", "forms", "navigation", "tables", "tokens", "spacing"],
    status: "unavailable",
  },
  {
    id: "imagery",
    title: "Imagery",
    summary: "Approved Chewie character use is documented; broader photography and illustration rules are not.",
    principles: [],
    keywords: ["photography", "illustration", "Chewie", "people", "learning"],
    status: "provisional",
  },
  {
    id: "voice",
    title: "Voice & Messaging",
    summary: "Approved personality, tone-of-voice contrasts, and shared messaging are documented.",
    principles: [],
    keywords: ["tone", "voice", "headlines", "calls to action", "vocabulary", "tagline"],
    status: "approved",
  },
  {
    id: "applications",
    title: "Brand Applications",
    summary: "The manual documents teacher-facing Hub and learner-facing Learning contexts.",
    principles: [],
    keywords: ["website", "dashboard", "portal", "presentation", "email", "campaign"],
    status: "approved",
  },
  {
    id: "social-media",
    title: "Social Media",
    summary: "An approved parent-brand profile is documented; wider social strategy remains a separate decision.",
    principles: [],
    keywords: ["Instagram", "LinkedIn", "avatar", "profile", "bio", "stories"],
    status: "approved",
  },
  {
    id: "assets",
    title: "Asset Library",
    summary: "Inventory of the official handoff files; web previews and downloads await publication-rights verification.",
    principles: [],
    keywords: ["asset", "download", "logo", "SVG", "PNG", "PDF", "font", "approval"],
    status: "provisional",
  },
  {
    id: "governance",
    title: "Governance",
    summary: "No approved owner, review process, or versioning policy is recorded in the current brand materials.",
    principles: [],
    keywords: ["owner", "approval", "version", "change", "contribution", "governance"],
    status: "unavailable",
  },
] as const;

export function isBrandSectionId(value: string): value is BrandSectionId {
  return brandSections.some((section) => section.id === value);
}
