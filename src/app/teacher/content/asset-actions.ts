
"use server";

import {
  getSelectableManagedAssets,
} from "@/lib/content/asset-selection-service";

export async function getSelectableManagedAssetsAction() {
  return getSelectableManagedAssets();
}
