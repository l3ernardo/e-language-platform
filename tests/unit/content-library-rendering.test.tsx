import React from "react";

import {
  renderToStaticMarkup,
} from "react-dom/server";

import {
  describe,
  expect,
  it,
  vi,
} from "vitest";

import {
  createEmptyPedagogicalMetadata,
} from "@/lib/content/content-metadata";

import type {
  CapsuleCatalogItem,
} from "@/lib/content/content-catalog";

import type {
  SearchableContentPack,
} from "@/lib/content/content-pack-catalog";

import {
  summarizePackMembers,
} from "@/lib/content/content-pack-pedagogy";

import {
  CapsuleCard,
} from "@/app/teacher/content/components/capsule-card";

import {
  ContentPackCard,
} from "@/app/teacher/content/components/content-pack-card";

import {
  ContentPackPedagogy,
} from "@/app/teacher/content/components/content-pack-pedagogy";

import {
  CatalogViewControls,
} from "@/app/teacher/content/components/catalog-view-controls";

import {
  ActiveFilterChips,
} from "@/app/teacher/content/components/active-filter-chips";

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: React.ComponentProps<"a">) =>
    React.createElement(
      "a",
      {
        ...props,
        href,
      },
      children,
    ),
}));

function createCapsule(
  overrides: Partial<CapsuleCatalogItem> = {},
): CapsuleCatalogItem {
  return {
    id: "capsule-1",
    versionId: "version-1",
    versionNumber: 1,

    title: "Airport announcements",
    description: "Listening practice.",
    status: "PUBLISHED",

    metadata: {
      ...createEmptyPedagogicalMetadata(),

      skills: ["Listening"],

      proficiency: [
        {
          framework: "CEFR",
          level: "A2",
        },
      ],

      audiences: ["Adults"],

      learningObjectives: [
        "Understand airport announcements",
      ],

      estimatedDurationMinutes: 20,
      pedagogicalSource: "EXTERNAL_CONTENT",
      pedagogicalResourceTypes: ["AUDIO_FILE"],
      isAuthenticMaterial: true,
    },

    contentPackIds: ["pack-1"],
    contentPackTitles: ["Travel English"],
    resourceTypes: ["AUDIO"],
    resourceCount: 1,
    hasActiveDraft: false,

    ...overrides,
  };
}

function createPack(): SearchableContentPack {
  return {
    id: "pack-1",
    title: "Travel English",
    description: "English for travelling.",
    status: "PUBLISHED",
    totalCapsules: 1,
    publishedCapsules: 1,
    draftCapsules: 0,
    archivedCapsules: 0,
  };
}

describe("Learning Capsule card rendering", () => {
  it("renders the title and pedagogical metadata", () => {
    const html = renderToStaticMarkup(
      <CapsuleCard
        capsule={createCapsule()}
      />,
    );

    expect(html).toContain(
      "Airport announcements",
    );

    expect(html).toContain("Listening");
    expect(html).toContain("A2");
    expect(html).toContain("20 min");
    expect(html).toContain("Published");

    expect(html).toContain(
      "Understand airport announcements",
    );
  });

  it("renders provenance and authenticity independently", () => {
    const html = renderToStaticMarkup(
      <CapsuleCard
        capsule={createCapsule()}
      />,
    );

    expect(html).toContain(
      "External Content",
    );

    expect(html).toContain(
      "Authentic material",
    );
  });

  it("renders explicitly non-authentic content", () => {
    const capsule = createCapsule();

    capsule.metadata.isAuthenticMaterial =
      false;

    const html = renderToStaticMarkup(
      <CapsuleCard capsule={capsule} />,
    );

    expect(html).toContain("Not authentic");
  });

  it("does not invent missing authenticity", () => {
    const capsule = createCapsule();

    delete capsule.metadata.isAuthenticMaterial;

    const html = renderToStaticMarkup(
      <CapsuleCard capsule={capsule} />,
    );

    expect(html).not.toContain(
      "Authentic material",
    );

    expect(html).not.toContain(
      "Not authentic",
    );
  });

  it("preserves historical authenticity", () => {
    const capsule = createCapsule();

    capsule.metadata.pedagogicalSource =
      "AUTHENTIC_MATERIAL";

    delete capsule.metadata.isAuthenticMaterial;

    const html = renderToStaticMarkup(
      <CapsuleCard capsule={capsule} />,
    );

    expect(html).toContain(
      "Authentic material",
    );
  });

  it("does not invent missing duration", () => {
    const capsule = createCapsule();

    capsule.metadata.estimatedDurationMinutes =
      null;

    const html = renderToStaticMarkup(
      <CapsuleCard capsule={capsule} />,
    );

    expect(html).not.toContain("0 min");
    expect(html).not.toContain("null min");
    expect(html).not.toContain("20 min");
  });

  it("shows published content with an active draft", () => {
    const html = renderToStaticMarkup(
      <CapsuleCard
        capsule={createCapsule({
          hasActiveDraft: true,
        })}
      />,
    );

    expect(html).toContain(
      "New draft in progress",
    );
  });

  it("renders the list layout", () => {
    const html = renderToStaticMarkup(
      <CapsuleCard
        capsule={createCapsule()}
        view="list"
      />,
    );

    expect(html).toContain("@min-[54rem]:flex-row");
  });

  it("renders the grid layout", () => {
    const html = renderToStaticMarkup(
      <CapsuleCard
        capsule={createCapsule()}
        view="grid"
      />,
    );

    expect(html).toContain("flex-col");

    expect(html).not.toContain(
      "@min-[54rem]:flex-row",
    );
  });

  it("preserves the existing capsule detail destination", () => {
    const html = renderToStaticMarkup(
      <CapsuleCard
        capsule={createCapsule()}
        enableNavigation
      />,
    );

    expect(html).toContain(
      'href="/teacher/content/capsules/capsule-1"',
    );

    expect(html).toContain(
      "View Building Block",
    );
  });

  it("does not render navigation when disabled", () => {
    const html = renderToStaticMarkup(
      <CapsuleCard
        capsule={createCapsule()}
        enableNavigation={false}
      />,
    );

    expect(html).not.toContain(
      'href="/teacher/content/capsules/',
    );
  });
});

describe("Content Pack rendering", () => {
  it("renders actual pack details and statistics", () => {
    const html = renderToStaticMarkup(
      <ContentPackCard
        pack={createPack()}
      />,
    );

    expect(html).toContain("Travel English");
    expect(html).toContain("Published");
    expect(html).toContain("Capsules");
    expect(html).toContain("Drafts");
    expect(html).toContain("Archived");
  });

  it("renders derived pedagogical metadata", () => {
    const pedagogy = summarizePackMembers([
      createCapsule(),
    ]);

    const html = renderToStaticMarkup(
      <ContentPackCard
        pack={createPack()}
        pedagogy={pedagogy}
      />,
    );

    expect(html).toContain("Levels covered");
    expect(html).toContain("A2");
    expect(html).toContain("Listening");
    expect(html).toContain("Adults");
  });

  it("supports the list presentation", () => {
    const html = renderToStaticMarkup(
      <ContentPackCard
        pack={createPack()}
        view="list"
      />,
    );

    expect(html).toContain("@min-[54rem]:flex-row");
  });

  it("preserves the existing pack detail destination", () => {
    const html = renderToStaticMarkup(
      <ContentPackCard
        pack={createPack()}
      />,
    );

    expect(html).toContain(
      'href="/teacher/content/packs/pack-1"',
    );
  });

  it("does not invent a pack duration", () => {
    const html = renderToStaticMarkup(
      <ContentPackCard
        pack={createPack()}
        pedagogy={summarizePackMembers([
          createCapsule(),
        ])}
      />,
    );

    expect(html).not.toContain("20 min");
    expect(html).not.toContain("0 min");
  });

  it("supports empty pedagogical summaries", () => {
    const html = renderToStaticMarkup(
      <ContentPackPedagogy
        summary={summarizePackMembers([])}
      />,
    );

    expect(html).toContain(
      "No pedagogical metadata is available",
    );
  });

  it("labels outcomes as member-derived", () => {
    const html = renderToStaticMarkup(
      <ContentPackPedagogy
        summary={summarizePackMembers([
          createCapsule(),
        ])}
      />,
    );

    expect(html).toContain(
      "Derived from the current member capsules",
    );

    expect(html).toContain(
      "Member learning outcomes",
    );
  });
});

describe("Catalog control accessibility", () => {
  it("exposes accessible grid and list controls", () => {
    const html = renderToStaticMarkup(
      <CatalogViewControls
        view="grid"
        sort="DEFAULT"
        sortOptions={[
          {
            value: "DEFAULT",
            label: "Default order",
          },
        ]}
        onViewChange={vi.fn()}
        onSortChange={vi.fn()}
      />,
    );

    expect(html).toContain(
      'aria-label="Grid view"',
    );

    expect(html).toContain(
      'aria-label="List view"',
    );

    expect(html).toContain(
      'aria-pressed="true"',
    );

    expect(html).toContain(
      'aria-pressed="false"',
    );
  });

  it("provides a sorting label", () => {
    const html = renderToStaticMarkup(
      <CatalogViewControls
        view="list"
        sort="DEFAULT"
        sortOptions={[
          {
            value: "DEFAULT",
            label: "Default order",
          },
        ]}
        onViewChange={vi.fn()}
        onSortChange={vi.fn()}
      />,
    );

    expect(html).toContain("Sort by");
    expect(html).toContain("Default order");
  });

  it("provides accessible removable filter chips", () => {
    const html = renderToStaticMarkup(
      <ActiveFilterChips
        chips={[
          {
            key: "skill",
            label: "Skill: Listening",
          },
        ]}
        onRemove={vi.fn()}
        onClear={vi.fn()}
      />,
    );

    expect(html).toContain(
      'aria-label="Remove filter: Skill: Listening"',
    );

    expect(html).toContain("Clear all");
    expect(html).toContain("Active filters");
  });

  it("does not render an empty chip section", () => {
    const html = renderToStaticMarkup(
      <ActiveFilterChips
        chips={[]}
        onRemove={vi.fn()}
        onClear={vi.fn()}
      />,
    );

    expect(html).toBe("");
  });
});