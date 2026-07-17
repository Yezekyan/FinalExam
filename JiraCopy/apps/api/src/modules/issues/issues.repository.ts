import type {
  Activity,
  ActivityAction,
  Prisma,
  Project,
  ProjectColumn,
  ProjectMember,
  WorkspaceMember,
} from "../../generated/prisma";
import type { ListProjectIssuesQuery } from "@flowboard/contracts";
import { prisma } from "../../database/prisma";

type Db = typeof prisma;

const ISSUE_INCLUDE = {
  reporter: true,
  assignee: true,
  labels: { include: { label: true } },
  project: true,
} satisfies Prisma.IssueInclude;

export type IssueWithRelations = Prisma.IssueGetPayload<{ include: typeof ISSUE_INCLUDE }>;
export type ActivityWithActor = Activity & {
  actor: { id: string; displayName: string; avatarUrl: string | null };
};

export interface CreateIssueData {
  projectId: string;
  columnId: string;
  sequence: number;
  title: string;
  description: string | null;
  type: Prisma.IssueCreateManyInput["type"];
  priority: Prisma.IssueCreateManyInput["priority"];
  reporterId: string;
  assigneeId: string | null;
  dueDate: Date | null;
  position: number;
}

export interface UpdateIssueData {
  title?: string;
  description?: string | null;
  type?: Prisma.IssueCreateManyInput["type"];
  priority?: Prisma.IssueCreateManyInput["priority"];
  assigneeId?: string | null;
  dueDate?: Date | null;
}

export const issuesRepository = {
  findIssueById(id: string, db: Db = prisma): Promise<IssueWithRelations | null> {
    return db.issue.findUnique({ where: { id }, include: ISSUE_INCLUDE });
  },

  findIssueLite(id: string, db: Db = prisma) {
    return db.issue.findUnique({ where: { id } });
  },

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

  findColumnById(id: string, db: Db = prisma): Promise<ProjectColumn | null> {
    return db.projectColumn.findUnique({ where: { id } });
  },

  findFirstColumn(projectId: string, db: Db = prisma): Promise<ProjectColumn | null> {
    return db.projectColumn.findFirst({ where: { projectId }, orderBy: { position: "asc" } });
  },

  async maxPositionInColumn(columnId: string, db: Db = prisma): Promise<number | null> {
    const result = await db.issue.aggregate({
      where: { columnId, deletedAt: null },
      _max: { position: true },
    });
    return result._max.position === null ? null : Number(result._max.position);
  },

  async nextIssueSequence(projectId: string, db: Db): Promise<number> {
    const project = await db.project.update({
      where: { id: projectId },
      data: { issueSequence: { increment: 1 } },
    });
    return project.issueSequence;
  },

  createIssue(data: CreateIssueData, db: Db = prisma) {
    return db.issue.create({ data });
  },

  createIssueLabels(issueId: string, labelIds: string[], db: Db = prisma): Promise<Prisma.BatchPayload> {
    return db.issueLabel.createMany({ data: labelIds.map((labelId) => ({ issueId, labelId })) });
  },

  async replaceIssueLabels(issueId: string, labelIds: string[], db: Db = prisma): Promise<void> {
    await db.issueLabel.deleteMany({ where: { issueId } });
    if (labelIds.length > 0) {
      await db.issueLabel.createMany({ data: labelIds.map((labelId) => ({ issueId, labelId })) });
    }
  },

  updateIssueGuarded(
    id: string,
    expectedVersion: number,
    data: UpdateIssueData,
    db: Db = prisma
  ): Promise<Prisma.BatchPayload> {
    return db.issue.updateMany({
      where: { id, version: expectedVersion, deletedAt: null },
      data: { ...data, version: { increment: 1 } },
    });
  },

  moveIssue(id: string, columnId: string, position: number, db: Db = prisma) {
    return db.issue.update({ where: { id }, data: { columnId, position } });
  },

  softDeleteIssue(id: string, db: Db = prisma) {
    return db.issue.update({ where: { id }, data: { deletedAt: new Date() } });
  },

  countLabelsInProject(labelIds: string[], projectId: string, db: Db = prisma): Promise<number> {
    return db.label.count({ where: { id: { in: labelIds }, projectId } });
  },

  createActivity(
    data: {
      workspaceId: string;
      projectId: string;
      issueId: string;
      actorId: string;
      action: ActivityAction;
      metadata: Prisma.InputJsonValue;
    },
    db: Db = prisma
  ): Promise<Activity> {
    return db.activity.create({ data });
  },

  listIssueActivity(issueId: string, take = 50, db: Db = prisma): Promise<ActivityWithActor[]> {
    return db.activity.findMany({
      where: { issueId },
      orderBy: { createdAt: "desc" },
      take,
      include: { actor: { select: { id: true, displayName: true, avatarUrl: true } } },
    });
  },

  listProjectIssues(
    projectId: string,
    query: ListProjectIssuesQuery,
    db: Db = prisma
  ): Promise<IssueWithRelations[]> {
    const { cursor, limit, search, type, priority, assigneeId, labelId, columnId, sort, order } = query;
    return db.issue.findMany({
      where: {
        projectId,
        deletedAt: null,
        ...(columnId ? { columnId } : {}),
        ...(type ? { type } : {}),
        ...(priority ? { priority } : {}),
        ...(assigneeId === "none" ? { assigneeId: null } : assigneeId ? { assigneeId } : {}),
        ...(labelId ? { labels: { some: { labelId } } } : {}),
        ...(search ? { title: { contains: search, mode: "insensitive" } } : {}),
      },
      orderBy: [{ [sort]: order }, { id: "asc" }],
      take: limit + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      include: ISSUE_INCLUDE,
    });
  },

  listColumnIssues(
    columnId: string,
    cursor: string | undefined,
    limit: number,
    db: Db = prisma
  ): Promise<IssueWithRelations[]> {
    return db.issue.findMany({
      where: { columnId, deletedAt: null },
      orderBy: { position: "asc" },
      take: limit + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      include: ISSUE_INCLUDE,
    });
  },

  withTransaction<T>(fn: (tx: Db) => Promise<T>): Promise<T> {
    return prisma.$transaction((tx) => fn(tx as unknown as Db));
  },
};
