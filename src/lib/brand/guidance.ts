import type { BrandDocumentGroup } from "./types";

export const brandVisualIdentity: readonly BrandDocumentGroup[] = [
  {
    id: "visual-identity",
    title: "Approved logo construction",
    summary:
      "Use the approved symbol and lettering as supplied; Hub and Learning are extensions of one visual identity.",
    source: "Brand Guidelines v0.5, pp. 2, 7.",
    entries: [
      {
        id: "symbol",
        label: "Symbol",
        status: "approved",
        content:
          "Two people form a W. The gradient communicates encounter and collaboration. Use the supplied drawing in its original proportions.",
      },
      {
        id: "lettering-and-tagline",
        label: "Lettering and tagline",
        status: "approved",
        content:
          "The lettering is custom; do not recreate \"2WE\" in Poppins. The tagline is centered below the 2WE lettering and does not extend under the symbol or Hub/Learning complement.",
      },
      {
        id: "sub-brand-signatures",
        label: "Hub and Learning signatures",
        status: "approved",
        content:
          "Hub and Learning are extensions in Poppins Regular, not separate logo designs. Their distinction is functional, not visual.",
      },
    ],
  },
  {
    id: "logo-variants",
    title: "Application variants",
    summary:
      "Choose the supplied version for the background or color treatment. The drawing and proportions remain constant.",
    source: "Brand Guidelines v0.5, p. 10.",
    entries: [
      {
        id: "variant-color",
        label: "Color",
        status: "approved",
        content: "The primary version for light backgrounds.",
      },
      {
        id: "variant-dark-background",
        label: "Dark background",
        status: "approved",
        content: "The symbol remains colored; the lettering and tagline are white.",
      },
      {
        id: "variant-monochrome-navy",
        label: "Monochrome navy",
        status: "approved",
        content: "Use when the application requires one dark color.",
      },
      {
        id: "variant-monochrome-white",
        label: "Monochrome white",
        status: "approved",
        content: "Use when the application requires one light color.",
      },
      {
        id: "variant-sub-brands",
        label: "Hub and Learning",
        status: "approved",
        content:
          "The same versions are available for 2WE Hub and 2WE Learning. Do not alter the gradients or colors in the supplied files.",
      },
    ],
  },
];

export const brandLogoUsage: readonly BrandDocumentGroup[] = [
  {
    id: "logo-usage",
    title: "Artwork integrity",
    summary:
      "Use the supplied master artwork without redrawing or altering its proportions, gradients, or colors.",
    source: "Brand Guidelines v0.5, pp. 7, 10-11.",
    entries: [
      {
        id: "logo-master-files",
        label: "Master artwork",
        status: "approved",
        content:
          "Use the official SVG artwork for interfaces, websites, and future exports. Do not redraw, retype, distort, or change logo gradients and colors.",
      },
    ],
  },
];

export const brandImagery: readonly BrandDocumentGroup[] = [
  {
    id: "chewie",
    title: "Chewie character",
    summary:
      "Chewie is an approved Learning Companion and editorial character, not part of the logo.",
    source: "Chewie Character Guide v1.0, pp. 1-3; Brand Guidelines v0.5, p. 12.",
    entries: [
      {
        id: "chewie-role",
        label: "Role",
        status: "approved",
        content:
          "Chewie represents curiosity, discovery, and the pleasure of learning. The character belongs to the 2WE ecosystem, not only to the school.",
      },
      {
        id: "chewie-context",
        label: "Appropriate use",
        status: "approved",
        content:
          "Use selectively for welcome moments, discoveries, celebrations, learning content, onboarding, and brand storytelling.",
      },
      {
        id: "chewie-boundaries",
        label: "Boundaries",
        status: "approved",
        content:
          "Do not make Chewie a required logo companion, place the character on every screen, infantilize adult experiences, or imply that Chewie is a virtual assistant, teacher, or AI tool.",
      },
      {
        id: "chewie-colors",
        label: "Character colors",
        status: "approved",
        content:
          "The character's natural warm tones are not additions to the institutional brand palette.",
      },
    ],
  },
];

export const brandVoice: readonly BrandDocumentGroup[] = [
  {
    id: "voice",
    title: "Voice and messaging",
    summary:
      "Use the approved voice direction and messaging without changing the single official tagline.",
    source: "Brand Guidelines v0.5, pp. 5-6.",
    entries: [
      {
        id: "voice-principle",
        label: "Voice principle",
        status: "approved",
        content:
          "A recognizable voice that is intelligent, close, and confident, without exaggeration.",
      },
      {
        id: "voice-contrast",
        label: "Tone contrasts",
        status: "approved",
        content:
          "Be intelligent, welcoming, innovative, bold, inspiring, professional, relaxed, and sophisticated; avoid pretension, infantilization, technology hype, arrogance, generic motivation, impersonal corporate language, superficiality, and elitism.",
      },
      {
        id: "shared-messaging",
        label: "Shared message",
        status: "approved",
        content:
          "Education uses technology to expand its possibilities; 2WE is not simply technology applied to education.",
      },
      {
        id: "official-tagline",
        label: "Official tagline",
        status: "approved",
        content: "A space to teach. A world to learn.",
        note: "The manual says the tagline remains one and shared across both fronts.",
      },
    ],
  },
];

export const brandApplications: readonly BrandDocumentGroup[] = [
  {
    id: "applications",
    title: "Documented applications",
    summary:
      "Use each front's signature in its context while keeping the parent brand and shared tagline connected.",
    source: "Brand Guidelines v0.5, pp. 6, 12.",
    entries: [
      {
        id: "hub-applications",
        label: "2WE Hub",
        status: "approved",
        content:
          "Use the Hub signature for teacher-facing product, website, interface, and communications.",
      },
      {
        id: "learning-applications",
        label: "2WE Learning",
        status: "approved",
        content:
          "Use the Learning signature for the school, courses, teaching materials, and learner communications. Keep content adult, clear, and welcoming.",
      },
      {
        id: "capability-claims",
        label: "Capability claims",
        status: "approved",
        content:
          "Communicate the ecosystem's vision without announcing features or capabilities that are not yet available.",
      },
      {
        id: "future-applications",
        label: "Other applications",
        status: "unavailable",
        content:
          "The current manual does not provide detailed specifications for every product, campaign, or communication format.",
      },
    ],
  },
];

export const brandSocialMedia: readonly BrandDocumentGroup[] = [
  {
    id: "social-profile",
    title: "Approved social profile",
    summary:
      "The documented profile represents the parent ecosystem, not only the first English course.",
    source: "Brand Guidelines v0.5, p. 13.",
    entries: [
      {
        id: "social-display-name",
        label: "Display name",
        status: "approved",
        content: "2WE | Teaching & Learning Ecosystem",
      },
      {
        id: "social-bio",
        label: "Bio",
        status: "approved",
        content:
          "Um ecossistema que conecta professores, alunos, educação e tecnologia. A space to teach. A world to learn.",
        note:
          "The bio wording is preserved in Portuguese as shown in the approved profile reference.",
      },
      {
        id: "social-avatar",
        label: "Avatar",
        status: "approved",
        content:
          "Use the approved color symbol on a navy background, as shown in the social profile reference.",
      },
      {
        id: "social-strategy",
        label: "Wider social strategy",
        status: "unavailable",
        content:
          "Username, publication plans, and editorial strategy are separate decisions and are not approved by the profile reference.",
      },
    ],
  },
];

export const brandDesignSystem: readonly BrandDocumentGroup[] = [
  {
    id: "documented-tokens",
    title: "Documented interface references",
    summary:
      "The manual documents colors and typography. It does not define a complete component library or spacing system.",
    source: "Brand Guidelines v0.5, pp. 8-9.",
    entries: [
      {
        id: "design-color-tokens",
        label: "Color references",
        status: "approved",
        content:
          "Use the documented palette as operational interface references; verify contrast for the actual text size and use.",
      },
      {
        id: "design-type-tokens",
        label: "Typography references",
        status: "approved",
        content:
          "Use Poppins Regular 400 and Bold 700. The initial type scale is a reference to adjust for context, readability, and responsiveness.",
      },
      {
        id: "design-spacing",
        label: "Spacing scale",
        status: "unavailable",
        content:
          "The current brand manual does not define approved spacing tokens.",
      },
      {
        id: "design-components",
        label: "Component specifications",
        status: "unavailable",
        content:
          "The current brand manual does not define a component library or detailed component-state specifications.",
      },
    ],
  },
];
