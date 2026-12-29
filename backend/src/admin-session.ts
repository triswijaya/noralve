import { createHash, randomBytes } from "node:crypto";
import { hash, verify } from "argon2";
import { and, eq, gt, lte } from "drizzle-orm";
import { Router, type CookieOptions, type RequestHandler } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import type { Database } from "./db/client.js";
import { adminUsers, sessions } from "./db/schema.js";
import { ApiError } from "./errors.js";
import { parse } from "./validation.js";

const COOKIE = "noralve_admin";
const SESSION_MS = 8 * 60 * 60 * 1000;

export type Admin = { id: number; email: string; role: "owner" | "staff" };

const email = z.string().trim().toLowerCase().pipe(z.email().max(200));
const loginSchema = z.strictObject({ email, password: z.string().min(1).max(200) });

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

function readToken(cookies = "") {
  const token = cookies
    .split("; ")
    .find((c) => c.startsWith(COOKIE + "="))
    ?.slice(COOKIE.length + 1);
  return token ? hashToken(token) : null;
}

/** Creates an admin with a random password, or gives an existing one a new password. */
export async function saveAdmin(db: Database, address: string, role: Admin["role"]) {
  const password = randomBytes(15).toString("base64url");
  const passwordHash = await hash(password);
  await db.transaction(async (tx) => {
    const [admin] = await tx
      .insert(adminUsers)
      .values({ email: parse(email, address), passwordHash, role })
      .onConflictDoUpdate({ target: adminUsers.email, set: { passwordHash, role } })
      .returning({ id: adminUsers.id });
    await tx.delete(sessions).where(eq(sessions.adminUserId, admin!.id));
  });
  return password;
}

/** Lets the request through when the visitor is logged in, and has the role if one is given. */
export function requireAdmin(db: Database, role?: Admin["role"]): RequestHandler {
  return async (req, res, next) => {
    const tokenHash = readToken(req.get("Cookie"));
    const [admin] = tokenHash
      ? await db
          .select({ id: adminUsers.id, email: adminUsers.email, role: adminUsers.role })
          .from(sessions)
          .innerJoin(adminUsers, eq(adminUsers.id, sessions.adminUserId))
          .where(and(eq(sessions.tokenHash, tokenHash), gt(sessions.expiresAt, new Date())))
      : [];
    if (!admin) throw new ApiError(401, "UNAUTHENTICATED", "Please log in");
    if (role && admin.role !== role)
      throw new ApiError(403, "FORBIDDEN", "Your account is not allowed to do this");
    res.locals.admin = admin;
    next();
  };
}

export function sessionRoutes(db: Database, secureCookie: boolean) {
  const router = Router();
  const cookie: CookieOptions = {
    httpOnly: true,
    sameSite: "strict",
    secure: secureCookie,
    path: "/",
  };
  // Checked when the email is unknown, so that answer takes as long as a wrong password.
  const unknownUser = hash(randomBytes(15));

  // Only failed logins count.
  const loginLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    skipSuccessfulRequests: true,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    handler: (_req, _res, next) =>
      next(new ApiError(429, "RATE_LIMITED", "Too many attempts, please try again in 15 minutes")),
  });

  router.post("/", loginLimit, async (req, res) => {
    const login = parse(loginSchema, req.body);
    const [admin] = await db.select().from(adminUsers).where(eq(adminUsers.email, login.email));
    const correct = await verify(admin?.passwordHash ?? (await unknownUser), login.password);
    if (!admin || !correct)
      throw new ApiError(401, "INVALID_LOGIN", "The email or password is not correct");

    const now = Date.now();
    const token = randomBytes(32).toString("base64url");
    await db.delete(sessions).where(lte(sessions.expiresAt, new Date(now)));
    await db.insert(sessions).values({
      tokenHash: hashToken(token),
      adminUserId: admin.id,
      expiresAt: new Date(now + SESSION_MS),
    });
    res.cookie(COOKIE, token, { ...cookie, maxAge: SESSION_MS }).status(204).end();
  });

  router.get("/", requireAdmin(db), (_req, res) => {
    const { email, role } = res.locals.admin as Admin;
    res.json({ email, role });
  });

  router.delete("/", async (req, res) => {
    const tokenHash = readToken(req.get("Cookie"));
    if (tokenHash) await db.delete(sessions).where(eq(sessions.tokenHash, tokenHash));
    res.clearCookie(COOKIE, cookie).status(204).end();
  });

  return router;
}
