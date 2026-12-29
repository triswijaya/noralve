import { sql } from "drizzle-orm";
import express, { type ErrorRequestHandler } from "express";
import helmet from "helmet";
import { adminRoutes } from "./admin.js";
import type { Database } from "./db/client.js";
import { ApiError, logError } from "./errors.js";
import { orderRoutes } from "./orders.js";
import { productRoutes } from "./products.js";

const handleError: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) return next(error);
  if (error instanceof ApiError) {
    const { status, code, message, details } = error;
    res.status(status).json({ code, message, details });
    return;
  }
  // Bad requests caught by Express itself, such as a malformed URL or JSON body.
  if (error.status >= 400 && error.status < 500) {
    res.status(error.status).json({ code: "BAD_REQUEST", message: "Invalid request" });
    return;
  }
  logError(error);
  res.status(500).json({ code: "INTERNAL_ERROR", message: "Something went wrong" });
};

type Options = {
  paymentProvider?: "simulated";
  secureCookie?: boolean;
  visitorLogin?: boolean;
};

export function createApp(db: Database, { paymentProvider, secureCookie = true, visitorLogin = false }: Options = {}) {
  const app = express();
  // The last address in X-Forwarded-For comes from our own web server, the rest can be made up.
  app.set("trust proxy", 1);
  app.use(helmet());
  app.use(express.json({ limit: "20kb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.get("/api/ready", async (_req, res) => {
    try {
      await db.execute(sql`select 1`);
      res.json({ status: "ok" });
    } catch {
      res.status(503).json({ code: "DATABASE_UNAVAILABLE", message: "Database is not reachable" });
    }
  });

  app.use("/api/products", productRoutes(db));
  app.use("/api/orders", orderRoutes(db, paymentProvider));
  app.use("/api/admin", adminRoutes(db, secureCookie, visitorLogin));

  app.use((_req, res) => {
    res.status(404).json({ code: "NOT_FOUND", message: "Not found" });
  });
  app.use(handleError);

  return app;
}
