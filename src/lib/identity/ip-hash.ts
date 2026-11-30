import { createHash } from "node:crypto";

// IPs are personal data: only this salted hash is ever stored.
export function hashIp(ip: string, salt: string): string {
  return createHash("sha256")
    .update(ip + salt)
    .digest("hex");
}
