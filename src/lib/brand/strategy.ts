import type { BrandDocumentGroup } from "./types";

export const brandStrategy = [
  {
    id: "target-audiences",
    title: "Target audiences",
    summary: "The audience descriptions below follow the existing exploration and current brief; they are not research-backed segments.",
    entries: [
      {
        id: "ecosystem-audience",
        label: "2WE ecosystem",
        status: "provisional",
        content: "People who teach and people who learn.",
      },
      {
        id: "hub-audience",
        label: "2WE Hub",
        status: "provisional",
        content: "Independent teachers, as identified in the current brief.",
      },
      {
        id: "learning-audience",
        label: "2WE Learning",
        status: "provisional",
        content:
          "People engaging with its education and language-learning offering. More specific audience segments are not established in the available material.",
      },
      {
        id: "audience-evidence",
        label: "Audience evidence",
        status: "unavailable",
        content:
          "Validated personas, audience research, segment sizes, and detailed audience needs are not included in the available exploration.",
      },
    ],
  },
  {
    id: "value-proposition",
    title: "Value proposition",
    summary: "These working statements describe intended roles without adding unverified features or outcomes.",
    entries: [
      {
        id: "parent-value",
        label: "2WE",
        status: "provisional",
        content:
          "A shared ecosystem connecting technology and education for people who teach and learn.",
      },
      {
        id: "hub-value",
        label: "2WE Hub",
        status: "provisional",
        content:
          "A technology platform for independent teachers. Specific features and measurable benefits are not defined here.",
      },
      {
        id: "learning-value",
        label: "2WE Learning",
        status: "provisional",
        content:
          "An education and language-learning business. Specific programs, outcomes, and proof points are not defined here.",
      },
    ],
  },
  {
    id: "personality",
    title: "Brand personality",
    summary: "The current exploration names these attributes; their interpretation and use remain to be approved.",
    entries: [
      {
        id: "personality-attributes",
        label: "Existing draft attributes",
        status: "provisional",
        content: "Curious · Human · Intelligent · Bold · Contemporary · Collaborative",
        note: "These terms appear in the existing exploration; no approval source is recorded.",
      },
      {
        id: "personality-direction",
        label: "Technology and human connection",
        status: "provisional",
        content:
          "The intended personality is described as balancing a contemporary technology direction with human connection.",
        note: "This is a working interpretation, not a confirmed personality framework.",
      },
    ],
  },
  {
    id: "principles",
    title: "Brand principles",
    summary: "Provisional lenses for decisions across the brand, communication, and product experience.",
    entries: [
      {
        id: "connected-ecosystem",
        label: "One connected ecosystem",
        status: "provisional",
        content:
          "Present 2WE Hub and 2WE Learning as related offerings under the 2WE parent brand.",
      },
      {
        id: "technology-in-service",
        label: "Technology in service of people",
        status: "provisional",
        content:
          "Keep human connection central when describing or designing the role of technology.",
      },
      {
        id: "digital-first",
        label: "Digital-first",
        status: "provisional",
        content:
          "The existing overview draft identifies a digital-first direction; its implications need to be defined.",
      },
      {
        id: "simplicity",
        label: "Simplicity",
        status: "provisional",
        content:
          "Treat simplicity as a desired experience quality, not as an approved rule or measurable standard.",
      },
      {
        id: "accessibility",
        label: "Accessibility",
        status: "provisional",
        content:
          "Keep accessibility in the discussion of brand and product experiences; specific criteria are not recorded.",
      },
      {
        id: "empowerment",
        label: "Empowerment",
        status: "provisional",
        content:
          "Describe the intended role of the ecosystem as supporting teachers and learners without claiming unverified outcomes.",
      },
    ],
  },
  {
    id: "differentiation",
    title: "Brand differentiation",
    summary: "The current material supports a working thesis, not a competitive claim.",
    entries: [
      {
        id: "differentiation-thesis",
        label: "Working thesis",
        status: "provisional",
        content:
          "2WE brings a technology platform for independent teachers and an education and language-learning business together under one parent, with human connection as a shared direction.",
      },
      {
        id: "competitive-evidence",
        label: "Competitive evidence",
        status: "unavailable",
        content:
          "No competitor analysis, market research, or substantiated comparative claim is present in the available exploration.",
      },
    ],
  },
  {
    id: "brand-promise",
    title: "Brand promise",
    summary: "Separate the existing draft idea from any proposed promise statement.",
    entries: [
      {
        id: "approved-promise",
        label: "Approved promise",
        status: "unavailable",
        content: "No approved brand promise is recorded in the available exploration.",
      },
      {
        id: "working-promise",
        label: "Draft promise for review",
        status: "provisional",
        content:
          "Bring technology and human connection together to support people who teach and learn.",
        note: "This is a proposed synthesis of the existing brand idea and current brief, not an approved commitment.",
      },
    ],
  },
] as const satisfies readonly BrandDocumentGroup[];
