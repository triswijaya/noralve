import { PostgreSqlContainer } from "@testcontainers/postgresql";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import { connect } from "../src/db/client.js";

/** Starts an empty PostgreSQL in Docker with the real migrations. */
export async function startDatabase() {
  const container = await new PostgreSqlContainer("postgres:17").start();
  const url = container.getConnectionUri();
  const { db, close } = connect(url);
  await migrate(db, { migrationsFolder: "drizzle" });
  return {
    url,
    db,
    async stop() {
      await close();
      await container.stop();
    },
  };
}
