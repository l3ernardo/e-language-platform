
import { describe, expect, it } from "vitest";

import {
  CONTENT_API_VERSION,
  CONTENT_EVENT_NAMESPACE,
  CONTENT_EVENT_TYPES,
  type BlockCompletedEvent,
} from "./content-events";

import { isContentEvent } from "./content-event-validator";

const validEvent: BlockCompletedEvent = {
  namespace: CONTENT_EVENT_NAMESPACE,
  apiVersion: CONTENT_API_VERSION,
  type: CONTENT_EVENT_TYPES.BLOCK_COMPLETED,
  payload: {
    progress: 100,
  },
};

describe("isContentEvent", () => {
  describe("valid events", () => {
    it("accepts a valid BLOCK_COMPLETED event", () => {
      expect(isContentEvent(validEvent)).toBe(true);
    });
  });

  describe("invalid message structure", () => {
    it.each([
      null,
      undefined,
      true,
      false,
      123,
      "BLOCK_COMPLETED",
      [],
      {},
    ])("rejects invalid message: %j", (input) => {
      expect(isContentEvent(input)).toBe(false);
    });
  });

  describe("event envelope validation", () => {
    it("rejects an invalid namespace", () => {
      expect(
        isContentEvent({
          ...validEvent,
          namespace: "external.content",
        })
      ).toBe(false);
    });

    it("rejects an unsupported API version", () => {
      expect(
        isContentEvent({
          ...validEvent,
          apiVersion: 2,
        })
      ).toBe(false);
    });

    it("rejects a string API version", () => {
      expect(
        isContentEvent({
          ...validEvent,
          apiVersion: "1",
        })
      ).toBe(false);
    });

    it("rejects an unsupported event type", () => {
      expect(
        isContentEvent({
          ...validEvent,
          type: "UNKNOWN_EVENT",
        })
      ).toBe(false);
    });

    it("rejects a missing namespace", () => {
      expect(
        isContentEvent({
          apiVersion: CONTENT_API_VERSION,
          type: CONTENT_EVENT_TYPES.BLOCK_COMPLETED,
          payload: { progress: 100 },
        })
      ).toBe(false);
    });

    it("rejects a missing payload", () => {
      expect(
        isContentEvent({
          namespace: CONTENT_EVENT_NAMESPACE,
          apiVersion: CONTENT_API_VERSION,
          type: CONTENT_EVENT_TYPES.BLOCK_COMPLETED,
        })
      ).toBe(false);
    });
  });

  describe("BLOCK_COMPLETED payload validation", () => {
    it.each([
      null,
      undefined,
      [],
      "completed",
      100,
      {},
    ])("rejects an invalid payload: %j", (payload) => {
      expect(
        isContentEvent({
          ...validEvent,
          payload,
        })
      ).toBe(false);
    });

    it.each([
      0,
      25,
      50,
      75,
      99,
      101,
      -1,
      "100",
      null,
      undefined,
      NaN,
      Infinity,
      true,
    ])("rejects invalid progress: %s", (progress) => {
      expect(
        isContentEvent({
          ...validEvent,
          payload: { progress },
        })
      ).toBe(false);
    });
  });
});
