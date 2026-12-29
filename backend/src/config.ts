import { z } from "zod";

const schema = z.object({
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  PAYMENT_PROVIDER: z.enum(["simulated"]).optional(),
  VISITOR_LOGIN: z.enum(["true", "false"]).default("false"),
});

export function loadConfig(env: NodeJS.ProcessEnv) {
  const result = schema.safeParse(env);
  if (!result.success) {
    // Name the variables only. Their values may contain a password.
    const names = [...new Set(result.error.issues.map((issue) => issue.path.join(".")))];
    throw new Error(`Missing or invalid environment variables: ${names.join(", ")}`);
  }
  const { DATABASE_URL, PORT, PAYMENT_PROVIDER, VISITOR_LOGIN } = result.data;
  if (PAYMENT_PROVIDER === "simulated" && env.NODE_ENV === "production")
    throw new Error("PAYMENT_PROVIDER=simulated is not allowed in production");
  return {
    databaseUrl: DATABASE_URL,
    port: PORT,
    paymentProvider: PAYMENT_PROVIDER,
    secureCookie: env.NODE_ENV === "production",
    visitorLogin: VISITOR_LOGIN === "true",
  };
}
