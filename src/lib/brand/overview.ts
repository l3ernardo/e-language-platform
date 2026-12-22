import type { BrandDocumentGroup } from "./types";

export const brandArchitecture = [
  {
    id: "architecture",
    title: "Brand architecture",
    summary: "One parent brand connects two complementary fronts; their distinction is functional, not visual.",
    source: "Brand Guidelines v0.5, p. 2.",
    entries: [
      {
        id: "parent-brand",
        label: "2WE",
        status: "approved",
        content:
          "The teaching and learning ecosystem and the parent identity connecting both fronts.",
      },
      {
        id: "hub",
        label: "2WE Hub",
        status: "approved",
        content:
          "The technology front: an integrated workspace for independent teachers, with organization, content, lessons, academic management, and AI-supported tracking as described in the manual.",
        note:
          "The manual says to communicate the vision without announcing capabilities that are not yet available.",
      },
      {
        id: "learning",
        label: "2WE Learning",
        status: "approved",
        content:
          "The education front: an online English school and creator of educational solutions. Adult English is its first product, not the limit of the parent brand.",
      },
      {
        id: "relationship",
        label: "How they relate",
        status: "approved",
        content:
          "Hub and Learning are complementary fronts of one 2WE ecosystem, not unrelated visual identities or businesses.",
      },
    ],
  },
] as const satisfies readonly BrandDocumentGroup[];

export const brandOverview = [
  {
    id: "introduction",
    title: "Brand introduction",
    summary: "The following statements are documented in the current brand manual.",
    source: "Brand Guidelines v0.5, pp. 2-3, 6, 13.",
    entries: [
      {
        id: "represents",
        label: "What 2WE represents",
        status: "approved",
        content:
          "An ecosystem that connects teachers, learners, education, and technology, expanding the possibilities of teaching and learning.",
      },
      {
        id: "purpose",
        label: "Purpose",
        status: "approved",
        content: "Expand the possibilities of those who teach and those who learn.",
        note: "English rendering of the approved Portuguese statement.",
      },
      {
        id: "vision",
        label: "Vision",
        status: "approved",
        content:
          "Build an educational ecosystem that supports autonomy, collaboration, and meaningful learning experiences.",
        note: "English rendering of the approved Portuguese statement.",
      },
      {
        id: "mission",
        label: "Mission",
        status: "unavailable",
        content:
          "The current manual states a purpose and vision, but does not define a separate mission statement.",
      },
      {
        id: "central-idea",
        label: "Brand essence",
        status: "approved",
        content: "Connection transforms learning.",
        note: "English rendering of the approved phrase: \"A conexão transforma a aprendizagem.\"",
      },
      {
        id: "tagline",
        label: "Tagline",
        status: "approved",
        content: "A space to teach. A world to learn.",
      },
    ],
  },
  {
    id: "essence",
    title: "Brand essence",
    summary: "The manual centers connection and human possibility, with education guiding the use of technology.",
    source: "Brand Guidelines v0.5, pp. 3-5.",
    entries: [
      {
        id: "technology-and-connection",
        label: "Technology and human connection",
        status: "approved",
        content:
          "Technology should expand human possibilities, not replace people. The manual frames 2WE as education appropriating technology to expand what is possible.",
      },
      {
        id: "simplicity",
        label: "Simplicity",
        status: "unavailable",
        content:
          "The manual does not define an approved simplicity principle or specific simplicity criteria.",
      },
      {
        id: "accessibility",
        label: "Accessibility",
        status: "unavailable",
        content:
          "No brand-specific accessibility standard is defined in the current manual.",
      },
      {
        id: "empowerment",
        label: "Autonomy and possibility",
        status: "approved",
        content:
          "The purpose and vision emphasize expanding possibilities, teacher autonomy, collaboration, and meaningful learning.",
      },
      {
        id: "intended-experience",
        label: "Intended experience",
        status: "approved",
        content:
          "Experiences that support autonomy, collaboration, and meaningful learning, with technology serving human connections.",
      },
    ],
  },
  ...brandArchitecture,
  {
    id: "positioning",
    title: "Brand positioning",
    summary: "The manual defines the ecosystem's intended position, but does not claim competitive uniqueness.",
    source: "Brand Guidelines v0.5, pp. 3, 6.",
    entries: [
      {
        id: "audience",
        label: "Who 2WE serves",
        status: "approved",
        content:
          "Teachers and learners across the ecosystem; Hub is for independent teachers, and Learning serves learners through its education offerings.",
      },
      {
        id: "working-challenge",
        label: "Documented positioning",
        status: "approved",
        content:
          "An ecosystem connecting teachers, students, education, and technology. The Hub's reference positioning is \"The Teaching Workspace.\"",
      },
      {
        id: "validated-problems",
        label: "Validated customer problems",
        status: "unavailable",
        content:
          "The manual does not include customer research or validation of specific customer pain points.",
      },
      {
        id: "value-proposition",
        label: "Value proposition",
        status: "approved",
        content:
          "Connect teachers, learners, education, and technology to expand the possibilities of teaching and learning.",
      },
      {
        id: "differentiation",
        label: "Documented distinction",
        status: "approved",
        content:
          "The manual describes complementary technology and education fronts under one parent identity. This is brand architecture, not a claim of market uniqueness.",
      },
      {
        id: "competitive-evidence",
        label: "Competitive evidence",
        status: "unavailable",
        content:
          "No competitor comparison or market evidence is included in the current brand materials.",
      },
    ],
  },
] as const satisfies readonly BrandDocumentGroup[];
