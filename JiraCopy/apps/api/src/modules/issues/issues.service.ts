import type { Project, ProjectMember } from "../../generated/prisma";
import { publishProjectEvent, RealtimeEvents } from "../realtime/realtime.events";
import { AppError } from "../../shared/errors/AppError";
import { ErrorCodes } from "../../shared/errors/errorCodes";
import { paginate, type PageMeta } from "../../shared/utils/pagination";
import { computeInsertPosition } from "../../shared/utils/position";
import { issuesPolicy } from "./issues.policy";
import {
  issuesRepository,
  type ActivityWithActor,
  type IssueWithRelations,
  type UpdateIssueData,
} from "./issues.repository";
import type {
  CreateIssueRequest,
  ListColumnIssuesQuery,
  ListProjectIssuesQuery,
  MoveIssueRequest,
  UpdateIssueRequest,
} from "@flowboard/contracts";

export interface IssueContext {
  issue: IssueWithRelations;
  projectMembership: ProjectMember;
}

function validationError(message: string): never {
  throw new AppError(400, ErrorCodes.VALIDATION_ERROR, message);
}

async function getIssueContext(userId: string, issueId: string): Promise<IssueContext> {
  const issue = await issuesRepository.findIssueById(issueId);
  if (!issue) {
    throw new AppError(404, ErrorCodes.ISSUE_NOT_FOUND, "Issue not found.");
  }

  const workspaceMembership = await issuesRepository.findWorkspaceMembership(
    issue.project.workspaceId,
    userId
  );
  if (!workspaceMembership) {
    throw new AppError(403, ErrorCodes.WORKSPACE_ACCESS_DENIED, "You are not a member of this workspace.");
  }

  const projectMembership = await issuesRepository.findProjectMembership(issue.projectId, userId);
  if (!projectMembership) {
    throw new AppError(403, ErrorCodes.PROJECT_ACCESS_DENIED, "You are not a member of this project.");
  }

  return { issue, projectMembership };
}

async function getProjectContext(
  userId: string,
  projectId: string
): Promise<{ project: Project; projectMembership: ProjectMember }> {
  const project = await issuesRepository.findProjectById(projectId);
  if (!project) {
    throw new AppError(404, ErrorCodes.PROJECT_NOT_FOUND, "Project not found.");
  }

  const workspaceMembership = await issuesRepository.findWorkspaceMembership(
    project.workspaceId,
    userId
  );
  if (!workspaceMembership) {
    throw new AppError(403, ErrorCodes.WORKSPACE_ACCESS_DENIED, "You are not a member of this workspace.");
  }

  const projectMembership = await issuesRepository.findProjectMembership(projectId, userId);
  if (!projectMembership) {
    throw new AppError(403, ErrorCodes.PROJECT_ACCESS_DENIED, "You are not a member of this project.");
  }

  return { project, projectMembership };
}

async function assertAssigneeIsProjectMember(projectId: string, assigneeId: string): Promise<void> {
  const membership = await issuesRepository.findProjectMembership(projectId, assigneeId);
  if (!membership) {
    throw new AppError(404, ErrorCodes.MEMBER_NOT_FOUND, "Assignee must be a member of this project.");
  }
}

async function assertLabelsBelongToProject(projectId: string, labelIds: string[]): Promise<void> {
  if (labelIds.length === 0) {
    return;
  }
  const uniqueIds = new Set(labelIds);
  if (uniqueIds.size !== labelIds.length) {
    validationError("labelIds must not contain duplicates.");
  }
  const count = await issuesRepository.countLabelsInProject(labelIds, projectId);
  if (count !== labelIds.length) {
    validationError("One or more labels do not belong to this project.");
  }
}

async function createIssue(
  userId: string,
  projectId: string,
  input: CreateIssueRequest
): Promise<IssueWithRelations> {
  const { project, projectMembership } = await getProjectContext(userId, projectId);
  issuesPolicy.assertCanEditIssue(projectMembership.role);

  const column = input.columnId
    ? await issuesRepository.findColumnById(input.columnId)
    : await issuesRepository.findFirstColumn(projectId);
  if (!column || column.projectId !== projectId) {
    throw new AppError(404, ErrorCodes.COLUMN_NOT_FOUND, "Column does not belong to this project.");
  }

  if (input.assigneeId) {
    await assertAssigneeIsProjectMember(projectId, input.assigneeId);
  }
  if (input.labelIds) {
    await assertLabelsBelongToProject(projectId, input.labelIds);
  }

  const maxPosition = await issuesRepository.maxPositionInColumn(column.id);
  const position = computeInsertPosition({ beforePosition: null, afterPosition: null, maxPosition });

  const created = await issuesRepository.withTransaction(async (tx) => {
    const sequence = await issuesRepository.nextIssueSequence(projectId, tx);
    const issue = await issuesRepository.createIssue(
      {
        projectId,
        columnId: column.id,
        sequence,
        title: input.title,
        description: input.description ?? null,
        type: input.type,
        priority: input.priority,
        reporterId: userId,
        assigneeId: input.assigneeId ?? null,
        dueDate: input.dueDate ?? null,
        position,
      },
      tx
    );
    if (input.labelIds && input.labelIds.length > 0) {
      await issuesRepository.createIssueLabels(issue.id, input.labelIds, tx);
    }
    await issuesRepository.createActivity(
      {
        workspaceId: project.workspaceId,
        projectId,
        issueId: issue.id,
        actorId: userId,
        action: "ISSUE_CREATED",
        metadata: { title: issue.title, sequence },
      },
      tx
    );
    return issue;
  });

  await publishProjectEvent({
    type: RealtimeEvents.ISSUE_CREATED,
    projectId,
    actorId: userId,
    payload: { issueId: created.id, columnId: column.id },
  });

  return (await issuesRepository.findIssueById(created.id)) as IssueWithRelations;
}

async function getIssue(userId: string, issueId: string): Promise<IssueWithRelations> {
  const { issue } = await getIssueContext(userId, issueId);
  return issue;
}

async function updateIssue(
  userId: string,
  issueId: string,
  input: UpdateIssueRequest
): Promise<IssueWithRelations> {
  const { issue, projectMembership } = await getIssueContext(userId, issueId);
  issuesPolicy.assertCanEditIssue(projectMembership.role);

  if (input.assigneeId) {
    await assertAssigneeIsProjectMember(issue.projectId, input.assigneeId);
  }
  if (input.labelIds) {
    await assertLabelsBelongToProject(issue.projectId, input.labelIds);
  }

  const data: UpdateIssueData = {
    ...(input.title !== undefined ? { title: input.title } : {}),
    ...(input.description !== undefined ? { description: input.description } : {}),
    ...(input.type !== undefined ? { type: input.type } : {}),
    ...(input.priority !== undefined ? { priority: input.priority } : {}),
    ...(input.assigneeId !== undefined ? { assigneeId: input.assigneeId } : {}),
    ...(input.dueDate !== undefined ? { dueDate: input.dueDate } : {}),
  };

  await issuesRepository.withTransaction(async (tx) => {
    const result = await issuesRepository.updateIssueGuarded(issueId, input.expectedVersion, data, tx);
    if (result.count === 0) {
      throw new AppError(
        409,
        ErrorCodes.ISSUE_VERSION_CONFLICT,
        "The issue was modified by someone else. Refresh and try again."
      );
    }

    if (input.labelIds !== undefined) {
      await issuesRepository.replaceIssueLabels(issueId, input.labelIds, tx);
    }

    const activityBase = {
      workspaceId: issue.project.workspaceId,
      projectId: issue.projectId,
      issueId,
      actorId: userId,
    };

    if (input.assigneeId !== undefined && input.assigneeId !== issue.assigneeId) {
      await issuesRepository.createActivity(
        {
          ...activityBase,
          action: "ISSUE_ASSIGNED",
          metadata: { from: issue.assigneeId, to: input.assigneeId },
        },
        tx
      );
    }
    if (input.priority !== undefined && input.priority !== issue.priority) {
      await issuesRepository.createActivity(
        {
          ...activityBase,
          action: "ISSUE_PRIORITY_CHANGED",
          metadata: { from: issue.priority, to: input.priority },
        },
        tx
      );
    }

    const generallyChanged = (["title", "description", "type", "dueDate", "labelIds"] as const).filter(
      (field) => input[field] !== undefined
    );
    if (generallyChanged.length > 0) {
      await issuesRepository.createActivity(
        { ...activityBase, action: "ISSUE_UPDATED", metadata: { changed: generallyChanged } },
        tx
      );
    }
  });

  await publishProjectEvent({
    type: RealtimeEvents.ISSUE_UPDATED,
    projectId: issue.projectId,
    actorId: userId,
    payload: { issueId, columnId: issue.columnId },
  });

  return (await issuesRepository.findIssueById(issueId)) as IssueWithRelations;
}

async function moveIssue(
  userId: string,
  issueId: string,
  input: MoveIssueRequest
): Promise<IssueWithRelations> {
  const { issue, projectMembership } = await getIssueContext(userId, issueId);
  issuesPolicy.assertCanEditIssue(projectMembership.role);

  const targetColumn = await issuesRepository.findColumnById(input.targetColumnId);
  if (!targetColumn || targetColumn.projectId !== issue.projectId) {
    validationError("Target column does not belong to this project.");
  }

  async function neighborPosition(neighborId: string | undefined): Promise<number | null> {
    if (!neighborId) {
      return null;
    }
    if (neighborId === issueId) {
      validationError("An issue cannot neighbor itself.");
    }
    const neighbor = await issuesRepository.findIssueLite(neighborId);
    if (!neighbor || neighbor.columnId !== input.targetColumnId) {
      validationError("Neighbor issue is not in the target column.");
    }
    return Number(neighbor.position);
  }

  const beforePosition = await neighborPosition(input.beforeIssueId);
  const afterPosition = await neighborPosition(input.afterIssueId);
  const maxPosition =
    beforePosition === null && afterPosition === null
      ? await issuesRepository.maxPositionInColumn(input.targetColumnId)
      : null;

  const position = computeInsertPosition({ beforePosition, afterPosition, maxPosition });

  await issuesRepository.withTransaction(async (tx) => {
    await issuesRepository.moveIssue(issueId, input.targetColumnId, position, tx);
    await issuesRepository.createActivity(
      {
        workspaceId: issue.project.workspaceId,
        projectId: issue.projectId,
        issueId,
        actorId: userId,
        action: "ISSUE_MOVED",
        metadata: { fromColumnId: issue.columnId, toColumnId: input.targetColumnId },
      },
      tx
    );
  });

  await publishProjectEvent({
    type: RealtimeEvents.ISSUE_MOVED,
    projectId: issue.projectId,
    actorId: userId,
    payload: { issueId, fromColumnId: issue.columnId, toColumnId: input.targetColumnId },
  });

  return (await issuesRepository.findIssueById(issueId)) as IssueWithRelations;
}

async function deleteIssue(userId: string, issueId: string): Promise<void> {
  const { issue, projectMembership } = await getIssueContext(userId, issueId);
  issuesPolicy.assertCanDeleteIssue(projectMembership.role, issue.reporterId, userId);

  await issuesRepository.withTransaction(async (tx) => {
    await issuesRepository.softDeleteIssue(issueId, tx);
    await issuesRepository.createActivity(
      {
        workspaceId: issue.project.workspaceId,
        projectId: issue.projectId,
        issueId,
        actorId: userId,
        action: "ISSUE_DELETED",
        metadata: { title: issue.title },
      },
      tx
    );
  });

  await publishProjectEvent({
    type: RealtimeEvents.ISSUE_DELETED,
    projectId: issue.projectId,
    actorId: userId,
    payload: { issueId, columnId: issue.columnId },
  });
}

async function getIssueActivity(userId: string, issueId: string): Promise<ActivityWithActor[]> {
  await getIssueContext(userId, issueId);
  return issuesRepository.listIssueActivity(issueId);
}

async function listColumnIssues(
  userId: string,
  projectId: string,
  columnId: string,
  query: ListColumnIssuesQuery
): Promise<{ items: IssueWithRelations[]; meta: PageMeta }> {
  await getProjectContext(userId, projectId);

  const column = await issuesRepository.findColumnById(columnId);
  if (!column || column.projectId !== projectId) {
    throw new AppError(404, ErrorCodes.COLUMN_NOT_FOUND, "Column does not belong to this project.");
  }

  const rows = await issuesRepository.listColumnIssues(columnId, query.cursor, query.limit);
  return paginate(rows, query.limit);
}

async function listProjectIssues(
  userId: string,
  projectId: string,
  query: ListProjectIssuesQuery
): Promise<{ items: IssueWithRelations[]; meta: PageMeta }> {
  await getProjectContext(userId, projectId);
  const rows = await issuesRepository.listProjectIssues(projectId, query);
  return paginate(rows, query.limit);
}

export const issuesService = {
  createIssue,
  getIssue,
  updateIssue,
  moveIssue,
  deleteIssue,
  getIssueActivity,
  listColumnIssues,
  listProjectIssues,
};
