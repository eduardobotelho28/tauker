export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  const { getEnv, shouldSkipEnvValidation } = await import("@/lib/env");
  if (shouldSkipEnvValidation(process.env)) return;
  getEnv();
}
