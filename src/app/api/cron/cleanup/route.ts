import { createHash, timingSafeEqual } from "node:crypto";
import { runCleanup } from "@/features/maintenance/cleanup.service";
import { getEnv } from "@/lib/env";
import { jsonError, jsonOk } from "@/lib/http/responses";
import { withErrorHandling } from "@/lib/http/with-error-handling";

function sha256(text: string): Buffer {
  return createHash("sha256").update(text).digest();
}

/** Constant-time check of `Authorization: Bearer <CRON_SECRET>`. */
function isAuthorized(request: Request): boolean {
  const header = request.headers.get("authorization") ?? "";
  // Hashing gives equal-length buffers, which timingSafeEqual requires.
  return timingSafeEqual(sha256(header), sha256(`Bearer ${getEnv().CRON_SECRET}`));
}

async function handle(request: Request): Promise<Response> {
  if (!isAuthorized(request)) return jsonError("UNAUTHORIZED", 401, "Invalid cron secret");
  return jsonOk(await runCleanup(new Date()));
}

// Vercel Cron calls with GET; POST is for manual or external schedulers.
export const GET = withErrorHandling(handle);
export const POST = withErrorHandling(handle);
