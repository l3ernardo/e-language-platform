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
} from "@/lib/content/content-catalog";

import {
  createEmptyContentPackFilters,
  type ContentPackCatalogFilters,
} from "@/lib/content/content-pack-catalog";

import {
  DEFAULT_CATALOG_VIEW,
  type CatalogViewMode,
} from "@/lib/content/catalog-presentation";

import type {
  EnhancedCatalogSort,
  EnhancedPackSort,
} from "@/lib/content/catalog-sorting";

import {
  createEmptyPackPedagogicalFilters,
  type PackPedagogicalFilters,
} from "@/lib/content/content-pack-pedagogy";

export type CapsuleViewState = {
  filters: CapsuleCatalogFilters;
  sort: EnhancedCatalogSort;
  page: number;
  showMoreFilters: boolean;
  view: CatalogViewMode;
};

export type PackPresentationFilters =
  Omit<ContentPackCatalogFilters, "sort"> &
  PackPedagogicalFilters & {
    sort: EnhancedPackSort;
  };

export type PackViewState = {
  filters: PackPresentationFilters;
  page: number;
  view: CatalogViewMode;
};

type CatalogViewKey =
  "discover" | "capsules";

type CatalogStateContextValue = {
  discover: CapsuleViewState;
  setDiscover: Dispatch<
    SetStateAction<CapsuleViewState>
  >;

  capsules: CapsuleViewState;
  setCapsules: Dispatch<
    SetStateAction<CapsuleViewState>
  >;

  packs: PackViewState;
  setPacks: Dispatch<
    SetStateAction<PackViewState>
  >;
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
    view: DEFAULT_CATALOG_VIEW,
  };
}

export function createPackViewState():
  PackViewState {
  return {
    filters: {
      ...createEmptyContentPackFilters(),
      ...createEmptyPackPedagogicalFilters(),
    },

    page: 1,
    view: DEFAULT_CATALOG_VIEW,
  };
}

const CatalogStateContext =
  createContext<CatalogStateContextValue | null>(
    null,
  );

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
  const context = useContext(
    CatalogStateContext,
  );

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
  const context =
    useCatalogStateContext();

  const [scopedState, setScopedState] =
    useState<CapsuleViewState>(
      () =>
        createCapsuleViewState(
          initialContentPackId,
        ),
    );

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
  const context =
    useCatalogStateContext();

  return {
    state: context.packs,
    setState: context.setPacks,
  };
}