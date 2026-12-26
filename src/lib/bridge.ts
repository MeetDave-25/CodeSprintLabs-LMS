import "server-only";
import { createHash } from "node:crypto";
import { jwtVerify, SignJWT } from "jose";

/**
 * Connection to the main website (codesprintlabs.com). LMS_SSO_SECRET must be the same in both projects.
 * The website signs a ticket that lasts a minute for every call its server makes.
 */
export async function checkWebsiteTicket(req: Request): Promise<"ok" | "not-configured" | "refused"> {
  const secret = process.env.LMS_SSO_SECRET ?? "";
  if (secret.length < 32) return "not-configured";
  const token = req.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  try {
    await jwtVerify(token, new TextEncoder().encode(secret), {
      algorithms: ["HS256"],
      issuer: "codesprintlabs.com",
      audience: "codesprintlabs-lms-api",
      maxTokenAge: 120,
      clockTolerance: 30,
    });
    return "ok";
  } catch {
    return "refused";
  }
}

// ───────────── "Set your password" links, for accounts the website created ─────────────

/** Stored instead of a bcrypt hash until the person sets a password. No password ever matches it. */
export const UNSET = "unset:";
export const needsPassword = (passwordHash: string) => passwordHash.startsWith(UNSET);
export const SETUP_DAYS = 14;

// Not the session key itself, so a setup link can never be used as a session cookie.
function setupKey() {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("SESSION_SECRET is not set");
  return createHash("sha256").update(`${secret}:setup-link`).digest();
}

const fingerprint = (passwordHash: string) => createHash("sha256").update(passwordHash).digest("base64url").slice(0, 22);

/** Tied to the current placeholder, so the link stops working once a password is set. */
export function signSetupToken(user: { id: string; passwordHash: string }, slug: string) {
  return new SignJWT({ f: fingerprint(user.passwordHash), slug })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(`${SETUP_DAYS}d`)
    .sign(setupKey());
}

export async function readSetupToken(token: string) {
  try {
    const { payload } = await jwtVerify(token, setupKey(), { algorithms: ["HS256"] });
    if (!payload.sub) return null;
    return { userId: payload.sub, slug: String(payload.slug ?? ""), matches: (hash: string) => needsPassword(hash) && fingerprint(hash) === payload.f };
  } catch {
    return null;
  }
}
