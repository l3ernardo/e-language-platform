
import type {
  LibraryCatalogItem,
} from "./content-catalog";

import type {
  SearchableContentPack,
} from "./content-pack-catalog";

import {
  getMetadataTermKey,
} from "./content-metadata";

export type EnhancedCatalogSort =
  | "DEFAULT"
  | "TITLE_ASC"
  | "TITLE_DESC"
  | "RECENTLY_UPDATED"
  | "DURATION_ASC"
  | "DURATION_DESC"
  | "RELEVANCE";

export type EnhancedPackSort =
  | "DEFAULT"
  | "TITLE_ASC"
  | "TITLE_DESC"
  | "CAPSULE_COUNT_DESC"
  | "CAPSULE_COUNT_ASC"
  | "RECENTLY_UPDATED"
  | "RELEVANCE";

type OptionalTimestamp = {
  updatedAt?: string | Date | null;
};

type SearchableItem = {
  title: string;
  description?: string | null;
};

export function getTextMatchPriority(
  item: SearchableItem,
  search: string,
): number {
  const query = getMetadataTermKey(search);

  if (!query) {
    return 0;
  }

  const title = getMetadataTermKey(
    item.title,
  );

  const description = getMetadataTermKey(
    item.description ?? "",
  );

  if (title === query) {
    return 4;
  }

  if (title.startsWith(query)) {
    return 3;
  }

  if (title.includes(query)) {
    return 2;
  }

  if (description.includes(query)) {
    return 1;
  }

  return 0;
}

function getLibraryMatchPriority(
  entry: LibraryCatalogItem,
  search: string,
): number {
  const directPriority = getTextMatchPriority(
    entry.item,
    search,
  );

  if (directPriority > 0) {
    return directPriority;
  }

  if (entry.kind !== "capsule") {
    return 0;
  }

  const query = getMetadataTermKey(search);

  if (!query) {
    return 0;
  }

  const metadata = entry.item.metadata;

  const searchableMetadata =
    getMetadataTermKey(
      [
        ...metadata.learningObjectives,
        ...metadata.keywords,
        ...metadata.topics,
        ...metadata.skills,
        ...metadata.audiences,
        ...metadata.proficiency.flatMap(
          (reference) => [
            reference.framework,
            reference.level,
          ],
        ),
        metadata.languageCode ?? "",
        ...entry.item.contentPackTitles,
      ].join(" "),
    );

  return searchableMetadata.includes(query)
    ? 1
    : 0;
}

function getDuration(
  entry: LibraryCatalogItem,
): number | null {
  if (entry.kind !== "capsule") {
    return null;
  }

  const duration =
    entry.item.metadata.estimatedDurationMinutes;

  return typeof duration === "number" &&
    Number.isFinite(duration) &&
    duration >= 0
    ? duration
    : null;
}

function getTimestamp(
  value: OptionalTimestamp,
): number | null {
  if (!value.updatedAt) {
    return null;
  }

  const timestamp =
    value.updatedAt instanceof Date
      ? value.updatedAt.getTime()
      : Date.parse(value.updatedAt);

  return Number.isFinite(timestamp)
    ? timestamp
    : null;
}

function compareOptionalNumbers(
  a: number | null,
  b: number | null,
  direction: 1 | -1,
): number {
  if (a === null && b === null) {
    return 0;
  }

  if (a === null) {
    return 1;
  }

  if (b === null) {
    return -1;
  }

  return direction * (a - b);
}

function compareIdentity(
  a: {
    title: string;
    id: string;
  },
  b: {
    title: string;
    id: string;
  },
): number {
  return (
    a.title.localeCompare(b.title) ||
    a.id.localeCompare(b.id)
  );
}

export function sortLibraryPresentation(
  items: readonly LibraryCatalogItem[],
  sort: EnhancedCatalogSort,
  search = "",
): LibraryCatalogItem[] {
  const result = [...items];

  if (
    sort === "DEFAULT" ||
    (
      sort === "RELEVANCE" &&
      !search.trim()
    )
  ) {
    return result;
  }

  if (sort === "RECENTLY_UPDATED") {
    const hasTimestamps = result.some(
      (entry) =>
        getTimestamp(
          entry.item as OptionalTimestamp,
        ) !== null,
    );

    // Preserve the existing query order when
    // explicit timestamps are unavailable.
    if (!hasTimestamps) {
      return result;
    }
  }

  return result.sort((a, b) => {
    let comparison = 0;

    switch (sort) {
      case "TITLE_ASC":
        comparison =
          a.item.title.localeCompare(
            b.item.title,
          );
        break;

      case "TITLE_DESC":
        comparison =
          b.item.title.localeCompare(
            a.item.title,
          );
        break;

      case "DURATION_ASC":
        comparison =
          compareOptionalNumbers(
            getDuration(a),
            getDuration(b),
            1,
          );
        break;

      case "DURATION_DESC":
        comparison =
          compareOptionalNumbers(
            getDuration(a),
            getDuration(b),
            -1,
          );
        break;

      case "RECENTLY_UPDATED":
        comparison =
          compareOptionalNumbers(
            getTimestamp(
              a.item as OptionalTimestamp,
            ),
            getTimestamp(
              b.item as OptionalTimestamp,
            ),
            -1,
          );
        break;

      case "RELEVANCE":
        comparison =
          getLibraryMatchPriority(b, search) -
          getLibraryMatchPriority(a, search);
        break;
    }

    return (
      comparison ||
      compareIdentity(a.item, b.item) ||
      a.kind.localeCompare(b.kind)
    );
  });
}

export function sortPackPresentation<
  T extends SearchableContentPack,
>(
  packs: readonly T[],
  sort: EnhancedPackSort,
  search = "",
): T[] {
  const result = [...packs];

  if (
    sort === "DEFAULT" ||
    (
      sort === "RELEVANCE" &&
      !search.trim()
    )
  ) {
    return result;
  }

  if (
    sort === "RECENTLY_UPDATED" &&
    !result.some(
      (pack) =>
        getTimestamp(
          pack as OptionalTimestamp,
        ) !== null,
    )
  ) {
    return result;
  }

  return result.sort((a, b) => {
    let comparison = 0;

    switch (sort) {
      case "TITLE_ASC":
        comparison =
          a.title.localeCompare(b.title);
        break;

      case "TITLE_DESC":
        comparison =
          b.title.localeCompare(a.title);
        break;

      case "CAPSULE_COUNT_ASC":
        comparison =
          a.totalCapsules - b.totalCapsules;
        break;

      case "CAPSULE_COUNT_DESC":
        comparison =
          b.totalCapsules - a.totalCapsules;
        break;

      case "RECENTLY_UPDATED":
        comparison =
          compareOptionalNumbers(
            getTimestamp(
              a as OptionalTimestamp,
            ),
            getTimestamp(
              b as OptionalTimestamp,
            ),
            -1,
          );
        break;

      case "RELEVANCE":
        comparison =
          getTextMatchPriority(b, search) -
          getTextMatchPriority(a, search);
        break;
    }

    return (
      comparison ||
      compareIdentity(a, b)
    );
  });
}
