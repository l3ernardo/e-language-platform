import { describe, it, expect } from "vitest";
import { isLearningSessionExpired, LEARNING_SESSION_TIMEOUT_MS } from "@/lib/assignments/learning-session-policy";

describe("learning session timeout", () => {
  const start = new Date("2026-12-17T12:00:00Z");
  it("keeps a recent session active", () => expect(isLearningSessionExpired(start, new Date(start.getTime() + LEARNING_SESSION_TIMEOUT_MS - 1))).toBe(false));
  it("expires at the timeout boundary", () => expect(isLearningSessionExpired(start, new Date(start.getTime() + LEARNING_SESSION_TIMEOUT_MS))).toBe(true));
  it("uses last contact rather than original start", () => expect(isLearningSessionExpired(new Date(start.getTime() + 240000), new Date(start.getTime() + 300000))).toBe(false));
});
