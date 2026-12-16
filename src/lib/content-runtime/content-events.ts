
export const CONTENT_EVENT_NAMESPACE =
  "2connect.content" as const;

export const CONTENT_API_VERSION = 1 as const;

export const CONTENT_EVENT_TYPES = {
  BLOCK_COMPLETED: "BLOCK_COMPLETED",
} as const;

export type ContentEventType =
  (typeof CONTENT_EVENT_TYPES)[keyof typeof CONTENT_EVENT_TYPES];

export type ContentEventEnvelope<
  TType extends ContentEventType,
  TPayload,
> = {
  namespace: typeof CONTENT_EVENT_NAMESPACE;
  apiVersion: typeof CONTENT_API_VERSION;
  type: TType;
  payload: TPayload;
};

export type BlockCompletedEvent = ContentEventEnvelope<
  typeof CONTENT_EVENT_TYPES.BLOCK_COMPLETED,
  {
    progress: 100;
  }
>;

export type ContentEvent = BlockCompletedEvent;
