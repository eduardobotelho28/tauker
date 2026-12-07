import "server-only";
import { unstable_rethrow } from "next/navigation";
import { log } from "@/lib/log";
import { jsonError } from "./responses";

/**
 * Wraps a route handler so an unexpected error (database down, a bug) becomes the standard
 * `500 INTERNAL_ERROR` body. Only the error's name reaches the log: messages can carry data.
 */
export function withErrorHandling<Args extends unknown[]>(
  handler: (...args: Args) => Promise<Response>,
): (...args: Args) => Promise<Response> {
  return async (...args) => {
    try {
      return await handler(...args);
    } catch (error) {
      // Next signals dynamic rendering, redirects and not-found by throwing: let those through.
      unstable_rethrow(error);
      log.error("unhandled_route_error", {
        name: error instanceof Error ? error.name : typeof error,
      });
      return jsonError("INTERNAL_ERROR", 500, "Unexpected error");
    }
  };
}
