import { LEARNING_SESSION_HEARTBEAT_MS } from "./learning-session-policy";

type Operation = "start" | "heartbeat" | "end" | "complete";

/** One session per player mount. Best-effort close; server timeout covers lost connections. */
export function createLearningSessionClient(assignmentId: string, resourceId: string) {
  let sessionId = crypto.randomUUID();
  let closed = false;
  let started = false;
  let timer: ReturnType<typeof setInterval> | undefined;
  let pending: Promise<void> | undefined;

  async function send(operation: Operation, keepalive = false): Promise<boolean> {
    const response = await fetch("/api/student/learning-sessions", {
      method: "POST", credentials: "same-origin", cache: "no-store", redirect: "error",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ operation, assignmentId, resourceId, sessionId }), keepalive,
    });
    if (!response.ok) throw new Error("Unable to record the learning session.");
    const result = await response.json() as { success?: boolean; data?: { active?: boolean; completed?: boolean } };
    if (!result.success || typeof result.data?.active !== "boolean") throw new Error("Invalid learning session response.");
    if (operation === "complete") {
      if (result.data.completed !== true) throw new Error("Completion was not confirmed by the server.");
      return true;
    }
    return result.data.active;
  }

  async function heartbeat() {
    if (closed || document.visibilityState !== "visible" || pending) return;
    pending = (async () => {
      try {
        const active = await send("heartbeat");
        if (!active && !closed) {
          sessionId = crypto.randomUUID();
          started = false;
          started = await send("start");
        }
      } catch { /* A later heartbeat may recover; no synthetic study time is added. */ }
    })();
    try { await pending; } finally { pending = undefined; }
  }

  function close() {
    if (closed) return;
    closed = true;
    if (timer !== undefined) clearInterval(timer);
    document.removeEventListener("visibilitychange", onVisibility);
    window.removeEventListener("pagehide", close);
    if (started) void send("end", true).catch(() => undefined);
  }

  function onVisibility() {
    if (document.visibilityState === "visible") void heartbeat();
  }

  async function start() {
    started = await send("start");
    if (!started) throw new Error("Unable to start the learning session.");
    if (closed) { void send("end", true).catch(() => undefined); return; }
    timer = setInterval(() => void heartbeat(), LEARNING_SESSION_HEARTBEAT_MS);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", close);
  }

  async function complete() {
    if (closed || !started) throw new Error("The learning session is unavailable.");
    if (pending) await pending;
    if (closed || !started) throw new Error("The learning session is unavailable.");
    await send("complete");
  }

  return { start, close, complete };
}
