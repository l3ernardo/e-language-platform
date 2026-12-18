import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth-authorization", () => ({
  requireRole: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    $transaction: vi.fn(),
  },
}));

import { requireRole } from "@/lib/auth-authorization";
import { prisma } from "@/lib/prisma";
import { getPlatformHealth } from "@/lib/admin/platform-health";

const transaction = {
  $executeRaw: vi.fn().mockResolvedValue(0),
  $queryRaw: vi.fn().mockResolvedValue([{ "?column?": 1 }]),
};

describe("getPlatformHealth", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.CONTENT_STORAGE_PROVIDER = "local";
    process.env.CONTENT_STORAGE_LOCAL_ROOT = ".local-storage";

    vi.mocked(requireRole).mockResolvedValue({} as never);
    (prisma.$transaction as unknown as ReturnType<typeof vi.fn>)
      .mockImplementation(async (callback: (tx: typeof transaction) => unknown) =>
        callback(transaction),
      );
  });

  it("requires ADMIN and returns current core platform indicators", async () => {
    const result = await getPlatformHealth();

    expect(requireRole).toHaveBeenCalledWith("ADMIN");
    expect(result.indicators).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: "application",
          state: "healthy",
        }),
        expect.objectContaining({
          id: "database",
          state: "healthy",
          latencyMs: expect.any(Number),
        }),
        expect.objectContaining({
          id: "storage",
          state: "configured",
        }),
        expect.objectContaining({
          id: "ai",
          state: "configured",
        }),
      ]),
    );
    expect(result.indicators).toHaveLength(4);
  });

  it("returns unavailable without exposing database exception details", async () => {
    (prisma.$transaction as unknown as ReturnType<typeof vi.fn>)
      .mockRejectedValue(new Error("private database connection string"));

    const result = await getPlatformHealth();
    const database = result.indicators.find(
      (indicator) => indicator.id === "database",
    );

    expect(database?.state).toBe("unavailable");
    expect(database?.summary).not.toContain("private database");
    expect(JSON.stringify(result)).not.toContain(
      "private database connection string",
    );
  });

  it("reports missing storage configuration without exposing environment values", async () => {
    delete process.env.CONTENT_STORAGE_PROVIDER;
    process.env.AWS_SECRET_ACCESS_KEY = "never-return-this";

    const result = await getPlatformHealth();
    const storage = result.indicators.find(
      (indicator) => indicator.id === "storage",
    );

    expect(storage?.state).toBe("not_configured");
    expect(JSON.stringify(result)).not.toContain("never-return-this");

    delete process.env.AWS_SECRET_ACCESS_KEY;
  });

  it("reports invalid storage configuration as degraded", async () => {
    process.env.CONTENT_STORAGE_PROVIDER = "s3";
    delete process.env.CONTENT_STORAGE_S3_BUCKET;

    const result = await getPlatformHealth();
    const storage = result.indicators.find(
      (indicator) => indicator.id === "storage",
    );

    expect(storage?.state).toBe("degraded");
    expect(storage?.summary).not.toContain("bucket");
  });
});
