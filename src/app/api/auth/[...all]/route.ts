import { toNextJsHandler } from "better-auth/next-js";
import { getAuth } from "@/features/auth/auth";

// Resolved per request so `next build` never instantiates auth (and reads env) at import time.
export function GET(request: Request) {
  return toNextJsHandler(getAuth()).GET(request);
}

export function POST(request: Request) {
  return toNextJsHandler(getAuth()).POST(request);
}
