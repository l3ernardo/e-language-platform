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
};

export const brandSections: readonly BrandSection[] = [
  {
    id: "overview",
    title: "Overview",
    summary: "The 2WE brand is a digital-first source of truth for documentation, product experiences, marketing, and education.",
    principles: ["One ecosystem", "Digital-first", "Evolving source of truth", "Understand and apply consistently"],
    keywords: ["brand", "2WE", "ecosystem", "guidelines", "version"],
  },
  {
    id: "strategy",
    title: "Brand Strategy",
    summary: "Connection transforms learning. 2WE expands what is possible for those who teach and those who learn.",
    principles: ["Curious", "Human", "Intelligent", "Bold", "Contemporary", "Collaborative"],
    keywords: ["essence", "purpose", "vision", "mission", "positioning", "personality", "beliefs"],
  },
  {
    id: "architecture",
    title: "Brand Architecture",
    summary: "2WE is the parent brand. Hub and Learning are complementary extensions of one identity.",
    principles: ["2WE parent brand", "2WE Hub for technology", "2WE Learning for education", "No disconnected visual identities"],
    keywords: ["Hub", "Learning", "parent", "business", "architecture"],
  },
  {
    id: "visual-identity",
    title: "Visual Identity",
    summary: "A clean, contemporary and human visual system combines approved identity assets with restrained interface components.",
    principles: ["Preserve approved proportions", "Use generous whitespace", "Keep accent colors restrained", "Prioritize accessible contrast"],
    keywords: ["logo", "color", "typography", "layout", "composition", "iconography"],
  },
  {
    id: "logo",
    title: "Logo",
    summary: "Approved 2WE artwork, construction rules and clear-space guidance require the official Brand Assets package.",
    principles: ["Preserve original proportions", "Never reconstruct custom lettering", "Maintain clear space", "Do not stretch or recolor artwork"],
    keywords: ["logo", "symbol", "signature", "clear space", "artwork", "Hub", "Learning"],
  },
  {
    id: "colors",
    title: "Colors",
    summary: "A semantic, accessible color system built from the approved 2WE palette.",
    principles: ["Deep Navy is foundational", "White and surfaces create breathing room", "Violet and Turquoise are restrained accents", "Test contrast for every pair"],
    keywords: ["palette", "HEX", "contrast", "swatch", "token", "navy", "violet", "turquoise"],
  },
  {
    id: "typography",
    title: "Typography",
    summary: "Poppins is the primary approved typeface. Bold communicates titles and actions; Regular supports prose.",
    principles: ["Poppins Regular 400", "Poppins Bold 700", "Readable line heights", "Responsive scale"],
    keywords: ["Poppins", "font", "scale", "heading", "body", "weight"],
  },
  {
    id: "design-system",
    title: "Design System",
    summary: "Reusable foundation components should support both business fronts without creating separate visual identities.",
    principles: ["Buttons and links", "Inputs and cards", "Navigation and tables", "Empty and loading states", "Contextual, not unrelated, variants"],
    keywords: ["components", "buttons", "cards", "forms", "navigation", "tables", "tokens"],
  },
  {
    id: "imagery",
    title: "Imagery",
    summary: "Photography and illustration should communicate human connection, curiosity and real-life learning.",
    principles: ["Human and collaborative", "Culturally diverse", "Modern and simple", "Support communication rather than compete"],
    keywords: ["photography", "illustration", "Chewie", "people", "learning"],
  },
  {
    id: "voice",
    title: "Voice & Messaging",
    summary: "The 2WE voice is intelligent, welcoming and bold without arrogance or technology obsession.",
    principles: ["Intelligent, never pretentious", "Welcoming, never infantilized", "Bold, never arrogant", "Professional, never impersonal"],
    keywords: ["tone", "voice", "headlines", "calls to action", "vocabulary", "tagline"],
  },
  {
    id: "applications",
    title: "Brand Applications",
    summary: "The identity should remain recognizable across corporate, product, educational and marketing contexts.",
    principles: ["Teacher and student experiences", "Corporate and campaign communication", "Consistent terminology", "No future capabilities presented as available"],
    keywords: ["website", "dashboard", "portal", "presentation", "email", "campaign"],
  },
  {
    id: "social-media",
    title: "Social Media",
    summary: "Document official profile direction and reusable formats without introducing new visual identities.",
    principles: ["Approved avatar direction", "Consistent display name", "Consistent bio", "Templates for posts and announcements"],
    keywords: ["Instagram", "LinkedIn", "avatar", "profile", "bio", "stories"],
  },
  {
    id: "assets",
    title: "Asset Library",
    summary: "Official assets should be centrally catalogued with format, usage, compatibility, version and approval status.",
    principles: ["SVG for primary logos", "PNG for raster applications", "PDF for print", "WOFF2 for approved web fonts"],
    keywords: ["asset", "download", "logo", "SVG", "PNG", "PDF", "font", "approval"],
  },
  {
    id: "governance",
    title: "Governance",
    summary: "Named owners and semantic versioning protect the brand against silent or inconsistent change.",
    principles: ["Minor, moderate and major change classes", "Explicit approval for identity changes", "Document asset approval", "Record version history"],
    keywords: ["owner", "approval", "version", "change", "contribution", "governance"],
  },
] as const;

export function isBrandSectionId(value: string): value is BrandSectionId {
  return brandSections.some((section) => section.id === value);
}

