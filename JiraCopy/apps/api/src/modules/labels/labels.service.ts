import { Prisma, type Label, type ProjectMember } from "../../generated/prisma";
import { AppError } from "../../shared/errors/AppError";
import { ErrorCodes } from "../../shared/errors/errorCodes";
import { labelsPolicy } from "./labels.policy";
import { labelsRepository } from "./labels.repository";
import type { CreateLabelRequest, UpdateLabelRequest } from "@flowboard/contracts";

function isUniqueConstraintViolation(err: unknown): err is Prisma.PrismaClientKnownRequestError {
  return err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002";
}

function duplicateLabel(): never {
  throw new AppError(409, ErrorCodes.DUPLICATE_LABEL, "A label with this name already exists in the project.");
}

async function getProjectMembership(userId: string, projectId: string): Promise<ProjectMember> {
  const project = await labelsRepository.findProjectById(projectId);
  if (!project) {
    throw new AppError(404, ErrorCodes.PROJECT_NOT_FOUND, "Project not found.");
  }
  const workspaceMembership = await labelsRepository.findWorkspaceMembership(
    project.workspaceId,
    userId
  );
  if (!workspaceMembership) {
    throw new AppError(403, ErrorCodes.WORKSPACE_ACCESS_DENIED, "You are not a member of this workspace.");
  }
  const projectMembership = await labelsRepository.findProjectMembership(projectId, userId);
  if (!projectMembership) {
    throw new AppError(403, ErrorCodes.PROJECT_ACCESS_DENIED, "You are not a member of this project.");
  }
  return projectMembership;
}

async function getLabelContext(
  userId: string,
  labelId: string
): Promise<{ label: Label; projectMembership: ProjectMember }> {
  const label = await labelsRepository.findLabelById(labelId);
  if (!label) {
    throw new AppError(404, ErrorCodes.LABEL_NOT_FOUND, "Label not found.");
  }
  const projectMembership = await getProjectMembership(userId, label.projectId);
  return { label, projectMembership };
}

async function listLabels(userId: string, projectId: string): Promise<Label[]> {
  await getProjectMembership(userId, projectId);
  return labelsRepository.listLabels(projectId);
}

async function createLabel(
  userId: string,
  projectId: string,
  input: CreateLabelRequest
): Promise<Label> {
  const membership = await getProjectMembership(userId, projectId);
  labelsPolicy.assertCanManageLabels(membership.role);

  try {
    return await labelsRepository.createLabel({ projectId, name: input.name, color: input.color });
  } catch (err) {
    if (isUniqueConstraintViolation(err)) duplicateLabel();
    throw err;
  }
}

async function updateLabel(userId: string, labelId: string, input: UpdateLabelRequest): Promise<Label> {
  const { projectMembership } = await getLabelContext(userId, labelId);
  labelsPolicy.assertCanManageLabels(projectMembership.role);

  try {
    return await labelsRepository.updateLabel(labelId, {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.color !== undefined ? { color: input.color } : {}),
    });
  } catch (err) {
    if (isUniqueConstraintViolation(err)) duplicateLabel();
    throw err;
  }
}

async function deleteLabel(userId: string, labelId: string): Promise<void> {
  const { projectMembership } = await getLabelContext(userId, labelId);
  labelsPolicy.assertCanManageLabels(projectMembership.role);
  await labelsRepository.deleteLabel(labelId);
}

export const labelsService = {
  listLabels,
  createLabel,
  updateLabel,
  deleteLabel,
};
