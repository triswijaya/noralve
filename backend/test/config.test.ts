import { expect, test } from "vitest";
import { loadConfig } from "../src/config.js";

const DATABASE_URL = "postgres://user:secret@localhost:5432/noralve";

test("uses port 4000 by default", () => {
  expect(loadConfig({ DATABASE_URL })).toMatchObject({
    databaseUrl: DATABASE_URL,
    port: 4000,
    visitorLogin: false,
  });
});

test("refuses to start without a database", () => {
  expect(() => loadConfig({})).toThrow("DATABASE_URL");
});

test("names the bad variable without printing its value", () => {
  const load = () => loadConfig({ DATABASE_URL: "mysql://user:secret@localhost/db", PORT: "abc" });
  expect(load).toThrow("DATABASE_URL, PORT");
  expect(load).not.toThrow("secret");
});

test("allows the simulated payment, but not in production", () => {
  const env = { DATABASE_URL, PAYMENT_PROVIDER: "simulated" };
  expect(loadConfig(env).paymentProvider).toBe("simulated");
  expect(() => loadConfig({ ...env, NODE_ENV: "production" })).toThrow("not allowed in production");
});
