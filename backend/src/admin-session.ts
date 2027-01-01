import { createHash, randomBytes } from "node:crypto";
import { hash, verify } from "argon2";
import { and, eq, gt, lte } from "drizzle-orm";
import {
  Router,
  type CookieOptions,
  type Request,
  type RequestHandler,
  type Response,
} from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import type { Database } from "./db/client.js";
import { adminUsers, auditLogs, sessions } from "./db/schema.js";
import { ApiError } from "./errors.js";
import { parse } from "./validation.js";

const COOKIE = "noralve_admin";
const SESSION_MS = 8 * 60 * 60 * 1000;

const VISITOR = "visitor@noralve.test";

export type Role = "owner" | "staff" | "viewer";
export type Admin = { id: number; email: string; role: Role };

const email = z.string().trim().toLowerCase().pipe(z.email().max(200));
const loginSchema = z.strictObject({ email, password: z.string().min(1).max(200) });

const passwordSchema = z.strictObject({
  currentPassword: z.string().min(1).max(200),
  newPassword: z.string().min(12, "The new password needs at least 12 characters").max(200),
});

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

function readToken(cookies = "") {
  const token = cookies
    .split("; ")
    .find((c) => c.startsWith(COOKIE + "="))
    ?.slice(COOKIE.length + 1);
  return token ? hashToken(token) : null;
}

/** Creates an admin with a random password, or gives an existing one a new password. */
export async function saveAdmin(db: Database, address: string, role: Role) {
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

/** Lets the request through for the given roles, or for everyone who is logged in. */
export function requireAdmin(db: Database, ...roles: Role[]): RequestHandler {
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
    if (roles.length && !roles.includes(admin.role))
      throw new ApiError(403, "FORBIDDEN", "Your account is not allowed to do this");
    res.locals.admin = admin;
    next();
  };
}

export function sessionRoutes(db: Database, secureCookie: boolean, visitorLogin: boolean) {
  const router = Router();
  const cookie: CookieOptions = {
    httpOnly: true,
    sameSite: "strict",
    secure: secureCookie,
    path: "/",
  };
  // Checked when the email is unknown, so that answer takes as long as a wrong password.
  const unknownUser = hash(randomBytes(15));

  const limit = (
    max: number,
    skipSuccessfulRequests: boolean,
    keyGenerator?: (req: Request, res: Response) => string,
  ) =>
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: max,
      skipSuccessfulRequests,
      keyGenerator,
      standardHeaders: "draft-8",
      legacyHeaders: false,
      handler: (_req, _res, next) =>
        next(
          new ApiError(429, "RATE_LIMITED", "Too many attempts, please try again in 15 minutes"),
        ),
    });

  async function startSession(res: Response, adminUserId: number) {
    const now = Date.now();
    const token = randomBytes(32).toString("base64url");
    await db.delete(sessions).where(lte(sessions.expiresAt, new Date(now)));
    await db.insert(sessions).values({
      tokenHash: hashToken(token),
      adminUserId,
      expiresAt: new Date(now + SESSION_MS),
    });
    res.cookie(COOKIE, token, { ...cookie, maxAge: SESSION_MS }).status(204).end();
  }

  // Only failed logins count.
  router.post("/", limit(5, true), async (req, res) => {
    const login = parse(loginSchema, req.body);
    const [admin] = await db.select().from(adminUsers).where(eq(adminUsers.email, login.email));
    const correct = await verify(admin?.passwordHash ?? (await unknownUser), login.password);
    if (!admin || !correct)
      throw new ApiError(401, "INVALID_LOGIN", "The email or password is not correct");
    await startSession(res, admin.id);
  });

  // Anyone can look around as a viewer, who sees no buyer details and cannot change anything.
  if (visitorLogin) {
    router.get("/visitor", (_req, res) => {
      res.status(204).end();
    });
    router.post("/visitor", limit(20, false), async (_req, res) => {
      // Nobody knows the password of this account, so it only works through here.
      const [visitor] = await db
        .insert(adminUsers)
        .values({ email: VISITOR, passwordHash: await unknownUser, role: "viewer" })
        .onConflictDoUpdate({ target: adminUsers.email, set: { role: "viewer" } })
        .returning({ id: adminUsers.id });
      await startSession(res, visitor!.id);
    });
  }

  router.get("/", requireAdmin(db), (_req, res) => {
    const { email, role } = res.locals.admin as Admin;
    res.json({ email, role });
  });

  // Failed attempts count per account, so a stolen session cannot be used to guess the password.
  router.post(
    "/password",
    requireAdmin(db, "owner", "staff"),
    limit(5, true, (_req, res) => String(res.locals.admin.id)),
    async (req, res) => {
      const { id } = res.locals.admin as Admin;
      const { currentPassword, newPassword } = parse(passwordSchema, req.body);
      const [admin] = await db.select().from(adminUsers).where(eq(adminUsers.id, id));
      if (!admin || !(await verify(admin.passwordHash, currentPassword)))
        throw new ApiError(400, "WRONG_PASSWORD", "The current password is not correct");

      const passwordHash = await hash(newPassword);
      await db.transaction(async (tx) => {
        await tx.update(adminUsers).set({ passwordHash }).where(eq(adminUsers.id, id));
        await tx.delete(sessions).where(eq(sessions.adminUserId, id));
        await tx.insert(auditLogs).values({
          adminUserId: id,
          action: "password.changed",
          subject: "",
          before: {},
          after: {},
        });
      });
      // Every device is logged out now. This one goes on with a new session.
      await startSession(res, id);
    },
  );

  router.delete("/", async (req, res) => {
    const tokenHash = readToken(req.get("Cookie"));
    if (tokenHash) await db.delete(sessions).where(eq(sessions.tokenHash, tokenHash));
    res.clearCookie(COOKIE, cookie).status(204).end();
  });

  return router;
}
