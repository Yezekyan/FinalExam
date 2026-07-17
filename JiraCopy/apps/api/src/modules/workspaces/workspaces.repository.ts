import type { Prisma, User, Workspace, WorkspaceMember, WorkspaceRole } from "../../generated/prisma";
import { prisma } from "../../database/prisma";

type Db = typeof prisma;

export type WorkspaceMemberWithUser = WorkspaceMember & { user: User };
export type MembershipWithWorkspace = WorkspaceMember & { workspace: Workspace };

export const workspacesRepository = {
  findMembershipsForUser(userId: string, db: Db = prisma): Promise<MembershipWithWorkspace[]> {
    return db.workspaceMember.findMany({
      where: { userId },
      include: { workspace: true },
      orderBy: { joinedAt: "asc" },
    });
  },

  findWorkspaceById(id: string, db: Db = prisma): Promise<Workspace | null> {
    return db.workspace.findUnique({ where: { id } });
  },

  findWorkspaceBySlug(slug: string, db: Db = prisma): Promise<Workspace | null> {
    return db.workspace.findUnique({ where: { slug } });
  },

  findMembership(workspaceId: string, userId: string, db: Db = prisma): Promise<WorkspaceMember | null> {
    return db.workspaceMember.findUnique({
      where: { workspaceId_userId: { workspaceId, userId } },
    });
  },

  createWorkspace(
    data: { name: string; slug: string; createdById: string },
    db: Db = prisma
  ): Promise<Workspace> {
    return db.workspace.create({ data });
  },

  updateWorkspace(id: string, data: { name: string }, db: Db = prisma): Promise<Workspace> {
    return db.workspace.update({ where: { id }, data });
  },

  deleteWorkspace(id: string, db: Db = prisma): Promise<Workspace> {
    return db.workspace.delete({ where: { id } });
  },

  listMembers(workspaceId: string, db: Db = prisma): Promise<WorkspaceMemberWithUser[]> {
    return db.workspaceMember.findMany({
      where: { workspaceId },
      include: { user: true },
      orderBy: { joinedAt: "asc" },
    });
  },

  addMember(
    data: { workspaceId: string; userId: string; role: WorkspaceRole },
    db: Db = prisma
  ): Promise<WorkspaceMember> {
    return db.workspaceMember.create({ data });
  },

  updateMemberRole(
    workspaceId: string,
    userId: string,
    role: WorkspaceRole,
    db: Db = prisma
  ): Promise<WorkspaceMemberWithUser> {
    return db.workspaceMember.update({
      where: { workspaceId_userId: { workspaceId, userId } },
      data: { role },
      include: { user: true },
    });
  },

  removeMember(workspaceId: string, userId: string, db: Db = prisma): Promise<WorkspaceMember> {
    return db.workspaceMember.delete({
      where: { workspaceId_userId: { workspaceId, userId } },
    });
  },

  findUserByEmail(email: string, db: Db = prisma): Promise<User | null> {
    return db.user.findFirst({ where: { email, deletedAt: null } });
  },

  withTransaction<T>(fn: (tx: Db) => Promise<T>): Promise<T> {
    return prisma.$transaction((tx) => fn(tx as unknown as Db));
  },
};
