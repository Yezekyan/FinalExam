import type {
  Prisma,
  Project,
  ProjectColumn,
  ProjectMember,
  ProjectRole,
  User,
  Workspace,
  WorkspaceMember,
} from "../../generated/prisma";
import { prisma } from "../../database/prisma";

type Db = typeof prisma;

export type ProjectMemberWithUser = ProjectMember & { user: User };
export type ProjectWithCallerMembership = Project & { members: ProjectMember[] };
export type BoardColumn = ProjectColumn & {
  issues: (Prisma.IssueGetPayload<{
    include: { assignee: true; labels: { include: { label: true } } };
  }>)[];
};

export const projectsRepository = {
  findWorkspaceById(id: string, db: Db = prisma): Promise<Workspace | null> {
    return db.workspace.findUnique({ where: { id } });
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

  findProjectsInWorkspace(
    workspaceId: string,
    callerId: string,
    db: Db = prisma
  ): Promise<ProjectWithCallerMembership[]> {
    return db.project.findMany({
      where: { workspaceId },
      include: { members: { where: { userId: callerId } } },
      orderBy: { createdAt: "asc" },
    });
  },

  findProjectById(id: string, db: Db = prisma): Promise<Project | null> {
    return db.project.findUnique({ where: { id } });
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

  createProject(
    data: { workspaceId: string; name: string; key: string; description: string | null; createdById: string },
    db: Db = prisma
  ): Promise<Project> {
    return db.project.create({ data });
  },

  updateProject(
    id: string,
    data: { name?: string; description?: string | null },
    db: Db = prisma
  ): Promise<Project> {
    return db.project.update({ where: { id }, data });
  },

  deleteProject(id: string, db: Db = prisma): Promise<Project> {
    return db.project.delete({ where: { id } });
  },

  createColumns(
    data: { projectId: string; name: string; position: number; isDoneColumn: boolean }[],
    db: Db = prisma
  ): Promise<Prisma.BatchPayload> {
    return db.projectColumn.createMany({ data });
  },

  listMembers(projectId: string, db: Db = prisma): Promise<ProjectMemberWithUser[]> {
    return db.projectMember.findMany({
      where: { projectId },
      include: { user: true },
      orderBy: { joinedAt: "asc" },
    });
  },

  addMember(
    data: { projectId: string; userId: string; role: ProjectRole; addedById: string },
    db: Db = prisma
  ): Promise<ProjectMemberWithUser> {
    return db.projectMember.create({ data, include: { user: true } });
  },

  updateMemberRole(
    projectId: string,
    userId: string,
    role: ProjectRole,
    db: Db = prisma
  ): Promise<ProjectMemberWithUser> {
    return db.projectMember.update({
      where: { projectId_userId: { projectId, userId } },
      data: { role },
      include: { user: true },
    });
  },

  removeMember(projectId: string, userId: string, db: Db = prisma): Promise<ProjectMember> {
    return db.projectMember.delete({
      where: { projectId_userId: { projectId, userId } },
    });
  },

  countAdmins(projectId: string, db: Db = prisma): Promise<number> {
    return db.projectMember.count({ where: { projectId, role: "PROJECT_ADMIN" } });
  },

  getBoardColumns(projectId: string, issuesPerColumn = 100, db: Db = prisma): Promise<BoardColumn[]> {
    return db.projectColumn.findMany({
      where: { projectId },
      orderBy: { position: "asc" },
      include: {
        issues: {
          where: { deletedAt: null },
          orderBy: { position: "asc" },
          take: issuesPerColumn,
          include: {
            assignee: true,
            labels: { include: { label: true } },
          },
        },
      },
    });
  },

  withTransaction<T>(fn: (tx: Db) => Promise<T>): Promise<T> {
    return prisma.$transaction((tx) => fn(tx as unknown as Db));
  },
};
