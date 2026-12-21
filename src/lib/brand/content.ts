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
    summary: "The existing exploration frames 2WE as a digital-first ecosystem for people who teach and learn. Its strategic statements remain provisional or unavailable.",
    principles: [],
    keywords: ["brand", "2WE", "ecosystem", "guidelines", "purpose", "vision", "mission", "positioning", "Hub", "Learning"],
    status: "provisional",
  },
  {
    id: "strategy",
    title: "Brand Strategy",
    summary: "The current exploration points to technology and human connection as a shared direction for people who teach and learn. Strategy statements remain provisional or unavailable.",
    principles: [],
    keywords: ["essence", "audiences", "value proposition", "personality", "principles", "differentiation", "promise", "teachers", "learners"],
    status: "provisional",
  },
  {
    id: "architecture",
    title: "Brand Architecture",
    summary: "2WE is the parent brand. Hub and Learning are complementary extensions of one identity.",
    principles: ["2WE parent brand", "2WE Hub for technology", "2WE Learning for education", "No disconnected visual identities"],
    keywords: ["Hub", "Learning", "parent", "business", "architecture"],
    status: "provisional",
  },
  {
    id: "visual-identity",
    title: "Visual Identity",
    summary: "A previous draft proposed a clean, contemporary visual direction. No primary source confirming these concepts was found.",
    principles: ["Artwork proportion rules are unavailable without official artwork", "Generous whitespace is a draft suggestion", "Accent color use is unverified", "Contrast approval has not been recorded"],
    keywords: ["logo", "color", "typography", "layout", "composition", "iconography"],
    status: "provisional",
  },
  {
    id: "logo",
    title: "Logo",
    summary: "Official 2WE artwork and approved usage specifications are unavailable in this repository.",
    principles: [],
    keywords: ["logo", "symbol", "signature", "clear space", "artwork", "Hub", "Learning"],
    status: "unavailable",
  },
  {
    id: "colors",
    title: "Colors",
    summary: "Three color values were carried over from the previous foundation draft. No primary approval source is recorded.",
    principles: ["Existing hex values are provisional", "Neutral interface token values are unavailable", "Contrast approval has not been recorded"],
    keywords: ["palette", "HEX", "contrast", "swatch", "token", "navy", "violet", "turquoise"],
    status: "provisional",
  },
  {
    id: "typography",
    title: "Typography",
    summary: "Poppins and the type scale in the previous draft have no approval source or official font package recorded.",
    principles: ["Typeface and scale are provisional", "Official font files are unavailable"],
    keywords: ["Poppins", "font", "scale", "heading", "body", "weight"],
    status: "provisional",
  },
  {
    id: "design-system",
    title: "Design System",
    summary: "Reusable foundation components should support both business fronts without creating separate visual identities.",
    principles: ["Buttons and links", "Inputs and cards", "Navigation and tables", "Empty and loading states", "Contextual, not unrelated, variants"],
    keywords: ["components", "buttons", "cards", "forms", "navigation", "tables", "tokens"],
    status: "provisional",
  },
  {
    id: "imagery",
    title: "Imagery",
    summary: "Photography and illustration should communicate human connection, curiosity and real-life learning.",
    principles: ["Human and collaborative", "Culturally diverse", "Modern and simple", "Support communication rather than compete"],
    keywords: ["photography", "illustration", "Chewie", "people", "learning"],
    status: "provisional",
  },
  {
    id: "voice",
    title: "Voice & Messaging",
    summary: "The 2WE voice is intelligent, welcoming and bold without arrogance or technology obsession.",
    principles: ["Intelligent, never pretentious", "Welcoming, never infantilized", "Bold, never arrogant", "Professional, never impersonal"],
    keywords: ["tone", "voice", "headlines", "calls to action", "vocabulary", "tagline"],
    status: "provisional",
  },
  {
    id: "applications",
    title: "Brand Applications",
    summary: "The identity should remain recognizable across corporate, product, educational and marketing contexts.",
    principles: ["Teacher and student experiences", "Corporate and campaign communication", "Consistent terminology", "No future capabilities presented as available"],
    keywords: ["website", "dashboard", "portal", "presentation", "email", "campaign"],
    status: "provisional",
  },
  {
    id: "social-media",
    title: "Social Media",
    summary: "Document official profile direction and reusable formats without introducing new visual identities.",
    principles: ["Avatar direction is unverified", "Display-name guidance is provisional", "Bio guidance is provisional", "Post templates are not yet approved"],
    keywords: ["Instagram", "LinkedIn", "avatar", "profile", "bio", "stories"],
    status: "provisional",
  },
  {
    id: "assets",
    title: "Asset Library",
    summary: "The official brand artwork and font package are not present in this repository.",
    principles: [],
    keywords: ["asset", "download", "logo", "SVG", "PNG", "PDF", "font", "approval"],
    status: "unavailable",
  },
  {
    id: "governance",
    title: "Governance",
    summary: "The previous draft proposed ownership and version history. No primary source confirming governance policy was found.",
    principles: ["Change categories are unverified", "No approved change workflow is recorded", "Asset approval requirements are unverified", "Version history is a draft proposal"],
    keywords: ["owner", "approval", "version", "change", "contribution", "governance"],
    status: "provisional",
  },
] as const;

export const brandAssets = [
  {
    name: "Official logo and symbol artwork",
    category: "Logo",
    status: "unavailable",
    note: "No official artwork package is present in the repository.",
  },
  {
    name: "2WE Hub and 2WE Learning lockups",
    category: "Logo",
    status: "unavailable",
    note: "No approved extension artwork is present in the repository.",
  },
  {
    name: "Logo minimum-size and clear-space specifications",
    category: "Logo guidance",
    status: "unavailable",
    note: "No approved usage specifications are recorded.",
  },
  {
    name: "Official font files and type specimen",
    category: "Typography",
    status: "unavailable",
    note: "No approved font package or source is present in the repository.",
  },
] as const satisfies readonly {
  name: string;
  category: string;
  status: BrandValueStatus;
  note: string;
}[];

export function isBrandSectionId(value: string): value is BrandSectionId {
  return brandSections.some((section) => section.id === value);
}
