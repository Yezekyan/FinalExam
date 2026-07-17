import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { AppError } from "../shared/errors/AppError";
import { ErrorCodes } from "../shared/errors/errorCodes";

export interface AccessTokenPayload {
  sub: string;
  email: string;
}

const BEARER_PREFIX = "Bearer ";

export function authenticate(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;

  if (!header || !header.startsWith(BEARER_PREFIX)) {
    next(new AppError(401, ErrorCodes.UNAUTHENTICATED, "Missing access token."));
    return;
  }

  const token = header.slice(BEARER_PREFIX.length).trim();
  if (!token) {
    next(new AppError(401, ErrorCodes.UNAUTHENTICATED, "Missing access token."));
    return;
  }

  try {
    const payload = jwt.verify(token, env.JWT_ACCESS_SECRET) as jwt.JwtPayload & AccessTokenPayload;
    if (!payload.sub || !payload.email) {
      next(new AppError(401, ErrorCodes.UNAUTHENTICATED, "Invalid access token."));
      return;
    }
    req.user = { id: payload.sub, email: payload.email };
    next();
  } catch (err) {
    if (err instanceof jwt.TokenExpiredError) {
      next(new AppError(401, ErrorCodes.TOKEN_EXPIRED, "Access token expired."));
      return;
    }
    next(new AppError(401, ErrorCodes.UNAUTHENTICATED, "Invalid access token."));
  }
}
