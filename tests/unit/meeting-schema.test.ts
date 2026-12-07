import { describe, expect, it } from "vitest";

import { googleMeetUrlSchema } from "@/lib/validations/meeting.schema";

describe("googleMeetUrlSchema", () => {
  it("accepts a valid Google Meet URL", () => {
    const parsed = googleMeetUrlSchema.safeParse(
      "https://meet.google.com/abc-defg-hij",
    );

    expect(parsed.success).toBe(true);

    if (parsed.success) {
      expect(parsed.data).toBe("https://meet.google.com/abc-defg-hij");
    }
  });

  it("accepts legitimate query parameters", () => {
    const parsed = googleMeetUrlSchema.safeParse(
      "https://meet.google.com/abc-defg-hij?authuser=0",
    );

    expect(parsed.success).toBe(true);

    if (parsed.success) {
      expect(parsed.data).toContain("?authuser=0");
    }
  });

  it("trims surrounding whitespace", () => {
    const parsed = googleMeetUrlSchema.safeParse(
      "  https://meet.google.com/abc-defg-hij  ",
    );

    expect(parsed.success).toBe(true);

    if (parsed.success) {
      expect(parsed.data).toBe("https://meet.google.com/abc-defg-hij");
    }
  });

  it.each([
    ["HTTP instead of HTTPS", "http://meet.google.com/abc-defg-hij"],
    ["another domain", "https://example.com/abc-defg-hij"],
    [
      "a lookalike domain",
      "https://meet.google.com.example.com/abc-defg-hij",
    ],
    ["a nonstandard port", "https://meet.google.com:8443/abc-defg-hij"],
    [
      "embedded credentials",
      "https://user:password@meet.google.com/abc-defg-hij",
    ],
    ["a URL fragment", "https://meet.google.com/abc-defg-hij#section"],
    ["an invalid meeting code", "https://meet.google.com/abc-def-hij"],
    ["a missing meeting code", "https://meet.google.com/"],
    ["a malformed URL", "not-a-url"],
    ["an empty string", ""],
  ])("rejects %s", (_description, value) => {
    expect(googleMeetUrlSchema.safeParse(value).success).toBe(false);
  });
});