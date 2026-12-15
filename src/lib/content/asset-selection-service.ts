
import { prisma } from "@/lib/prisma";

import {
  requireTeacher,
} from "@/lib/students/require-teacher";

import {
  isDevelopmentAssetAccessEnabled,
} from "./asset-upload-policy";

import {
  MANAGED_ASSET_RESOURCE_TYPES,
} from "./asset-domain";

import type {
  AssetSelectionOption,
} from "./asset-reference-policy";

export async function getSelectableManagedAssets():
  Promise<{
    enabled: boolean;
    assets: AssetSelectionOption[];
  }> {
  const teacher = await requireTeacher();

  const enabled =
    isDevelopmentAssetAccessEnabled();

  if (!enabled) {
    return {
      enabled: false,
      assets: [],
    };
  }

  const assets =
    await prisma.managedAsset.findMany({
      where: {
        ownerType: "TEACHER",
        ownerId: teacher.id,
        status: "READY",
        storageProvider: "local",

        resourceType: {
          in: [...MANAGED_ASSET_RESOURCE_TYPES],
        },
      },

      select: {
        id: true,
        originalFilename: true,
        resourceType: true,
        contentType: true,
        sizeBytes: true,
      },

      orderBy: [
        { originalFilename: "asc" },
        { id: "asc" },
      ],
    });

  return {
    enabled: true,
    assets,
  };
}
