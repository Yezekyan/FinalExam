import type { Activity, Project, ProjectMember, WorkspaceMember } from "../../generated/prisma";
import { prisma } from "../../database/prisma";

type Db = typeof prisma;

export type ActivityWithActor = Activity & {
  actor: { id: string; displayName: string; avatarUrl: string | null };
};

export const activityRepository = {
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

  listProjectActivity(
    projectId: string,
    cursor: string | undefined,
    limit: number,
    db: Db = prisma
  ): Promise<ActivityWithActor[]> {
    return db.activity.findMany({
      where: { projectId },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: limit + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      include: { actor: { select: { id: true, displayName: true, avatarUrl: true } } },
    });
  },
};
