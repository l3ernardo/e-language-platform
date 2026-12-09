import {
  describe,
  expect,
  it,
} from "vitest";

import {
  createEmptyPedagogicalMetadata,
  type PedagogicalMetadata,
} from "@/lib/content/content-metadata";

import type {
  CapsuleCatalogItem,
} from "@/lib/content/content-catalog";

import {
  createEmptyPackPedagogicalFilters,
  summarizePackMembers,
  getPackPedagogicalSummary,
  hasPackPedagogicalFilters,
  matchesPackPedagogicalFilters,
  matchesPackSearch,
} from "@/lib/content/content-pack-pedagogy";

import {
  createPackViewState,
} from "@/app/teacher/content/components/catalog-state-provider";

function capsule(
  id: string,
  metadata: Partial<PedagogicalMetadata> = {},
  overrides: Partial<CapsuleCatalogItem> = {},
): CapsuleCatalogItem {
  return {
    id,
    versionId: `${id}-version`,
    versionNumber: 1,
    title: id,
    description: null,
    status: "PUBLISHED",

    metadata: {
      ...createEmptyPedagogicalMetadata(),
      ...metadata,
    },

    contentPackIds: ["pack-1"],
    contentPackTitles: ["English Pack"],
    resourceTypes: [],
    resourceCount: 2,
    hasActiveDraft: false,

    ...overrides,
  };
}

const speaking = capsule(
  "Introducing yourself",
  {
    skills: ["Speaking"],
    proficiency: [
      {
        framework: "CEFR",
        level: "A1",
      },
    ],
    audiences: ["Adults"],
    learningObjectives: [
      "Introduce yourself",
    ],
    topics: ["Personal information"],
  },
);

const listening = capsule(
  "Airport announcements",
  {
    skills: ["Listening"],
    proficiency: [
      {
        framework: "CEFR",
        level: "A2",
      },
    ],
    audiences: ["Adults"],
    learningObjectives: [
      "Understand announcements",
    ],
    topics: ["Travel"],
  },
);

const grammar = capsule(
  "Everyday grammar",
  {
    skills: ["Grammar"],
    proficiency: [
      {
        framework: "CEFR",
        level: "A1",
      },
    ],
    audiences: ["Teenagers"],
  },
  {
    status: "DRAFT",
  },
);

const members = [
  speaking,
  listening,
  grammar,
];

const pack = {
  id: "pack-1",
  title: "English Pack",
  description: "General English",
};

describe("Content Pack pedagogical summaries", () => {
  it("summarizes actual member levels", () => {
    expect(
      summarizePackMembers(members).levels,
    ).toEqual(["A1", "A2"]);
  });

  it("summarizes member skills", () => {
    expect(
      summarizePackMembers(members).skills,
    ).toEqual([
      "Speaking",
      "Listening",
      "Grammar",
    ]);
  });

  it("deduplicates audiences", () => {
    expect(
      summarizePackMembers(members).audiences,
    ).toEqual([
      "Adults",
      "Teenagers",
    ]);
  });

  it("summarizes existing learning outcomes", () => {
    expect(
      summarizePackMembers(members)
        .learningOutcomes,
    ).toEqual([
      "Introduce yourself",
      "Understand announcements",
    ]);
  });

  it("summarizes existing topics", () => {
    expect(
      summarizePackMembers(members).topics,
    ).toEqual([
      "Personal information",
      "Travel",
    ]);
  });

  it("counts resource references", () => {
    expect(
      summarizePackMembers(members)
        .resourceCount,
    ).toBe(6);
  });

  it("counts member statuses", () => {
    const summary =
      summarizePackMembers(members);

    expect(summary.capsuleCount).toBe(3);
    expect(summary.publishedCount).toBe(2);
    expect(summary.draftCount).toBe(1);
    expect(summary.archivedCount).toBe(0);
  });

  it("counts archived members", () => {
    const archived = {
      ...grammar,
      status: "ARCHIVED" as const,
    };

    expect(
      summarizePackMembers([archived])
        .archivedCount,
    ).toBe(1);
  });

  it("supports empty packs", () => {
    expect(
      summarizePackMembers([]),
    ).toEqual({
      levels: [],
      skills: [],
      audiences: [],
      learningOutcomes: [],
      topics: [],
      resourceCount: 0,
      capsuleCount: 0,
      publishedCount: 0,
      draftCount: 0,
      archivedCount: 0,
    });
  });

  it("does not fabricate metadata", () => {
    const summary = summarizePackMembers([
      capsule("Unclassified"),
    ]);

    expect(summary.levels).toEqual([]);
    expect(summary.skills).toEqual([]);
    expect(summary.audiences).toEqual([]);
    expect(summary.learningOutcomes).toEqual([]);
  });

  it("does not fabricate pack duration", () => {
    const summary = summarizePackMembers(
      members,
    );

    expect(summary).not.toHaveProperty(
      "duration",
    );

    expect(summary).not.toHaveProperty(
      "estimatedDurationMinutes",
    );
  });

  it("uses only actual pack members", () => {
    const unrelated = capsule(
      "Unrelated",
      {
        skills: ["Writing"],
      },
      {
        contentPackIds: ["pack-2"],
      },
    );

    const summary =
      getPackPedagogicalSummary(
        "pack-1",
        [...members, unrelated],
      );

    expect(summary.capsuleCount).toBe(3);

    expect(summary.skills).not.toContain(
      "Writing",
    );
  });

  it("does not mutate member metadata", () => {
    const original = JSON.stringify(members);

    summarizePackMembers(members);

    expect(
      JSON.stringify(members),
    ).toBe(original);
  });
});

describe("Content Pack pedagogical filters", () => {
  const defaults =
    createEmptyPackPedagogicalFilters();

  it("initializes empty filters", () => {
    expect(defaults).toEqual({
      skill: "",
      level: "",
      audience: "",
    });
  });

  it("recognizes inactive filters", () => {
    expect(
      hasPackPedagogicalFilters(defaults),
    ).toBe(false);
  });

  it("recognizes active filters", () => {
    expect(
      hasPackPedagogicalFilters({
        ...defaults,
        level: "A1",
      }),
    ).toBe(true);
  });

  it("ignores whitespace-only filters", () => {
    expect(
      hasPackPedagogicalFilters({
        ...defaults,
        skill: " ",
      }),
    ).toBe(false);
  });

  it("matches all packs without pedagogical filters", () => {
    expect(
      matchesPackPedagogicalFilters(
        [],
        defaults,
      ),
    ).toBe(true);
  });

  it("matches member skills", () => {
    expect(
      matchesPackPedagogicalFilters(
        members,
        {
          ...defaults,
          skill: "Listening",
        },
      ),
    ).toBe(true);
  });

  it("matches levels case-insensitively", () => {
    expect(
      matchesPackPedagogicalFilters(
        members,
        {
          ...defaults,
          level: "a2",
        },
      ),
    ).toBe(true);
  });

  it("matches audiences case-insensitively", () => {
    expect(
      matchesPackPedagogicalFilters(
        members,
        {
          ...defaults,
          audience: "adults",
        },
      ),
    ).toBe(true);
  });

  it("requires one member to match all criteria", () => {
    expect(
      matchesPackPedagogicalFilters(
        members,
        {
          skill: "Speaking",
          level: "A1",
          audience: "Adults",
        },
      ),
    ).toBe(true);
  });

  it("rejects criteria spread across different members", () => {
    expect(
      matchesPackPedagogicalFilters(
        members,
        {
          skill: "Speaking",
          level: "A2",
          audience: "Adults",
        },
      ),
    ).toBe(false);
  });

  it("requires the same member to match audience", () => {
    expect(
      matchesPackPedagogicalFilters(
        members,
        {
          skill: "Grammar",
          level: "A1",
          audience: "Adults",
        },
      ),
    ).toBe(false);
  });

  it("rejects empty packs when filters are active", () => {
    expect(
      matchesPackPedagogicalFilters(
        [],
        {
          ...defaults,
          skill: "Speaking",
        },
      ),
    ).toBe(false);
  });
});

describe("Content Pack expanded search", () => {
  const defaults =
    createEmptyPackPedagogicalFilters();

  it("matches the pack title", () => {
    expect(
      matchesPackSearch(
        pack,
        members,
        "English Pack",
        defaults,
      ),
    ).toBe(true);
  });

  it("matches the pack description", () => {
    expect(
      matchesPackSearch(
        pack,
        members,
        "General English",
        defaults,
      ),
    ).toBe(true);
  });

  it("matches member capsule titles", () => {
    expect(
      matchesPackSearch(
        pack,
        members,
        "Airport",
        defaults,
      ),
    ).toBe(true);
  });

  it("matches member learning outcomes", () => {
    expect(
      matchesPackSearch(
        pack,
        members,
        "Understand announcements",
        defaults,
      ),
    ).toBe(true);
  });

  it("matches member topics", () => {
    expect(
      matchesPackSearch(
        pack,
        members,
        "Travel",
        defaults,
      ),
    ).toBe(true);
  });

  it("rejects unmatched searches", () => {
    expect(
      matchesPackSearch(
        pack,
        members,
        "Mathematics",
        defaults,
      ),
    ).toBe(false);
  });

  it("combines pack title and pedagogical filters", () => {
    expect(
      matchesPackSearch(
        pack,
        members,
        "English Pack",
        {
          ...defaults,
          skill: "Speaking",
        },
      ),
    ).toBe(true);
  });

  it("combines member search and matching member filters", () => {
    expect(
      matchesPackSearch(
        pack,
        members,
        "Airport",
        {
          ...defaults,
          level: "A2",
          skill: "Listening",
        },
      ),
    ).toBe(true);
  });

  it("rejects search and filters satisfied by different members", () => {
    expect(
      matchesPackSearch(
        pack,
        members,
        "Airport",
        {
          ...defaults,
          skill: "Speaking",
        },
      ),
    ).toBe(false);
  });

  it("supports empty pack title matches", () => {
    expect(
      matchesPackSearch(
        pack,
        [],
        "English",
        defaults,
      ),
    ).toBe(true);
  });

  it("initializes persistent pack filters", () => {
    const state = createPackViewState();

    expect(state.filters.skill).toBe("");
    expect(state.filters.level).toBe("");
    expect(state.filters.audience).toBe("");

    expect(state.view).toBe("grid");
    expect(state.page).toBe(1);
  });
});