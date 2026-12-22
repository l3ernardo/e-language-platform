import type { BrandValueStatus } from "./types";

type BrandAssetGroup = {
  id: string;
  title: string;
  format: string;
  sourcePath: string;
  sourceStatus: BrandValueStatus;
  publicationStatus: "pending-review";
  note?: string;
  files: readonly string[];
};

type BrandAssetReference = {
  id: string;
  title: string;
  sourceStatus: BrandValueStatus;
  sourcePaths: readonly string[];
  note: string;
};

const pendingPublicationReview = "pending-review" as const;

const colorSignatures = [
  "2WE",
  "2WE_Hub",
  "2WE_Hub_tagline",
  "2WE_Learning",
  "2WE_Learning_tagline",
  "2WE_icon_light",
  "2WE_symbol",
  "2WE_tagline",
] as const;

const darkAndMonochromeSignatures = [
  "2WE_Hub_dark",
  "2WE_Hub_mono_navy",
  "2WE_Hub_mono_white",
  "2WE_Hub_tagline_dark",
  "2WE_Hub_tagline_mono_navy",
  "2WE_Hub_tagline_mono_white",
  "2WE_Learning_dark",
  "2WE_Learning_mono_navy",
  "2WE_Learning_mono_white",
  "2WE_Learning_tagline_dark",
  "2WE_Learning_tagline_mono_navy",
  "2WE_Learning_tagline_mono_white",
  "2WE_dark",
  "2WE_mono_navy",
  "2WE_mono_white",
  "2WE_tagline_dark",
  "2WE_tagline_mono_navy",
  "2WE_tagline_mono_white",
] as const;

export const brandAssetGroups: readonly BrandAssetGroup[] = [
  {
    id: "color-svg",
    title: "Color logo artwork",
    format: "SVG",
    sourcePath: "02_Official_Brand_Assets_v0.3/01_SVG/Color",
    sourceStatus: "approved",
    publicationStatus: pendingPublicationReview,
    files: colorSignatures.map((signature) => `${signature}.svg`),
  },
  {
    id: "dark-monochrome-svg",
    title: "Dark and monochrome logo artwork",
    format: "SVG",
    sourcePath: "02_Official_Brand_Assets_v0.3/01_SVG/Dark_Monochrome",
    sourceStatus: "approved",
    publicationStatus: pendingPublicationReview,
    files: darkAndMonochromeSignatures.map((signature) => `${signature}.svg`),
  },
  {
    id: "color-png",
    title: "Color logo artwork",
    format: "PNG",
    sourcePath: "02_Official_Brand_Assets_v0.3/02_PNG/Color",
    sourceStatus: "approved",
    publicationStatus: pendingPublicationReview,
    files: colorSignatures.map((signature) => `${signature}.png`),
  },
  {
    id: "dark-monochrome-png",
    title: "Dark and monochrome logo artwork",
    format: "PNG",
    sourcePath: "02_Official_Brand_Assets_v0.3/02_PNG/Dark_Monochrome",
    sourceStatus: "approved",
    publicationStatus: pendingPublicationReview,
    files: darkAndMonochromeSignatures.map((signature) => `${signature}.png`),
  },
  {
    id: "vector-pdf",
    title: "Vector logo artwork",
    format: "PDF",
    sourcePath: "02_Official_Brand_Assets_v0.3/03_PDF_Vector",
    sourceStatus: "approved",
    publicationStatus: pendingPublicationReview,
    files: [
      "2WE.pdf",
      "2WE_Hub.pdf",
      "2WE_Hub_tagline.pdf",
      "2WE_Learning.pdf",
      "2WE_Learning_tagline.pdf",
      "2WE_tagline.pdf",
    ],
  },
  {
    id: "typography",
    title: "Poppins fonts and license",
    format: "TTF and TXT",
    sourcePath: "02_Official_Brand_Assets_v0.3/04_Typography",
    sourceStatus: "approved",
    publicationStatus: pendingPublicationReview,
    note: "The package includes the SIL Open Font License 1.1. No font files are served from this page.",
    files: ["Poppins_400Regular.ttf", "Poppins_700Bold.ttf", "OFL.txt"],
  },
  {
    id: "favicon",
    title: "Favicon",
    format: "ICO",
    sourcePath: "02_Official_Brand_Assets_v0.3/02_PNG/Color",
    sourceStatus: "approved",
    publicationStatus: pendingPublicationReview,
    files: ["favicon.ico"],
  },
  {
    id: "design-tokens",
    title: "Interface token reference",
    format: "JSON",
    sourcePath: "02_Official_Brand_Assets_v0.3/05_Design_Tokens",
    sourceStatus: "approved",
    publicationStatus: pendingPublicationReview,
    note: "Reference values only; the file does not define a complete spacing or component system.",
    files: ["2WE_tokens_reference.json"],
  },
];

export const brandAssetReferences = [
  {
    id: "social-profile",
    title: "Approved social profile image",
    sourceStatus: "approved",
    sourcePaths: ["03_Social_Profile/2WE_Instagram_Profile_Navy.png"],
    note: "The handoff identifies this as the approved parent-brand avatar. Web publication has not been verified.",
  },
  {
    id: "chewie",
    title: "Chewie character references",
    sourceStatus: "approved",
    sourcePaths: [
      "04_Chewie/2WE_Chewie_Character_Guide_v1.0.pdf",
      "04_Chewie/Six Shih Tzu Chewies, Updated 2WE Branding.png",
    ],
    note: "The image is an illustrative pose sheet, not a set of separate transparent production assets.",
  },
  {
    id: "editorial-signatures",
    title: "Editorial signatures comparison board",
    sourceStatus: "provisional",
    sourcePaths: [
      "05_Editorial_Signatures_PENDING/Two editorial symbol families.png",
    ],
    note: "This board includes alternatives and pending concepts; it is not a production asset.",
  },
] as const satisfies readonly BrandAssetReference[];
