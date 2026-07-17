import { config as loadDotenv } from "dotenv";
import { existsSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import { isValidDuration } from "../shared/utils/duration";

const repoRoot = path.resolve(__dirname, "../../../../");
const envFileName = process.env.NODE_ENV === "test" ? ".env.test" : ".env";

for (const candidate of [path.join(repoRoot, envFileName), path.join(process.cwd(), envFileName)]) {
  if (existsSync(candidate)) {
    loadDotenv({ path: candidate });
  }
}
loadDotenv();

const durationString = (fieldName: string) =>
  z.string().refine(isValidDuration, {
    message: `${fieldName} must be a duration like "15m", "30d", or "900s"`,
  });

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4000),

  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),

  JWT_ACCESS_SECRET: z.string().min(16, "JWT_ACCESS_SECRET must be at least 16 characters"),
  JWT_ACCESS_EXPIRES_IN: durationString("JWT_ACCESS_EXPIRES_IN"),

  REFRESH_TOKEN_SECRET: z.string().min(16, "REFRESH_TOKEN_SECRET must be at least 16 characters"),
  REFRESH_TOKEN_EXPIRES_IN: durationString("REFRESH_TOKEN_EXPIRES_IN"),

  COOKIE_DOMAIN: z.string().min(1, "COOKIE_DOMAIN is required"),
  CORS_ORIGIN: z.string().min(1, "CORS_ORIGIN is required"),
  APP_URL: z.string().min(1, "APP_URL is required"),
  API_URL: z.string().min(1, "API_URL is required"),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info"),
});

function loadEnv() {
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    console.error("Invalid environment configuration:");
    console.error(parsed.error.flatten().fieldErrors);
    throw new Error("Invalid environment configuration. See errors above.");
  }
  return parsed.data;
}

export const env = loadEnv();
export type Env = typeof env;
