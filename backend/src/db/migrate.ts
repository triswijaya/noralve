import { migrate } from "drizzle-orm/postgres-js/migrator";
import { loadConfig } from "../config.js";
import { connect } from "./client.js";

const { db, close } = connect(loadConfig(process.env).databaseUrl);
try {
  await migrate(db, { migrationsFolder: "drizzle" });
  console.log("Database is up to date");
} finally {
  await close();
}
