import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

export function connect(databaseUrl: string) {
  const client = postgres(databaseUrl, { connect_timeout: 5, onnotice: () => {} });
  return { db: drizzle(client), close: () => client.end({ timeout: 5 }) };
}

export type Database = ReturnType<typeof connect>["db"];
