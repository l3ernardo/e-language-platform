import { createHash, randomUUID } from "node:crypto";
import { mkdtemp, rm, readFile, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { config } from "dotenv";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import { createContentTestDatabase } from "../helpers/content-test-database";
import { createAssetStorageKey } from "@/lib/content/asset-domain";
import { LocalStorageProvider } from "@/lib/storage/local-storage-provider";

config({ path: ".env.test.local", override: false });

const context = vi.hoisted(() => ({
  database: null as PrismaClient | null,
  root: "",
  teacherId: "",
  role: "TEACHER" as "TEACHER" | "STUDENT" | null,
}));

vi.mock("@/lib/prisma", () => ({
  get prisma() { return context.database; },
}));
vi.mock("@/lib/auth-authorization", () => ({
  getCurrentUser: async () => context.role === null ? null : ({ id: context.teacherId, role: context.role }),
}));
vi.mock("@/lib/storage/storage-factory", () => ({
  createConfiguredStorageProvider: () => new LocalStorageProvider(context.root),
}));
vi.mock("@/lib/content/asset-upload-policy", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/content/asset-upload-policy")>();
  return { ...actual, assertDevelopmentAssetAccess: () => undefined };
});

import { uploadManagedAsset, retrieveManagedAsset } from "@/lib/content/managed-asset-service";
import { POST } from "@/app/api/teacher/content/assets/route";
import { GET } from "@/app/api/teacher/content/assets/[assetId]/route";

const runId = randomUUID();
const teacherA = `html-storage-a-${runId}`;
const teacherB = `html-storage-b-${runId}`;
const enabled = process.env.RUN_CONTENT_DB_TESTS === "true";
const endpoint = "http://localhost:3000/api/teacher/content/assets";

function getAsset(assetId: string) {
  return GET(new Request(`${endpoint}/${assetId}`), {
    params: Promise.resolve({ assetId }),
  });
}

async function expectAssetError(response: Response, status: number, code: string) {
  expect(response.status).toBe(status);
  expect(response.headers.get("content-type")).toContain("application/json");
  expect(response.headers.get("cache-control")).toBe("private, no-store");
  expect(response.headers.get("x-content-type-options")).toBe("nosniff");
  expect(response.headers.get("content-disposition")).toBeNull();
  expect(await response.json()).toEqual({
    success: false,
    code,
    message: expect.any(String),
  });
}

function fixture() {
  return Buffer.from(
    '<!DOCTYPE html><html><head><meta charset="utf-8"></head><body>' +
    '<script>const greeting = "Olá 🌍";</script><!--' +
    "A".repeat(19 * 1024 * 1024) + '--></body></html>',
  );
}

describe.skipIf(!enabled)("Interactive HTML managed storage (PostgreSQL + filesystem)", () => {
  beforeAll(async () => {
    context.root = await mkdtemp(path.join(os.tmpdir(), "2connect-html-test-"));
    context.database = createContentTestDatabase();
    await context.database.$connect();
    await context.database.user.createMany({
      data: [teacherA, teacherB].map((id) => ({
        id, name: "HTML storage test teacher", email: `${id}@example.invalid`, role: "TEACHER" as const,
      })),
    });
    context.teacherId = teacherA;
  });

  afterAll(async () => {
    try {
      if (context.database) {
        await context.database.managedAsset.deleteMany({ where: { ownerId: { in: [teacherA, teacherB] } } });
        await context.database.user.deleteMany({ where: { id: { in: [teacherA, teacherB] } } });
      }
    } finally {
      try { await context.database?.$disconnect(); }
      finally { if (context.root) await rm(context.root, { recursive: true, force: true }); }
    }
  });

  it("persists a large HTML upload through POST and retrieves identical bytes through GET", async () => {
    const bytes = fixture();
    const checksum = createHash("sha256").update(bytes).digest("hex");
    const response = await POST(new Request(endpoint, {
      method: "POST",
      headers: { origin: "http://localhost:3000", "x-asset-filename": "lesson.html", "content-type": "text/html", "content-length": String(bytes.length) },
      body: new Uint8Array(bytes),
    }));
    expect(response.status).toBe(201);
    const { data: asset } = await response.json();
    expect(asset).toMatchObject({ resourceType: "INTERACTIVE_HTML", status: "READY", sizeBytes: bytes.length, contentType: "text/html" });
    const stored = await context.database!.managedAsset.findUniqueOrThrow({ where: { id: asset.id } });
    expect(stored).toMatchObject({ ownerId: teacherA, checksumSha256: checksum, storageProvider: "local" });
    const diskBytes = await readFile(path.join(context.root, ...stored.storageKey.split("/"), "object.bin"));
    expect(createHash("sha256").update(diskBytes).digest("hex")).toBe(checksum);
    const result = await GET(new Request(`${endpoint}/${asset.id}`), { params: Promise.resolve({ assetId: asset.id }) });
    expect(result.status).toBe(200);
    expect(result.headers.get("content-type")).toBe("application/octet-stream");
    expect(result.headers.get("content-disposition")).toContain("attachment;");
    expect(result.headers.get("cache-control")).toBe("private, no-store");
    expect(result.headers.get("x-content-type-options")).toBe("nosniff");
    expect(result.headers.get("content-security-policy")).toBe("default-src 'none'; sandbox");
    expect(result.headers.get("cross-origin-resource-policy")).toBe("same-origin");
    expect(result.headers.get("x-frame-options")).toBe("DENY");
    expect(result.headers.get("content-length")).toBe(String(bytes.length));
    expect(createHash("sha256").update(Buffer.from(await result.arrayBuffer())).digest("hex")).toBe(checksum);
  }, 30000);

  it("rejects retrieval by a different teacher", async () => {
    const asset = await uploadManagedAsset("owner.html", "text/html", Buffer.from("<!DOCTYPE html><html></html>"));
    context.teacherId = teacherB;
    try {
      await expect(retrieveManagedAsset(asset.id)).rejects.toMatchObject({ code: "NOT_FOUND" });
      const response = await getAsset(asset.id);
      await expectAssetError(response, 404, "NOT_FOUND");
    } finally { context.teacherId = teacherA; }
  });

  it.each(["STUDENT", null] as const)("rejects retrieval for identity role %s", async (role) => {
    const asset = await uploadManagedAsset("restricted.html", "text/html", Buffer.from("<!DOCTYPE html><html></html>"));
    context.role = role;
    try {
      await expectAssetError(await getAsset(asset.id), 403, "FORBIDDEN");
    } finally {
      context.role = "TEACHER";
    }
  });

  it.each(["PENDING", "FAILED", "DELETING", "DELETED"] as const)(
    "does not retrieve a %s asset",
    async (status) => {
      // Seed metadata directly: test the retrieval boundary independently of lifecycle transitions.
      const id = randomUUID();
      await context.database!.managedAsset.create({
        data: {
          id,
          ownerType: "TEACHER",
          ownerId: teacherA,
          authorId: teacherA,
          storageProvider: "local",
          storageKey: createAssetStorageKey(id),
          originalFilename: "unavailable.html",
          resourceType: "INTERACTIVE_HTML",
          contentType: "text/html",
          sizeBytes: 1,
          checksumSha256: "a".repeat(64),
          status,
        },
      });
      await expectAssetError(await getAsset(id), 404, "NOT_FOUND");
    },
  );

  it.each(["invalid-id", randomUUID()])("rejects an invalid or missing asset %s", async (id) => {
    await expectAssetError(await getAsset(id), 404, "NOT_FOUND");
  });

  it("rejects a stored object modified without changing its length", async () => {
    const bytes = Buffer.from("<!DOCTYPE html><html>Original</html>");
    const asset = await uploadManagedAsset("integrity.html", "text/html", bytes);
    const stored = await context.database!.managedAsset.findUniqueOrThrow({ where: { id: asset.id } });
    const modified = Buffer.from(bytes);
    modified[modified.length - 8] ^= 1;
    await writeFile(path.join(context.root, ...stored.storageKey.split("/"), "object.bin"), modified);
    await expect(retrieveManagedAsset(asset.id)).rejects.toMatchObject({ code: "ASSET_NOT_READY" });
    await expectAssetError(await getAsset(asset.id), 409, "ASSET_NOT_READY");
  });
});
