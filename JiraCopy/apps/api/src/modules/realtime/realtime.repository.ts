import type { Project, ProjectMember, WorkspaceMember } from "../../generated/prisma";
import { prisma } from "../../database/prisma";

type Db = typeof prisma;

export const realtimeRepository = {
  findProjectById(id: string, db: Db = prisma): Promise<Project | null> {
    return db.project.findUnique({ where: { id } });
  },

  findWorkspaceMembership(
    workspaceId: string,
    userId: string,
    db: Db = prisma
  ): Promise<WorkspaceMember | null> {
    return db.workspaceMember.findUnique({
      where: { workspaceId_userId: { workspaceId, userId } },
    });
  },

  findProjectMembership(
    projectId: string,
    userId: string,
    db: Db = prisma
  ): Promise<ProjectMember | null> {
    return db.projectMember.findUnique({
      where: { projectId_userId: { projectId, userId } },
    });
  },

  findActorSummary(userId: string, db: Db = prisma): Promise<{ id: string; displayName: string } | null> {
    return db.user.findUnique({ where: { id: userId }, select: { id: true, displayName: true } });
  },
};
