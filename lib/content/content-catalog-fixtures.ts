
import {
  createEmptyPedagogicalMetadata,
} from "./content-metadata";

import type {
  CapsuleCatalogItem,
} from "./content-catalog";

export const DEVELOPMENT_CONTENT_PACKS = [
  {
    id: "demo-pack-001",
    title: "English Foundations",
  },
  {
    id: "demo-pack-002",
    title: "Everyday English",
  },
  {
    id: "demo-pack-003",
    title: "Exam Preparation",
  },
] as const;

/**
 * Development-only demonstration data.
 *
 * These are not persisted content records
 * and must never be used for real assignments.
 */
export const DEVELOPMENT_CAPSULES:
  CapsuleCatalogItem[] = [
    {
      id: "demo-capsule-001",
      versionId: "demo-version-001-2",
      versionNumber: 2,

      title: "Introducing yourself",

      description:
        "Simple introductions and personal information.",

      status: "PUBLISHED",

      metadata: {
        ...createEmptyPedagogicalMetadata(),

        languageCode: "en",

        proficiency: [
          {
            framework: "CEFR",
            level: "A1",
          },
        ],

        skills: [
          "Speaking",
          "Listening",
        ],

        topics: [
          "Personal information",
        ],

        estimatedDurationMinutes: 10,

        learningCycleStages: [
          "EXPLORE",
          "PRACTISE",
        ],

        keywords: [
          "Greetings",
          "Introductions",
        ],
      },

      contentPackIds: [
        "demo-pack-001",
        "demo-pack-002",
      ],

      contentPackTitles: [
        "English Foundations",
        "Everyday English",
      ],

      resourceTypes: [
        "TEXT",
        "DOCUMENT",
      ],

      resourceCount: 2,

      hasActiveDraft: true,
    },

    {
      id: "demo-capsule-002",
      versionId: "demo-version-002-1",
      versionNumber: 1,

      title: "Ordering at a restaurant",

      description:
        "Practise useful expressions in everyday situations.",

      status: "PUBLISHED",

      metadata: {
        ...createEmptyPedagogicalMetadata(),

        languageCode: "en",

        proficiency: [
          {
            framework: "CEFR",
            level: "A1",
          },
        ],

        skills: ["Speaking"],

        topics: ["Food"],

        estimatedDurationMinutes: 15,

        learningCycleStages: [
          "CONNECT",
        ],
      },

      contentPackIds: [
        "demo-pack-002",
      ],

      contentPackTitles: [
        "Everyday English",
      ],

      resourceTypes: [
        "TEXT",
        "EXTERNAL_ACTIVITY",
      ],

      resourceCount: 2,

      hasActiveDraft: false,
    },

    {
      id: "demo-capsule-003",
      versionId: "demo-version-003-1",
      versionNumber: 1,

      title: "Present simple: daily routines",

      description:
        "Recognize and describe everyday habits.",

      status: "DRAFT",

      metadata: {
        ...createEmptyPedagogicalMetadata(),

        languageCode: "en",

        proficiency: [
          {
            framework: "CEFR",
            level: "A1",
          },
        ],

        skills: ["Grammar"],

        topics: ["Daily routines"],

        estimatedDurationMinutes: 8,

        learningCycleStages: [
          "PRACTISE",
        ],
      },

      contentPackIds: [
        "demo-pack-001",
      ],

      contentPackTitles: [
        "English Foundations",
      ],

      resourceTypes: ["TEXT"],

      resourceCount: 1,

      hasActiveDraft: true,
    },

    {
      id: "demo-capsule-004",
      versionId: "demo-version-004-1",
      versionNumber: 1,

      title: "Writing an informal email",

      description:
        "Organize ideas and use appropriate register.",

      status: "PUBLISHED",

      metadata: {
        ...createEmptyPedagogicalMetadata(),

        languageCode: "en",

        proficiency: [
          {
            framework: "CEFR",
            level: "B2",
          },
        ],

        skills: ["Writing"],

        estimatedDurationMinutes: 20,

        learningCycleStages: [
          "PRACTISE",
        ],
      },

      contentPackIds: [
        "demo-pack-003",
      ],

      contentPackTitles: [
        "Exam Preparation",
      ],

      resourceTypes: [
        "TEXT",
        "DOCUMENT",
      ],

      resourceCount: 2,

      hasActiveDraft: false,
    },

    {
      id: "demo-capsule-005",
      versionId: "demo-version-005-1",
      versionNumber: 1,

      title: "Listening for key information",

      description:
        "Identify essential information in short dialogues.",

      status: "DRAFT",

      metadata: {
        ...createEmptyPedagogicalMetadata(),

        languageCode: "en",

        proficiency: [
          {
            framework: "CEFR",
            level: "A2",
          },
        ],

        skills: ["Listening"],

        estimatedDurationMinutes: 10,

        learningCycleStages: [
          "EXPLORE",
        ],
      },

      contentPackIds: [
        "demo-pack-002",
      ],

      contentPackTitles: [
        "Everyday English",
      ],

      resourceTypes: ["AUDIO"],

      resourceCount: 1,

      hasActiveDraft: true,
    },

    {
      id: "demo-capsule-006",
      versionId: "demo-version-006-1",
      versionNumber: 1,

      title: "Reflecting on my progress",

      description:
        "Review learning goals and identify next steps.",

      status: "PUBLISHED",

      metadata: {
        ...createEmptyPedagogicalMetadata(),

        languageCode: "en",

        skills: ["Speaking"],

        estimatedDurationMinutes: 5,

        learningCycleStages: [
          "REFLECT",
        ],
      },

      contentPackIds: [
        "demo-pack-001",
      ],

      contentPackTitles: [
        "English Foundations",
      ],

      resourceTypes: ["TEXT"],

      resourceCount: 1,

      hasActiveDraft: false,
    },
  ];
