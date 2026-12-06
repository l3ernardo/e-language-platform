
import { describe, expect, it } from "vitest";

import {
  getAccountStatus,
} from "@/lib/admin/account-status";

describe("Account lifecycle status", () => {
  const now = new Date("2026-12-06T12:00:00Z");

  it("classifies an account with credentials as active", () => {
    expect(
      getAccountStatus(
        {
          banned: false,
          banExpires: null,
          accounts: [{ id: "credential-1" }],
        },
        now,
      ),
    ).toBe("ACTIVE");
  });

  it("classifies an account without credentials as pending", () => {
    expect(
      getAccountStatus(
        {
          banned: false,
          banExpires: null,
          accounts: [],
        },
        now,
      ),
    ).toBe("PENDING_ACTIVATION");
  });

  it("prioritizes indefinite suspension", () => {
    expect(
      getAccountStatus(
        {
          banned: true,
          banExpires: null,
          accounts: [{ id: "credential-1" }],
        },
        now,
      ),
    ).toBe("SUSPENDED");
  });

  it("recognizes temporary suspension", () => {
    expect(
      getAccountStatus(
        {
          banned: true,
          banExpires: new Date("2026-12-07T12:00:00Z"),
          accounts: [],
        },
        now,
      ),
    ).toBe("SUSPENDED");
  });

  it("recognizes expired suspension", () => {
    expect(
      getAccountStatus(
        {
          banned: true,
          banExpires: new Date("2026-12-05T12:00:00Z"),
          accounts: [{ id: "credential-1" }],
        },
        now,
      ),
    ).toBe("ACTIVE");
  });

  it("recognizes nullable suspension fields", () => {
    expect(
      getAccountStatus(
        {
          banned: null,
          banExpires: null,
          accounts: [],
        },
        now,
      ),
    ).toBe("PENDING_ACTIVATION");
  });
});
