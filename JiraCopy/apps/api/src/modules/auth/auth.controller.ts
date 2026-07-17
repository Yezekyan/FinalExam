import { createHash } from "node:crypto";
import type { Request, Response } from "express";
import { env } from "../../config/env";
import { asyncHandler } from "../../shared/utils/asyncHandler";
import { AppError } from "../../shared/errors/AppError";
import { ErrorCodes } from "../../shared/errors/errorCodes";
import { toUserDTO } from "./auth.mapper";
import { authService } from "./auth.service";
import type { RequestMeta } from "./auth.types";

export const REFRESH_COOKIE_NAME = "refreshToken";
export const REFRESH_COOKIE_PATH = "/api/v1/auth/refresh";

function buildRequestMeta(req: Request): RequestMeta {
  const ip = req.ip ?? req.socket.remoteAddress ?? "";
  return {
    userAgent: req.headers["user-agent"] ?? null,
    ipHash: ip ? createHash("sha256").update(ip).digest("hex") : null,
  };
}

function setRefreshCookie(res: Response, token: string, expiresAt: Date): void {
  res.cookie(REFRESH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    path: REFRESH_COOKIE_PATH,
    expires: expiresAt,
    domain: env.COOKIE_DOMAIN === "localhost" ? undefined : env.COOKIE_DOMAIN,
  });
}

function clearRefreshCookie(res: Response): void {
  res.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    path: REFRESH_COOKIE_PATH,
    domain: env.COOKIE_DOMAIN === "localhost" ? undefined : env.COOKIE_DOMAIN,
  });
}

export const authController = {
  register: asyncHandler(async (req, res) => {
    const result = await authService.register(req.body, buildRequestMeta(req));
    setRefreshCookie(res, result.refreshToken, result.refreshTokenExpiresAt);
    res.status(201).json({
      data: { user: toUserDTO(result.user), accessToken: result.accessToken },
    });
  }),

  login: asyncHandler(async (req, res) => {
    const result = await authService.login(req.body, buildRequestMeta(req));
    setRefreshCookie(res, result.refreshToken, result.refreshTokenExpiresAt);
    res.status(200).json({
      data: { user: toUserDTO(result.user), accessToken: result.accessToken },
    });
  }),

  refresh: asyncHandler(async (req, res) => {
    const rawToken = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
    const result = await authService.refresh(rawToken, buildRequestMeta(req));
    setRefreshCookie(res, result.refreshToken, result.refreshTokenExpiresAt);
    res.status(200).json({
      data: { accessToken: result.accessToken },
    });
  }),

  logout: asyncHandler(async (req, res) => {
    const rawToken = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
    await authService.logout(rawToken);
    clearRefreshCookie(res);
    res.status(200).json({ data: { loggedOut: true } });
  }),

  me: asyncHandler(async (req, res) => {
    if (!req.user) {
      throw new AppError(401, ErrorCodes.UNAUTHENTICATED, "Missing access token.");
    }
    const user = await authService.getCurrentUser(req.user.id);
    res.status(200).json({ data: { user: toUserDTO(user) } });
  }),

  updateMe: asyncHandler(async (req, res) => {
    if (!req.user) {
      throw new AppError(401, ErrorCodes.UNAUTHENTICATED, "Missing access token.");
    }
    const user = await authService.updateProfile(req.user.id, req.body);
    res.status(200).json({ data: { user: toUserDTO(user) } });
  }),
};
