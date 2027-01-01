import request from "supertest";
import { afterAll, beforeAll, beforeEach, expect, test } from "vitest";
import { saveAdmin } from "../src/admin-session.js";
import { createApp } from "../src/app.js";
import { adminUsers, auditLogs, sessions } from "../src/db/schema.js";
import { startDatabase } from "./database.js";

const EMAIL = "staff@noralve.test";
const NEW = "a much longer password";

let database: Awaited<ReturnType<typeof startDatabase>>;
let app: ReturnType<typeof createApp>;
let password: string;

beforeAll(async () => {
  database = await startDatabase();
}, 120_000);

afterAll(() => database?.stop());

beforeEach(async () => {
  for (const table of [auditLogs, sessions, adminUsers]) await database.db.delete(table);
  app = createApp(database.db, { visitorLogin: true });
  password = await saveAdmin(database.db, EMAIL, "staff");
});

const session = "/api/admin/session";
const cookieOf = (res: request.Response) => res.get("Set-Cookie")![0]!.split(";")[0]!;
const login = (password: string) => request(app).post(session).send({ email: EMAIL, password });
const change = (cookie: string, currentPassword: string, newPassword = NEW, address = "203.0.113.1") =>
  request(app)
    .post(session + "/password")
    .set("Cookie", cookie)
    .set("X-Forwarded-For", address)
    .send({ currentPassword, newPassword });
const check = (cookie: string) => request(app).get(session).set("Cookie", cookie);

test("changes the password and logs out every other device", async () => {
  const here = cookieOf(await login(password).expect(204));
  const elsewhere = cookieOf(await login(password).expect(204));

  const renewed = cookieOf(await change(here, password).expect(204));
  await check(renewed).expect(200);
  await check(here).expect(401);
  await check(elsewhere).expect(401);
  await login(password).expect(401);
  await login(NEW).expect(204);

  const logs = await database.db.select().from(auditLogs);
  expect(logs.map((l) => l.action)).toEqual(["password.changed"]);
  expect(JSON.stringify(logs)).not.toContain(NEW);
});

test("needs the current password and a long enough new one", async () => {
  const cookie = cookieOf(await login(password).expect(204));
  await change(cookie, "wrong").expect(400);
  await change(cookie, password, "too short").expect(400);
  await check(cookie).expect(200);
  await login(password).expect(204);
});

test("stops guessing after 5 wrong passwords, also from other addresses", async () => {
  const cookie = cookieOf(await login(password).expect(204));
  for (let i = 0; i < 5; i++) await change(cookie, "wrong").expect(400);
  await change(cookie, password, NEW, "203.0.113.2").expect(429);
});

test("is not for visitors or people who are not logged in", async () => {
  const visitor = cookieOf(await request(app).post(session + "/visitor").expect(204));
  await change(visitor, "anything").expect(403);
  await change("", password).expect(401);
});
