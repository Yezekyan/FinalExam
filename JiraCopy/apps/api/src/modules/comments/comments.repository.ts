import type { Activity, ActivityAction, Prisma, WorkspaceMember, ProjectMember } from "../../generated/prisma";
import { prisma } from "../../database/prisma";

type Db = typeof prisma;

const COMMENT_INCLUDE = {
  author: true,
} satisfies Prisma.CommentInclude;

export type CommentWithAuthor = Prisma.CommentGetPayload<{ include: typeof COMMENT_INCLUDE }>;

export const commentsRepository = {
  findIssueById(id: string, db: Db = prisma) {
    return db.issue.findUnique({ where: { id }, include: { project: true } });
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

  findCommentById(id: string, db: Db = prisma): Promise<CommentWithAuthor | null> {
    return db.comment.findUnique({ where: { id }, include: COMMENT_INCLUDE });
  },

  listComments(
    issueId: string,
    cursor: string | undefined,
    limit: number,
    db: Db = prisma
  ): Promise<CommentWithAuthor[]> {
    return db.comment.findMany({
      where: { issueId, deletedAt: null },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      take: limit + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      include: COMMENT_INCLUDE,
    });
  },

  createComment(
    data: { issueId: string; authorId: string; body: string },
    db: Db = prisma
  ): Promise<CommentWithAuthor> {
    return db.comment.create({ data, include: COMMENT_INCLUDE });
  },

  updateComment(id: string, body: string, db: Db = prisma): Promise<CommentWithAuthor> {
    return db.comment.update({ where: { id }, data: { body }, include: COMMENT_INCLUDE });
  },

  softDeleteComment(id: string, db: Db = prisma) {
    return db.comment.update({ where: { id }, data: { deletedAt: new Date() } });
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

  withTransaction<T>(fn: (tx: Db) => Promise<T>): Promise<T> {
    return prisma.$transaction((tx) => fn(tx as unknown as Db));
  },
};
