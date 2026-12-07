
import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

const mocks = vi.hoisted(() => ({
  getCurrentUser: vi.fn(),
  assertDevelopmentAssetAccess: vi.fn(),
}));

vi.mock(
  "@/lib/auth-authorization",
  () => ({
    getCurrentUser: mocks.getCurrentUser,
  }),
);

vi.mock(
  "@/lib/content/asset-upload-policy",
  () => ({
    assertDevelopmentAssetAccess:
      mocks.assertDevelopmentAssetAccess,
  }),
);

import {
  authorizeAssetRequest,
  assertSameOrigin,
  assetJson,
  assetErrorResponse,
} from "@/lib/content/asset-http";

import {
  ContentServiceError,
} from "@/lib/content/content-service-errors";

beforeEach(() => {
  vi.resetAllMocks();

  mocks.assertDevelopmentAssetAccess
    .mockReturnValue(undefined);
});

describe("Asset HTTP authorization", () => {
  it("allows an authorized teacher", async () => {
    mocks.getCurrentUser.mockResolvedValue({
      id: "teacher-001",
      role: "TEACHER",
    });

    await expect(
      authorizeAssetRequest(),
    ).resolves.toBeUndefined();

    expect(
      mocks.assertDevelopmentAssetAccess,
    ).toHaveBeenCalledOnce();
  });

  it("rejects unauthenticated requests", async () => {
    mocks.getCurrentUser.mockResolvedValue(null);

    await expect(
      authorizeAssetRequest(),
    ).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
  });

  it.each([
    "STUDENT",
    "ADMIN",
    "UNKNOWN",
  ])(
    "rejects unauthorized role %s",
    async (role) => {
      mocks.getCurrentUser.mockResolvedValue({
        id: "user-001",
        role,
      });

      await expect(
        authorizeAssetRequest(),
      ).rejects.toMatchObject({
        code: "FORBIDDEN",
      });

      expect(
        mocks.assertDevelopmentAssetAccess,
      ).not.toHaveBeenCalled();
    },
  );

  it("rejects access when development assets are disabled", async () => {
    mocks.getCurrentUser.mockResolvedValue({
      id: "teacher-001",
      role: "TEACHER",
    });

    mocks.assertDevelopmentAssetAccess
      .mockImplementation(() => {
        throw new ContentServiceError(
          "FORBIDDEN",
          "Asset access is disabled.",
        );
      });

    await expect(
      authorizeAssetRequest(),
    ).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
  });
});

describe("Asset mutation origin protection", () => {
  const endpoint =
    "http://localhost:3001/api/teacher/content/assets";

  it("accepts a same-origin mutation", () => {
    const request = new Request(endpoint, {
      method: "POST",

      headers: {
        origin: "http://localhost:3001",
      },
    });

    expect(() =>
      assertSameOrigin(request),
    ).not.toThrow();
  });

  it("rejects a missing origin", () => {
    const request = new Request(endpoint, {
      method: "POST",
    });

    expect(() =>
      assertSameOrigin(request),
    ).toThrow();
  });

  it.each([
    "https://example.invalid",
    "http://localhost:3000",
    "https://localhost:3001",
    "null",
  ])(
    "rejects unexpected origin %s",
    (origin) => {
      const request = new Request(endpoint, {
        method: "DELETE",

        headers: {
          origin,
        },
      });

      expect(() =>
        assertSameOrigin(request),
      ).toThrow();
    },
  );
});

describe("Private asset API responses", () => {
  it("prevents shared response caching", () => {
    const response = assetJson({
      success: true,
    });

    expect(
      response.headers.get("Cache-Control"),
    ).toBe("private, no-store");
  });

  it("prevents MIME type sniffing", () => {
    const response = assetJson({
      success: true,
    });

    expect(
      response.headers.get(
        "X-Content-Type-Options",
      ),
    ).toBe("nosniff");
  });

  it("returns the requested success status", () => {
    expect(
      assetJson(
        { success: true },
        201,
      ).status,
    ).toBe(201);
  });

  it.each([
    ["FORBIDDEN", 403],
    ["NOT_FOUND", 404],
    ["LIMIT_EXCEEDED", 413],
    ["CONFLICT", 409],
    ["INVALID_STATUS", 409],
    ["ASSET_NOT_READY", 409],
    ["INVALID_INPUT", 400],
    ["INTERNAL_ERROR", 500],
  ] as const)(
    "maps %s to HTTP %s",
    (code, status) => {
      const response =
        assetErrorResponse(
          new ContentServiceError(
            code,
            "Test failure.",
          ),
        );

      expect(response.status)
        .toBe(status);

      expect(
        response.headers.get(
          "Cache-Control",
        ),
      ).toBe("private, no-store");
    },
  );

  it("does not expose unexpected internal errors", async () => {
    const response = assetErrorResponse(
      new Error(
        "Private database configuration",
      ),
    );

    expect(response.status).toBe(500);

    const body = await response.json();

    expect(body).toEqual({
      success: false,

      code: "INTERNAL_ERROR",

      message:
        "Unable to complete the asset operation.",
    });

    expect(JSON.stringify(body))
      .not.toContain(
        "Private database configuration",
      );
  });
});
