import type { Project, ProjectColumn, ProjectMember } from "../../generated/prisma";
import { AppError } from "../../shared/errors/AppError";
import { ErrorCodes } from "../../shared/errors/errorCodes";
import { POSITION_GAP } from "../../shared/utils/position";
import { columnsPolicy } from "./columns.policy";
import { columnsRepository } from "./columns.repository";
import type {
  CreateColumnRequest,
  ReorderColumnsRequest,
  UpdateColumnRequest,
} from "@flowboard/contracts";

interface ProjectContext {
  project: Project;
  projectMembership: ProjectMember;
}

function validationError(message: string): never {
  throw new AppError(400, ErrorCodes.VALIDATION_ERROR, message);
}

async function getProjectContext(userId: string, projectId: string): Promise<ProjectContext> {
  const project = await columnsRepository.findProjectById(projectId);
  if (!project) {
    throw new AppError(404, ErrorCodes.PROJECT_NOT_FOUND, "Project not found.");
  }
  const workspaceMembership = await columnsRepository.findWorkspaceMembership(
    project.workspaceId,
    userId
  );
  if (!workspaceMembership) {
    throw new AppError(403, ErrorCodes.WORKSPACE_ACCESS_DENIED, "You are not a member of this workspace.");
  }
  const projectMembership = await columnsRepository.findProjectMembership(projectId, userId);
  if (!projectMembership) {
    throw new AppError(403, ErrorCodes.PROJECT_ACCESS_DENIED, "You are not a member of this project.");
  }
  return { project, projectMembership };
}

async function getOwnedColumn(projectId: string, columnId: string): Promise<ProjectColumn> {
  const column = await columnsRepository.findColumnById(columnId);
  if (!column || column.projectId !== projectId) {
    throw new AppError(404, ErrorCodes.COLUMN_NOT_FOUND, "Column does not belong to this project.");
  }
  return column;
}

async function createColumn(
  userId: string,
  projectId: string,
  input: CreateColumnRequest
): Promise<ProjectColumn> {
  const { project, projectMembership } = await getProjectContext(userId, projectId);
  columnsPolicy.assertCanManageColumns(projectMembership.role);

  const maxPosition = await columnsRepository.maxColumnPosition(projectId);
  const position = (maxPosition ?? 0) + POSITION_GAP;

  return columnsRepository.withTransaction(async (tx) => {
    const column = await columnsRepository.createColumn(
      {
        projectId,
        name: input.name,
        color: input.color ?? null,
        position,
        isDoneColumn: input.isDoneColumn,
      },
      tx
    );
    await columnsRepository.createActivity(
      {
        workspaceId: project.workspaceId,
        projectId,
        actorId: userId,
        action: "COLUMN_CREATED",
        metadata: { name: column.name },
      },
      tx
    );
    return column;
  });
}

async function updateColumn(
  userId: string,
  projectId: string,
  columnId: string,
  input: UpdateColumnRequest
): Promise<ProjectColumn> {
  const { project, projectMembership } = await getProjectContext(userId, projectId);
  columnsPolicy.assertCanManageColumns(projectMembership.role);
  const column = await getOwnedColumn(projectId, columnId);

  return columnsRepository.withTransaction(async (tx) => {
    const updated = await columnsRepository.updateColumn(
      columnId,
      {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.color !== undefined ? { color: input.color } : {}),
        ...(input.isDoneColumn !== undefined ? { isDoneColumn: input.isDoneColumn } : {}),
      },
      tx
    );
    if (input.name !== undefined && input.name !== column.name) {
      await columnsRepository.createActivity(
        {
          workspaceId: project.workspaceId,
          projectId,
          actorId: userId,
          action: "COLUMN_RENAMED",
          metadata: { from: column.name, to: input.name },
        },
        tx
      );
    }
    return updated;
  });
}

async function reorderColumns(
  userId: string,
  projectId: string,
  input: ReorderColumnsRequest
): Promise<ProjectColumn[]> {
  const { projectMembership } = await getProjectContext(userId, projectId);
  columnsPolicy.assertCanManageColumns(projectMembership.role);

  const existing = await columnsRepository.listColumns(projectId);
  const existingIds = new Set(existing.map((c) => c.id));
  const submittedIds = new Set(input.columnIds);
  if (
    submittedIds.size !== input.columnIds.length ||
    existingIds.size !== submittedIds.size ||
    input.columnIds.some((id) => !existingIds.has(id))
  ) {
    validationError("columnIds must contain every column of this project exactly once.");
  }

  await columnsRepository.withTransaction(async (tx) => {
    for (const [index, columnId] of input.columnIds.entries()) {
      await columnsRepository.updateColumn(columnId, { position: POSITION_GAP * (index + 1) }, tx);
    }
  });

  return columnsRepository.listColumns(projectId);
}

async function deleteColumn(
  userId: string,
  projectId: string,
  columnId: string,
  moveIssuesTo: string | undefined
): Promise<void> {
  const { project, projectMembership } = await getProjectContext(userId, projectId);
  columnsPolicy.assertCanManageColumns(projectMembership.role);
  const column = await getOwnedColumn(projectId, columnId);

  const totalColumns = await columnsRepository.countColumns(projectId);
  if (totalColumns <= 1) {
    validationError("Cannot delete the only column of a project.");
  }

  const visibleIssues = await columnsRepository.countVisibleIssues(columnId);
  if (visibleIssues > 0 && !moveIssuesTo) {
    throw new AppError(
      409,
      ErrorCodes.COLUMN_NOT_EMPTY,
      "Column still contains issues. Pass moveIssuesTo to reparent them."
    );
  }

  let target: ProjectColumn;
  if (moveIssuesTo) {
    if (moveIssuesTo === columnId) {
      validationError("moveIssuesTo must name a different column.");
    }
    target = await getOwnedColumn(projectId, moveIssuesTo);
  } else {
    const [fallback] = (await columnsRepository.listColumns(projectId)).filter((c) => c.id !== columnId);
    target = fallback;
  }

  const minMoved = await columnsRepository.minIssuePositionIncludingDeleted(columnId);
  const maxTarget = await columnsRepository.maxVisibleIssuePosition(target.id);
  const offset = minMoved === null ? 0 : (maxTarget ?? 0) + POSITION_GAP - minMoved;

  await columnsRepository.withTransaction(async (tx) => {
    if (minMoved !== null) {
      await columnsRepository.reparentIssues(columnId, target.id, offset, tx);
    }
    await columnsRepository.deleteColumn(columnId, tx);
    await columnsRepository.createActivity(
      {
        workspaceId: project.workspaceId,
        projectId,
        actorId: userId,
        action: "COLUMN_DELETED",
        metadata: { name: column.name, movedIssuesTo: minMoved !== null ? target.id : null },
      },
      tx
    );
  });
}

export const columnsService = {
  createColumn,
  updateColumn,
  reorderColumns,
  deleteColumn,
};
