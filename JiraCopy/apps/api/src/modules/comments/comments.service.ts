import type { ProjectMember } from "../../generated/prisma";
import { publishProjectEvent, RealtimeEvents } from "../realtime/realtime.events";
import { AppError } from "../../shared/errors/AppError";
import { ErrorCodes } from "../../shared/errors/errorCodes";
import { paginate, type PageMeta } from "../../shared/utils/pagination";
import { commentsPolicy } from "./comments.policy";
import { commentsRepository, type CommentWithAuthor } from "./comments.repository";
import type {
  CreateCommentRequest,
  ListCommentsQuery,
  UpdateCommentRequest,
} from "@flowboard/contracts";

interface IssueContext {
  issue: NonNullable<Awaited<ReturnType<typeof commentsRepository.findIssueById>>>;
  projectMembership: ProjectMember;
}

async function getIssueContext(userId: string, issueId: string): Promise<IssueContext> {
  const issue = await commentsRepository.findIssueById(issueId);
  if (!issue) {
    throw new AppError(404, ErrorCodes.ISSUE_NOT_FOUND, "Issue not found.");
  }

  const workspaceMembership = await commentsRepository.findWorkspaceMembership(
    issue.project.workspaceId,
    userId
  );
  if (!workspaceMembership) {
    throw new AppError(403, ErrorCodes.WORKSPACE_ACCESS_DENIED, "You are not a member of this workspace.");
  }

  const projectMembership = await commentsRepository.findProjectMembership(issue.projectId, userId);
  if (!projectMembership) {
    throw new AppError(403, ErrorCodes.PROJECT_ACCESS_DENIED, "You are not a member of this project.");
  }

  return { issue, projectMembership };
}

async function getCommentContext(
  userId: string,
  commentId: string
): Promise<{ comment: CommentWithAuthor } & IssueContext> {
  const comment = await commentsRepository.findCommentById(commentId);
  if (!comment) {
    throw new AppError(404, ErrorCodes.COMMENT_NOT_FOUND, "Comment not found.");
  }
  const issueContext = await getIssueContext(userId, comment.issueId);
  return { comment, ...issueContext };
}

async function listComments(
  userId: string,
  issueId: string,
  query: ListCommentsQuery
): Promise<{ items: CommentWithAuthor[]; meta: PageMeta }> {
  await getIssueContext(userId, issueId);
  const rows = await commentsRepository.listComments(issueId, query.cursor, query.limit);
  return paginate(rows, query.limit);
}

async function createComment(
  userId: string,
  issueId: string,
  input: CreateCommentRequest
): Promise<CommentWithAuthor> {
  const { issue, projectMembership } = await getIssueContext(userId, issueId);
  commentsPolicy.assertCanComment(projectMembership.role);

  const created = await commentsRepository.withTransaction(async (tx) => {
    const comment = await commentsRepository.createComment({ issueId, authorId: userId, body: input.body }, tx);
    await commentsRepository.createActivity(
      {
        workspaceId: issue.project.workspaceId,
        projectId: issue.projectId,
        issueId,
        actorId: userId,
        action: "COMMENT_ADDED",
        metadata: { commentId: comment.id },
      },
      tx
    );
    return comment;
  });

  await publishProjectEvent({
    type: RealtimeEvents.COMMENT_CREATED,
    projectId: issue.projectId,
    actorId: userId,
    actor: { id: created.author.id, displayName: created.author.displayName },
    payload: { commentId: created.id, issueId },
  });

  return created;
}

async function updateComment(
  userId: string,
  commentId: string,
  input: UpdateCommentRequest
): Promise<CommentWithAuthor> {
  const { comment, issue, projectMembership } = await getCommentContext(userId, commentId);
  commentsPolicy.assertCanEditComment(projectMembership.role, comment.authorId, userId);

  const updated = await commentsRepository.updateComment(commentId, input.body);

  await publishProjectEvent({
    type: RealtimeEvents.COMMENT_UPDATED,
    projectId: issue.projectId,
    actorId: userId,
    actor: { id: comment.author.id, displayName: comment.author.displayName },
    payload: { commentId, issueId: comment.issueId },
  });

  return updated;
}

async function deleteComment(userId: string, commentId: string): Promise<void> {
  const { comment, issue, projectMembership } = await getCommentContext(userId, commentId);
  commentsPolicy.assertCanDeleteComment(projectMembership.role, comment.authorId, userId);

  await commentsRepository.withTransaction(async (tx) => {
    await commentsRepository.softDeleteComment(commentId, tx);
    await commentsRepository.createActivity(
      {
        workspaceId: issue.project.workspaceId,
        projectId: issue.projectId,
        issueId: comment.issueId,
        actorId: userId,
        action: "COMMENT_DELETED",
        metadata: { commentId },
      },
      tx
    );
  });

  await publishProjectEvent({
    type: RealtimeEvents.COMMENT_DELETED,
    projectId: issue.projectId,
    actorId: userId,
    payload: { commentId, issueId: comment.issueId },
  });
}

export const commentsService = {
  listComments,
  createComment,
  updateComment,
  deleteComment,
};
