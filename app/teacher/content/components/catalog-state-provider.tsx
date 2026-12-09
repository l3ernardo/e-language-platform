
"use client";

import {
  createContext,
  useContext,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";

import {
  createEmptyCatalogFilters,
  type CapsuleCatalogFilters,
  type CatalogSort,
} from "@/lib/content/content-catalog";

import {
  createEmptyContentPackFilters,
  type ContentPackCatalogFilters,
} from "@/lib/content/content-pack-catalog";

export type CapsuleViewState = {
  filters: CapsuleCatalogFilters;
  sort: CatalogSort;
  page: number;
  showMoreFilters: boolean;
};

export type PackViewState = {
  filters: ContentPackCatalogFilters;
  page: number;
};

type CatalogViewKey = "discover" | "capsules";

type CatalogStateContextValue = {
  discover: CapsuleViewState;
  setDiscover: Dispatch<SetStateAction<CapsuleViewState>>;

  capsules: CapsuleViewState;
  setCapsules: Dispatch<SetStateAction<CapsuleViewState>>;

  packs: PackViewState;
  setPacks: Dispatch<SetStateAction<PackViewState>>;
};

export function createCapsuleViewState(
  initialContentPackId = "",
): CapsuleViewState {
  return {
    filters: {
      ...createEmptyCatalogFilters(),
      contentPackId: initialContentPackId,
    },
    sort: "DEFAULT",
    page: 1,
    showMoreFilters: false,
  };
}

export function createPackViewState(): PackViewState {
  return {
    filters: createEmptyContentPackFilters(),
    page: 1,
  };
}

const CatalogStateContext =
  createContext<CatalogStateContextValue | null>(null);

export function CatalogStateProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [discover, setDiscover] =
    useState<CapsuleViewState>(
      () => createCapsuleViewState(),
    );

  const [capsules, setCapsules] =
    useState<CapsuleViewState>(
      () => createCapsuleViewState(),
    );

  const [packs, setPacks] =
    useState<PackViewState>(
      createPackViewState,
    );

  return (
    <CatalogStateContext.Provider
      value={{
        discover,
        setDiscover,
        capsules,
        setCapsules,
        packs,
        setPacks,
      }}
    >
      {children}
    </CatalogStateContext.Provider>
  );
}

function useCatalogStateContext() {
  const context = useContext(CatalogStateContext);

  if (!context) {
    throw new Error(
      "Catalog state must be used within CatalogStateProvider.",
    );
  }

  return context;
}

export function useCapsuleViewState(
  view: CatalogViewKey,
  initialContentPackId = "",
) {
  const context = useCatalogStateContext();

  const [scopedState, setScopedState] =
    useState<CapsuleViewState>(
      () => createCapsuleViewState(initialContentPackId),
    );

  // Pack detail pages use isolated state.
  // They must not modify the main capsule catalog.
  if (initialContentPackId) {
    return {
      state: scopedState,
      setState: setScopedState,
    };
  }

  if (view === "discover") {
    return {
      state: context.discover,
      setState: context.setDiscover,
    };
  }

  return {
    state: context.capsules,
    setState: context.setCapsules,
  };
}

export function usePackViewState() {
  const context = useCatalogStateContext();

  return {
    state: context.packs,
    setState: context.setPacks,
  };
}
