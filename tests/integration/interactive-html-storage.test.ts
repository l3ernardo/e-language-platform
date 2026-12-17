import { createHash, randomUUID } from "node:crypto";
import { mkdtemp, rm, readFile, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { config } from "dotenv";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import { createContentTestDatabase } from "../helpers/content-test-database";
import { createAssetStorageKey } from "@/lib/content/asset-domain";
import { MAX_TEACHER_ASSETS, MAX_TEACHER_STORAGE_BYTES, MAX_INTERACTIVE_HTML_UPLOAD_BYTES } from "@/lib/content/asset-upload-policy";
import { LocalStorageProvider } from "@/lib/storage/local-storage-provider";

config({ path: ".env.test.local", override: false });

const context = vi.hoisted(() => ({
  database: null as PrismaClient | null,
  root: "",
  teacherId: "",
  role: "TEACHER" as "TEACHER" | "STUDENT" | null,
  storageFailure: false,
}));

vi.mock("@/lib/prisma", () => ({
  get prisma() { return context.database; },
}));
vi.mock("@/lib/auth-authorization", () => ({
  getCurrentUser: async () => context.role === null ? null : ({ id: context.teacherId, role: context.role }),
}));
vi.mock("@/lib/storage/storage-factory", () => ({
  createConfiguredStorageProvider: () => {
    const provider = new LocalStorageProvider(context.root);
    if (context.storageFailure) {
      provider.putObject = async () => { throw new Error("Injected storage failure"); };
    }
    return provider;
  },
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

const smallHtml = Buffer.from("<!DOCTYPE html><html></html>");

function postAsset(overrides: Record<string, string | null | undefined> = {}, bytes: Uint8Array = smallHtml) {
  const headers = new Headers({
    origin: "http://localhost:3000",
    "x-asset-filename": "lesson.html",
    "content-type": "text/html",
    "content-length": String(bytes.length),
  });
  for (const [name, value] of Object.entries(overrides)) {
    if (value === null) headers.delete(name);
    else if (value !== undefined) headers.set(name, value);
  }
  return POST(new Request(endpoint, {
    method: "POST",
    headers,
    body: Uint8Array.from(bytes),
  }));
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

  it.each([
    { label: "cross-origin", headers: { origin: "https://example.invalid" }, status: 403, code: "FORBIDDEN" },
    { label: "missing origin", headers: { origin: null }, status: 403, code: "FORBIDDEN" },
    { label: "unsafe filename", headers: { "x-asset-filename": "../lesson.html" }, status: 400, code: "INVALID_INPUT" },
    { label: "malformed filename encoding", headers: { "x-asset-filename": "%ZZ" }, status: 400, code: "INVALID_INPUT" },
    { label: "MIME mismatch", headers: { "content-type": "application/pdf" }, status: 400, code: "INVALID_INPUT" },
    { label: "inconsistent length", headers: { "content-length": "1" }, status: 400, code: "INVALID_INPUT" },
    { label: "oversized declared length", headers: { "content-length": String(MAX_INTERACTIVE_HTML_UPLOAD_BYTES + 1) }, status: 413, code: "LIMIT_EXCEEDED" },
  ])("rejects $label without creating asset metadata", async ({ headers, status, code }) => {
    const db = context.database!;
    const before = await db.managedAsset.count({ where: { ownerId: teacherA } });
    await expectAssetError(await postAsset(headers), status, code);
    expect(await db.managedAsset.count({ where: { ownerId: teacherA } })).toBe(before);
  });

  it.each(["STUDENT", null] as const)("rejects upload for identity role %s", async (role) => {
    const db = context.database!;
    const before = await db.managedAsset.count({ where: { ownerId: teacherA } });
    context.role = role;
    try {
      await expectAssetError(await postAsset(), 403, "FORBIDDEN");
    } finally {
      context.role = "TEACHER";
    }
    expect(await db.managedAsset.count({ where: { ownerId: teacherA } })).toBe(before);
  });

  it("rejects invalid UTF-8 after a valid header without creating metadata", async () => {
    const db = context.database!;
    const before = await db.managedAsset.count({ where: { ownerId: teacherA } });
    const bytes = Buffer.concat([smallHtml, Buffer.alloc(128, 32), Buffer.from([0xff])]);
    await expectAssetError(await postAsset({}, bytes), 400, "INVALID_INPUT");
    expect(await db.managedAsset.count({ where: { ownerId: teacherA } })).toBe(before);
  });

  it("marks a failed storage write FAILED and never exposes its contents", async () => {
    context.storageFailure = true;
    try {
      await expectAssetError(await postAsset({ "x-asset-filename": "failed-write.html" }), 500, "INTERNAL_ERROR");
    } finally {
      context.storageFailure = false;
    }
    const asset = await context.database!.managedAsset.findFirstOrThrow({
      where: { ownerId: teacherA, originalFilename: "failed-write.html" },
    });
    expect(asset.status).toBe("FAILED");
    await expectAssetError(await getAsset(asset.id), 404, "NOT_FOUND");
  });

  it.each(["count", "bytes"] as const)("enforces the teacher %s quota", async (quota) => {
    const db = context.database!;
    const count = quota === "count" ? MAX_TEACHER_ASSETS : 5;
    const sizeBytes = quota === "count" ? 1 : MAX_TEACHER_STORAGE_BYTES / count;
    const ids = Array.from({ length: count }, () => randomUUID());
    await db.managedAsset.createMany({
      data: ids.map((id) => ({
        id,
        ownerType: "TEACHER" as const,
        ownerId: teacherB,
        authorId: teacherB,
        storageProvider: "local",
        storageKey: createAssetStorageKey(id),
        originalFilename: "quota.html",
        resourceType: "INTERACTIVE_HTML" as const,
        contentType: "text/html",
        sizeBytes,
        checksumSha256: "a".repeat(64),
        status: "PENDING" as const,
      })),
    });
    context.teacherId = teacherB;
    try {
      const before = await db.managedAsset.count({ where: { ownerId: teacherB } });
      await expectAssetError(await postAsset(), 413, "LIMIT_EXCEEDED");
      expect(await db.managedAsset.count({ where: { ownerId: teacherB } })).toBe(before);
    } finally {
      context.teacherId = teacherA;
      await db.managedAsset.deleteMany({ where: { id: { in: ids }, ownerId: teacherB } });
    }
  });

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
