
import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/lib/auth";

const handlers = toNextJsHandler(auth);

function isAdminEndpoint(request: Request): boolean {
  const pathname = new URL(request.url).pathname;
  const decoded = decodeURIComponent(pathname);

  return decoded
    .split("/")
    .some((segment) => segment.toLowerCase() === "admin");
}

export async function GET(request: Request) {
  if (isAdminEndpoint(request)) {
    return new Response("Forbidden", { status: 403 });
  }

  return handlers.GET(request);
}

export async function POST(request: Request) {
  if (isAdminEndpoint(request)) {
    return new Response("Forbidden", { status: 403 });
  }

  return handlers.POST(request);
}
