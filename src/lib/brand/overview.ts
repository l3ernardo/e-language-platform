import type { BrandDocumentGroup } from "./types";

export const brandOverview = [
  {
    id: "introduction",
    title: "Brand introduction",
    summary: "The current exploration offers a starting point, not an approved brand platform.",
    entries: [
      {
        id: "represents",
        label: "What 2WE represents",
        status: "provisional",
        content:
          "The existing draft describes 2WE as a digital-first ecosystem spanning documentation, product experiences, marketing, and education. It speaks to people who teach and people who learn.",
        note: "This is draft language; the brand owner has not confirmed it as the definitive description of 2WE.",
      },
      {
        id: "purpose",
        label: "Purpose",
        status: "unavailable",
        content: "No approved brand purpose statement is recorded in the available exploration.",
        note: "A brand-owner decision is needed.",
      },
      {
        id: "vision",
        label: "Vision",
        status: "unavailable",
        content: "No approved vision statement is recorded in the available exploration.",
        note: "A brand-owner decision is needed.",
      },
      {
        id: "mission",
        label: "Mission",
        status: "unavailable",
        content: "No approved mission statement is recorded in the available exploration.",
        note: "A brand-owner decision is needed.",
      },
      {
        id: "central-idea",
        label: "Central brand idea",
        status: "provisional",
        content:
          "“Connection transforms learning. 2WE expands what is possible for those who teach and those who learn.”",
        note: "This wording is present in the existing draft; formal approval is not recorded.",
      },
    ],
  },
  {
    id: "essence",
    title: "Brand essence",
    summary: "The shared direction connects technology with human learning; its expression needs brand-owner confirmation.",
    entries: [
      {
        id: "technology-and-connection",
        label: "Technology and human connection",
        status: "provisional",
        content:
          "The existing direction brings technology and human connection together in service of people who teach and learn.",
      },
      {
        id: "simplicity",
        label: "Simplicity",
        status: "provisional",
        content:
          "Simplicity is an intended quality of the experience. Specific simplicity principles or product criteria have not been approved.",
      },
      {
        id: "accessibility",
        label: "Accessibility",
        status: "provisional",
        content:
          "Accessibility is an intended experience priority. No brand-specific accessibility criteria are recorded here.",
      },
      {
        id: "empowerment",
        label: "Empowerment",
        status: "provisional",
        content:
          "The draft idea of expanding what is possible points toward empowering teachers and learners; specific outcomes are not documented.",
      },
      {
        id: "intended-experience",
        label: "Intended experience",
        status: "provisional",
        content:
          "A coherent learning experience in which technology supports human connection and helps people teach and learn.",
        note: "This is a synthesis of the existing direction, not a confirmed experience standard.",
      },
    ],
  },
  {
    id: "architecture",
    title: "Brand architecture",
    summary: "The working architecture describes two related offerings under one 2WE parent brand.",
    entries: [
      {
        id: "parent-brand",
        label: "2WE",
        status: "provisional",
        content:
          "The parent brand for the shared ecosystem and the identity that connects its offerings.",
      },
      {
        id: "hub",
        label: "2WE Hub",
        status: "provisional",
        content:
          "A technology platform for independent teachers, as described in the current brief.",
      },
      {
        id: "learning",
        label: "2WE Learning",
        status: "provisional",
        content:
          "An education and language-learning business, as described in the current brief.",
      },
      {
        id: "relationship",
        label: "How they relate",
        status: "provisional",
        content:
          "Hub and Learning are distinct parts of one 2WE ecosystem, not unrelated businesses. The shared parent expresses their relationship while each offering serves its own role.",
        note: "The relationship is stated in the brief and existing draft; formal architecture approval is not recorded.",
      },
    ],
  },
  {
    id: "positioning",
    title: "Brand positioning",
    summary: "The available material suggests a direction but does not include validated market or customer research.",
    entries: [
      {
        id: "audience",
        label: "Who 2WE serves",
        status: "provisional",
        content:
          "The existing language names people who teach and people who learn. The brief identifies independent teachers for Hub and education and language learning for Learning.",
      },
      {
        id: "working-challenge",
        label: "Working challenge",
        status: "provisional",
        content:
          "The current brand idea points to helping people who teach and learn connect and expand what is possible for them.",
        note: "This is not a validated customer problem statement.",
      },
      {
        id: "validated-problems",
        label: "Validated customer problems",
        status: "unavailable",
        content:
          "Specific customer pain points and supporting research are not documented in the available exploration.",
      },
      {
        id: "value-proposition",
        label: "Working value proposition",
        status: "provisional",
        content:
          "2WE brings technology and education offerings together to support people who teach and learn, with human connection as the shared direction.",
        note: "This is a provisional synthesis, not an approved promise or evidence-backed outcome.",
      },
      {
        id: "differentiation",
        label: "Intended differentiation",
        status: "provisional",
        content:
          "A possible distinction is the combination of a teacher-focused technology platform and an education and language-learning business under one parent brand.",
        note: "No competitor comparison or market evidence is available; this is not a claim of uniqueness.",
      },
    ],
  },
] as const satisfies readonly BrandDocumentGroup[];
