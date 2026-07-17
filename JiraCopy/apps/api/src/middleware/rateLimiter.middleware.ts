import rateLimit, { ipKeyGenerator } from "express-rate-limit";
import type { NextFunction, Request, Response } from "express";
import { env } from "../config/env";
import { AppError } from "../shared/errors/AppError";
import { ErrorCodes } from "../shared/errors/errorCodes";

function rateLimitExceeded(_req: Request, _res: Response, next: NextFunction): void {
  next(new AppError(429, ErrorCodes.RATE_LIMITED, "Too many requests. Please try again later."));
}

const skipInTests = () => env.NODE_ENV === "test";

export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  handler: rateLimitExceeded,
  skip: skipInTests,
});

export const refreshRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  handler: rateLimitExceeded,
  skip: skipInTests,
});

export const apiRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 100,
  standardHeaders: true,
  legacyHeaders: false,
  handler: rateLimitExceeded,
  skip: skipInTests,
  keyGenerator: (req: Request) => req.user?.id ?? (req.ip ? ipKeyGenerator(req.ip) : "anonymous"),
});
