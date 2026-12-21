import type { BrandDocumentGroup } from "./types";

export const brandStrategy = [
  {
    id: "target-audiences",
    title: "Target audiences",
    summary: "These audience descriptions come from the approved brand manual; they are not research-backed segments.",
    source: "Brand Guidelines v0.5, pp. 2, 6.",
    entries: [
      {
        id: "ecosystem-audience",
        label: "2WE ecosystem",
        status: "approved",
        content: "Teachers and learners.",
      },
      {
        id: "hub-audience",
        label: "2WE Hub",
        status: "approved",
        content: "Independent teachers.",
      },
      {
        id: "learning-audience",
        label: "2WE Learning",
        status: "approved",
        content:
          "Learners. The first product is online English for adults; this does not limit the 2WE brand.",
      },
      {
        id: "audience-evidence",
        label: "Audience evidence",
        status: "unavailable",
        content:
          "Validated personas, segment sizes, and detailed audience research are not included in the brand materials.",
      },
    ],
  },
  {
    id: "value-proposition",
    title: "Value proposition",
    summary: "These are the approved descriptions in the manual, not additional feature or outcome claims.",
    source: "Brand Guidelines v0.5, p. 6.",
    entries: [
      {
        id: "parent-value",
        label: "2WE",
        status: "approved",
        content:
          "An ecosystem connecting teachers, learners, education, and technology, expanding the possibilities of teaching and learning.",
      },
      {
        id: "hub-value",
        label: "2WE Hub",
        status: "approved",
        content:
          "A workspace for teachers seeking more autonomy to organize, create, and lead learning experiences, with technology serving their pedagogical choices.",
        note:
          "The manual cautions against presenting capabilities that are not yet available.",
      },
      {
        id: "learning-value",
        label: "2WE Learning",
        status: "approved",
        content:
          "Learning experiences that connect knowledge, culture, curiosity, and real life.",
      },
    ],
  },
  {
    id: "personality",
    title: "Brand personality and voice",
    summary: "The manual records the personality attributes and tone-of-voice contrasts below.",
    source: "Brand Guidelines v0.5, pp. 4-5.",
    entries: [
      {
        id: "personality-attributes",
        label: "Personality",
        status: "approved",
        content:
          "Curious: explores and connects ideas. Human: puts people first. Intelligent: values knowledge and depth. Bold: questions established models. Contemporary: engages with culture and innovation. Collaborative: believes in collective creation.",
      },
      {
        id: "personality-direction",
        label: "Technology and human connection",
        status: "approved",
        content:
          "Education takes ownership of technology to expand its possibilities; technology is not the brand's end in itself.",
      },
      {
        id: "tone-of-voice",
        label: "Tone of voice",
        status: "approved",
        content:
          "Intelligent, not pretentious; welcoming, not infantilizing; innovative, not dazzled by technology; bold, not arrogant; inspiring, not generically motivational; professional, not impersonal; relaxed, not superficial; sophisticated, not elitist.",
      },
    ],
  },
  {
    id: "principles",
    title: "Brand beliefs and principles",
    summary: "These beliefs are documented as guidance for products and communication.",
    source: "Brand Guidelines v0.5, p. 4.",
    entries: [
      {
        id: "connected-ecosystem",
        label: "Teaching is authorship",
        status: "approved",
        content: "Teaching is also an act of authorship.",
      },
      {
        id: "learning-beyond-knowledge",
        label: "Learning is more than acquisition",
        status: "approved",
        content: "Learning goes beyond acquiring knowledge.",
      },
      {
        id: "technology-in-service",
        label: "Technology expands human possibilities",
        status: "approved",
        content: "Technology should expand human possibilities, not replace them.",
      },
      {
        id: "curiosity",
        label: "Curiosity matters",
        status: "approved",
        content: "Curiosity is an essential part of learning.",
      },
      {
        id: "teacher-autonomy",
        label: "Teacher autonomy",
        status: "approved",
        content: "Teachers need autonomy, not only tools.",
      },
      {
        id: "learning-connections",
        label: "Learning through connection",
        status: "approved",
        content: "We learn better when we make connections.",
      },
    ],
  },
  {
    id: "differentiation",
    title: "Brand differentiation",
    summary: "The approved material describes the brand's intended position, not a validated competitive advantage.",
    source: "Brand Guidelines v0.5, pp. 2-3, 6.",
    entries: [
      {
        id: "differentiation-thesis",
        label: "Documented distinction",
        status: "approved",
        content:
          "One 2WE ecosystem connects a teacher-focused technology front with an education front. The distinction is functional, not visual.",
      },
      {
        id: "competitive-evidence",
        label: "Competitive evidence",
        status: "unavailable",
        content:
          "No competitor analysis or substantiated comparative claim is present in the brand materials.",
      },
    ],
  },
  {
    id: "brand-promise",
    title: "Brand promise",
    summary: "The tagline is documented; a separate promise statement is not.",
    source: "Brand Guidelines v0.5, pp. 3, 6.",
    entries: [
      {
        id: "approved-promise",
        label: "Separate promise statement",
        status: "unavailable",
        content:
          "The manual does not define a separate brand promise. Do not treat the tagline as a promise statement.",
      },
      {
        id: "tagline",
        label: "Approved tagline",
        status: "approved",
        content: "A space to teach. A world to learn.",
      },
    ],
  },
] as const satisfies readonly BrandDocumentGroup[];
