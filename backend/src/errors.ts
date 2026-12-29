import { DrizzleQueryError } from "drizzle-orm";

/** Logs an error without the values of a failed query, which can be a buyer's name and address. */
export function logError(error: unknown) {
  if (error instanceof DrizzleQueryError)
    console.error(`Query failed: ${error.cause?.message}\n${error.query}`);
  else console.error(error);
}

/** An error that is safe to show to the client. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
  }
}
