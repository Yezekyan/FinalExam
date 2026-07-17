import type { Prisma, Project, ProjectColumn, ProjectMember, WorkspaceMember } from "../../generated/prisma";
import { prisma } from "../../database/prisma";

type Db = typeof prisma;

export const columnsRepository = {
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

  listColumns(projectId: string, db: Db = prisma): Promise<ProjectColumn[]> {
    return db.projectColumn.findMany({ where: { projectId }, orderBy: { position: "asc" } });
  },

  findColumnById(id: string, db: Db = prisma): Promise<ProjectColumn | null> {
    return db.projectColumn.findUnique({ where: { id } });
  },

  async maxColumnPosition(projectId: string, db: Db = prisma): Promise<number | null> {
    const result = await db.projectColumn.aggregate({
      where: { projectId },
      _max: { position: true },
    });
    return result._max.position === null ? null : Number(result._max.position);
  },

  createColumn(
    data: { projectId: string; name: string; color: string | null; position: number; isDoneColumn: boolean },
    db: Db = prisma
  ): Promise<ProjectColumn> {
    return db.projectColumn.create({ data });
  },

  updateColumn(
    id: string,
    data: { name?: string; color?: string | null; isDoneColumn?: boolean; position?: number },
    db: Db = prisma
  ): Promise<ProjectColumn> {
    return db.projectColumn.update({ where: { id }, data });
  },

  deleteColumn(id: string, db: Db = prisma): Promise<ProjectColumn> {
    return db.projectColumn.delete({ where: { id } });
  },

  countColumns(projectId: string, db: Db = prisma): Promise<number> {
    return db.projectColumn.count({ where: { projectId } });
  },

  countVisibleIssues(columnId: string, db: Db = prisma): Promise<number> {
    return db.issue.count({ where: { columnId, deletedAt: null } });
  },

  async maxVisibleIssuePosition(columnId: string, db: Db = prisma): Promise<number | null> {
    const result = await db.issue.aggregate({
      where: { columnId, deletedAt: null },
      _max: { position: true },
    });
    return result._max.position === null ? null : Number(result._max.position);
  },

  async minIssuePositionIncludingDeleted(columnId: string, db: Db = prisma): Promise<number | null> {
    const rows = await db.$queryRaw<{ min: Prisma.Decimal | null }[]>`
      SELECT MIN("position") AS min FROM "Issue" WHERE "columnId" = ${columnId}::uuid
    `;
    return rows[0]?.min === null || rows[0] === undefined ? null : Number(rows[0].min);
  },

  reparentIssues(fromColumnId: string, toColumnId: string, offset: number, db: Db = prisma): Promise<number> {
    return db.$executeRaw`
      UPDATE "Issue"
      SET "columnId" = ${toColumnId}::uuid, "position" = "position" + ${offset}
      WHERE "columnId" = ${fromColumnId}::uuid
    `;
  },

  createActivity(
    data: {
      workspaceId: string;
      projectId: string;
      actorId: string;
      action: "COLUMN_CREATED" | "COLUMN_RENAMED" | "COLUMN_DELETED";
      metadata: Prisma.InputJsonValue;
    },
    db: Db = prisma
  ) {
    return db.activity.create({ data });
  },

  withTransaction<T>(fn: (tx: Db) => Promise<T>): Promise<T> {
    return prisma.$transaction((tx) => fn(tx as unknown as Db));
  },
};
