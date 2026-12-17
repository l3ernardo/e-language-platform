export const LEARNING_SESSION_TIMEOUT_MS = 5 * 60 * 1000;
export const LEARNING_SESSION_HEARTBEAT_MS = 60 * 1000;

export function isLearningSessionExpired(lastSeenAt: Date, now: Date): boolean {
  return now.getTime() - lastSeenAt.getTime() >= LEARNING_SESSION_TIMEOUT_MS;
}
