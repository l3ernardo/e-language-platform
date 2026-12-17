
import {
  CONTENT_API_VERSION,
  CONTENT_EVENT_NAMESPACE,
  CONTENT_EVENT_TYPES,
  type ContentEvent,
} from "./content-events";

function isRecord(
  value: unknown
): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

export function isContentEvent(
  data: unknown
): data is ContentEvent {
  if (!isRecord(data)) {
    return false;
  }

  if (
    data.namespace !== CONTENT_EVENT_NAMESPACE ||
    data.apiVersion !== CONTENT_API_VERSION
  ) {
    return false;
  }

  if (!isRecord(data.payload)) {
    return false;
  }

  switch (data.type) {
    case CONTENT_EVENT_TYPES.BLOCK_COMPLETED:
      return data.payload.progress === 100;

    default:
      return false;
  }
}
