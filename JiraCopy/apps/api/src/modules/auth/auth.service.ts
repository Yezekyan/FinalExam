import { randomBytes, randomUUID, createHmac } from "node:crypto";
import argon2 from "argon2";
import { Prisma, type User } from "../../generated/prisma";
import jwt from "jsonwebtoken";
import { env } from "../../config/env";
import { AppError } from "../../shared/errors/AppError";
import { ErrorCodes } from "../../shared/errors/errorCodes";
import { parseDurationMs } from "../../shared/utils/duration";
import { authRepository } from "./auth.repository";
import type { IssuedSession, RequestMeta } from "./auth.types";
import type { LoginRequest, RegisterRequest, UpdateProfileRequest } from "@flowboard/contracts";

function generateOpaqueToken(): string {
  return randomBytes(64).toString("hex");
}

function hashRefreshToken(rawToken: string): string {
  return createHmac("sha256", env.REFRESH_TOKEN_SECRET).update(rawToken).digest("hex");
}

function signAccessToken(user: Pick<User, "id" | "email">): string {
  return jwt.sign({ sub: user.id, email: user.email }, env.JWT_ACCESS_SECRET, {
    expiresIn: env.JWT_ACCESS_EXPIRES_IN as jwt.SignOptions["expiresIn"],
  });
}

function refreshExpiresAt(): Date {
  return new Date(Date.now() + parseDurationMs(env.REFRESH_TOKEN_EXPIRES_IN));
}

function isUniqueConstraintViolation(err: unknown): err is Prisma.PrismaClientKnownRequestError {
  return err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002";
}

async function register(
  input: RegisterRequest,
  meta: RequestMeta
): Promise<{ user: User } & IssuedSession> {
  const existingEmail = await authRepository.findUserByEmail(input.email);
  if (existingEmail) {
    throw new AppError(409, ErrorCodes.DUPLICATE_EMAIL, "Email is already registered.");
  }

  const existingUsername = await authRepository.findUserByUsername(input.username);
  if (existingUsername) {
    throw new AppError(409, ErrorCodes.DUPLICATE_USERNAME, "Username is already taken.");
  }

  const passwordHash = await argon2.hash(input.password, { type: argon2.argon2id });

  const rawRefreshToken = generateOpaqueToken();
  const tokenFamily = randomUUID();
  const expiresAt = refreshExpiresAt();

  let user: User;
  try {
    user = await authRepository.withTransaction(async (tx) => {
      const createdUser = await authRepository.createUser(
        {
          email: input.email,
          username: input.username,
          displayName: input.displayName,
          passwordHash,
        },
        tx
      );

      await authRepository.createRefreshSession(
        {
          userId: createdUser.id,
          tokenHash: hashRefreshToken(rawRefreshToken),
          tokenFamily,
          expiresAt,
          userAgent: meta.userAgent,
          ipHash: meta.ipHash,
        },
        tx
      );

      return createdUser;
    });
  } catch (err) {
    if (isUniqueConstraintViolation(err)) {
      throw new AppError(409, ErrorCodes.DUPLICATE_EMAIL, "Email is already registered.");
    }
    throw err;
  }

  return {
    user,
    accessToken: signAccessToken(user),
    refreshToken: rawRefreshToken,
    refreshTokenExpiresAt: expiresAt,
  };
}

async function login(input: LoginRequest, meta: RequestMeta): Promise<{ user: User } & IssuedSession> {
  const user = await authRepository.findUserByEmail(input.email);
  if (!user) {
    throw new AppError(401, ErrorCodes.UNAUTHENTICATED, "Invalid email or password.");
  }

  const passwordMatches = await argon2.verify(user.passwordHash, input.password);
  if (!passwordMatches) {
    throw new AppError(401, ErrorCodes.UNAUTHENTICATED, "Invalid email or password.");
  }

  const rawRefreshToken = generateOpaqueToken();
  const expiresAt = refreshExpiresAt();

  await authRepository.createRefreshSession({
    userId: user.id,
    tokenHash: hashRefreshToken(rawRefreshToken),
    tokenFamily: randomUUID(),
    expiresAt,
    userAgent: meta.userAgent,
    ipHash: meta.ipHash,
  });

  return {
    user,
    accessToken: signAccessToken(user),
    refreshToken: rawRefreshToken,
    refreshTokenExpiresAt: expiresAt,
  };
}

async function refresh(rawToken: string | undefined, meta: RequestMeta): Promise<IssuedSession> {
  if (!rawToken) {
    throw new AppError(401, ErrorCodes.REFRESH_INVALID, "Missing refresh token.");
  }

  const tokenHash = hashRefreshToken(rawToken);
  const session = await authRepository.findRefreshSessionByHash(tokenHash);
  if (!session) {
    throw new AppError(401, ErrorCodes.REFRESH_INVALID, "Invalid refresh token.");
  }

  if (session.revokedAt) {
    await authRepository.revokeFamily(session.tokenFamily);
    throw new AppError(401, ErrorCodes.REFRESH_INVALID, "Refresh token has already been used.");
  }

  if (session.expiresAt.getTime() < Date.now()) {
    throw new AppError(401, ErrorCodes.REFRESH_INVALID, "Refresh token has expired.");
  }

  const user = await authRepository.findUserById(session.userId);
  if (!user) {
    await authRepository.revokeFamily(session.tokenFamily);
    throw new AppError(401, ErrorCodes.REFRESH_INVALID, "Refresh token is no longer valid.");
  }

  const newRawToken = generateOpaqueToken();
  const expiresAt = refreshExpiresAt();

  await authRepository.withTransaction(async (tx) => {
    const newSession = await authRepository.createRefreshSession(
      {
        userId: user.id,
        tokenHash: hashRefreshToken(newRawToken),
        tokenFamily: session.tokenFamily,
        expiresAt,
        userAgent: meta.userAgent,
        ipHash: meta.ipHash,
      },
      tx
    );
    await authRepository.revokeSession(session.id, newSession.id, tx);
  });

  return {
    accessToken: signAccessToken(user),
    refreshToken: newRawToken,
    refreshTokenExpiresAt: expiresAt,
  };
}

async function logout(rawToken: string | undefined): Promise<void> {
  if (!rawToken) {
    return;
  }
  const tokenHash = hashRefreshToken(rawToken);
  const session = await authRepository.findRefreshSessionByHash(tokenHash);
  if (session && !session.revokedAt) {
    await authRepository.revokeSession(session.id, undefined);
  }
}

async function getCurrentUser(userId: string): Promise<User> {
  const user = await authRepository.findUserById(userId);
  if (!user) {
    throw new AppError(401, ErrorCodes.UNAUTHENTICATED, "User not found.");
  }
  return user;
}

async function updateProfile(userId: string, input: UpdateProfileRequest): Promise<User> {
  await getCurrentUser(userId);
  return authRepository.updateUser(userId, {
    ...(input.displayName !== undefined ? { displayName: input.displayName } : {}),
    ...(input.avatarUrl !== undefined ? { avatarUrl: input.avatarUrl } : {}),
  });
}

export const authService = {
  register,
  login,
  refresh,
  logout,
  getCurrentUser,
  updateProfile,
};
