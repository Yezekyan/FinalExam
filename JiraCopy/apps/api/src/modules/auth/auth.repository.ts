import type { Prisma, RefreshSession, User } from "../../generated/prisma";
import { prisma } from "../../database/prisma";

type Db = typeof prisma;

export interface CreateUserInput {
  email: string;
  username: string;
  displayName: string;
  passwordHash: string;
}

export interface CreateRefreshSessionInput {
  userId: string;
  tokenHash: string;
  tokenFamily: string;
  expiresAt: Date;
  userAgent: string | null;
  ipHash: string | null;
}

export const authRepository = {
  findUserByEmail(email: string, db: Db = prisma): Promise<User | null> {
    return db.user.findFirst({ where: { email, deletedAt: null } });
  },

  findUserByUsername(username: string, db: Db = prisma): Promise<User | null> {
    return db.user.findFirst({ where: { username, deletedAt: null } });
  },

  findUserById(id: string, db: Db = prisma): Promise<User | null> {
    return db.user.findFirst({ where: { id, deletedAt: null } });
  },

  createUser(data: CreateUserInput, db: Db = prisma): Promise<User> {
    return db.user.create({ data });
  },

  updateUser(
    id: string,
    data: { displayName?: string; avatarUrl?: string | null },
    db: Db = prisma
  ): Promise<User> {
    return db.user.update({ where: { id }, data });
  },

  createRefreshSession(data: CreateRefreshSessionInput, db: Db = prisma): Promise<RefreshSession> {
    return db.refreshSession.create({ data });
  },

  findRefreshSessionByHash(tokenHash: string, db: Db = prisma): Promise<RefreshSession | null> {
    return db.refreshSession.findUnique({ where: { tokenHash } });
  },

  revokeSession(id: string, replacedById: string | undefined, db: Db = prisma): Promise<RefreshSession> {
    return db.refreshSession.update({
      where: { id },
      data: {
        revokedAt: new Date(),
        ...(replacedById ? { replacedById } : {}),
      },
    });
  },

  revokeFamily(tokenFamily: string, db: Db = prisma): Promise<Prisma.BatchPayload> {
    return db.refreshSession.updateMany({
      where: { tokenFamily, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  },

  withTransaction<T>(fn: (tx: Db) => Promise<T>): Promise<T> {
    return prisma.$transaction((tx) => fn(tx as unknown as Db));
  },
};
