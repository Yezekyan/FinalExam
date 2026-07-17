import { Prisma, type Project, type ProjectMember, type WorkspaceMember } from "../../generated/prisma";
import { AppError } from "../../shared/errors/AppError";
import { ErrorCodes } from "../../shared/errors/errorCodes";
import { generateProjectKey, withKeySuffix } from "../../shared/utils/projectKey";
import { projectsPolicy } from "./projects.policy";
import {
  projectsRepository,
  type BoardColumn,
  type ProjectMemberWithUser,
  type ProjectWithCallerMembership,
} from "./projects.repository";
import type {
  AddProjectMemberRequest,
  CreateProjectRequest,
  UpdateProjectMemberRequest,
  UpdateProjectRequest,
} from "@flowboard/contracts";

const DEFAULT_COLUMNS = [
  { name: "Todo", position: 1000, isDoneColumn: false },
  { name: "In Progress", position: 2000, isDoneColumn: false },
  { name: "In Review", position: 3000, isDoneColumn: false },
  { name: "Done", position: 4000, isDoneColumn: true },
];

const MAX_KEY_ATTEMPTS = 5;

export interface ProjectContext {
  project: Project;
  workspaceMembership: WorkspaceMember;
  projectMembership: ProjectMember;
}

function isUniqueConstraintViolation(err: unknown): err is Prisma.PrismaClientKnownRequestError {
  return err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002";
}

async function getProjectContext(userId: string, projectId: string): Promise<ProjectContext> {
  const project = await projectsRepository.findProjectById(projectId);
  if (!project) {
    throw new AppError(404, ErrorCodes.PROJECT_NOT_FOUND, "Project not found.");
  }

  const workspaceMembership = await projectsRepository.findWorkspaceMembership(
    project.workspaceId,
    userId
  );
  if (!workspaceMembership) {
    throw new AppError(403, ErrorCodes.WORKSPACE_ACCESS_DENIED, "You are not a member of this workspace.");
  }

  const projectMembership = await projectsRepository.findProjectMembership(projectId, userId);
  if (!projectMembership) {
    throw new AppError(403, ErrorCodes.PROJECT_ACCESS_DENIED, "You are not a member of this project.");
  }

  return { project, workspaceMembership, projectMembership };
}

async function getWorkspaceMembership(userId: string, workspaceId: string): Promise<WorkspaceMember> {
  const workspace = await projectsRepository.findWorkspaceById(workspaceId);
  if (!workspace) {
    throw new AppError(404, ErrorCodes.WORKSPACE_NOT_FOUND, "Workspace not found.");
  }
  const membership = await projectsRepository.findWorkspaceMembership(workspaceId, userId);
  if (!membership) {
    throw new AppError(403, ErrorCodes.WORKSPACE_ACCESS_DENIED, "You are not a member of this workspace.");
  }
  return membership;
}

async function listProjects(
  userId: string,
  workspaceId: string
): Promise<ProjectWithCallerMembership[]> {
  await getWorkspaceMembership(userId, workspaceId);
  return projectsRepository.findProjectsInWorkspace(workspaceId, userId);
}

async function createProject(
  userId: string,
  workspaceId: string,
  input: CreateProjectRequest
): Promise<{ project: Project; membership: ProjectMember }> {
  const workspaceMembership = await getWorkspaceMembership(userId, workspaceId);
  projectsPolicy.assertCanCreateProject(workspaceMembership.role);

  const baseKey = input.key ?? generateProjectKey(input.name);

  for (let attempt = 0; attempt < MAX_KEY_ATTEMPTS; attempt++) {
    const key = attempt === 0 ? baseKey : withKeySuffix(baseKey, attempt);
    try {
      return await projectsRepository.withTransaction(async (tx) => {
        const project = await projectsRepository.createProject(
          {
            workspaceId,
            name: input.name,
            key,
            description: input.description ?? null,
            createdById: userId,
          },
          tx
        );
        const membership = await projectsRepository.addMember(
          { projectId: project.id, userId, role: "PROJECT_ADMIN", addedById: userId },
          tx
        );
        await projectsRepository.createColumns(
          DEFAULT_COLUMNS.map((column) => ({ projectId: project.id, ...column })),
          tx
        );
        return { project, membership };
      });
    } catch (err) {
      if (isUniqueConstraintViolation(err) && !input.key) {
        continue;
      }
      if (isUniqueConstraintViolation(err)) {
        throw new AppError(
          409,
          ErrorCodes.DUPLICATE_PROJECT_KEY,
          "A project with this key already exists in the workspace."
        );
      }
      throw err;
    }
  }
  throw new AppError(
    409,
    ErrorCodes.DUPLICATE_PROJECT_KEY,
    "Could not generate a unique project key. Provide one explicitly."
  );
}

async function getProject(userId: string, projectId: string): Promise<ProjectContext> {
  return getProjectContext(userId, projectId);
}

async function updateProject(
  userId: string,
  projectId: string,
  input: UpdateProjectRequest
): Promise<Project> {
  const { projectMembership } = await getProjectContext(userId, projectId);
  projectsPolicy.assertCanManageProject(projectMembership.role);
  return projectsRepository.updateProject(projectId, {
    ...(input.name !== undefined ? { name: input.name } : {}),
    ...(input.description !== undefined ? { description: input.description } : {}),
  });
}

async function deleteProject(userId: string, projectId: string): Promise<void> {
  const { projectMembership } = await getProjectContext(userId, projectId);
  projectsPolicy.assertCanManageProject(projectMembership.role);
  await projectsRepository.deleteProject(projectId);
}

async function listMembers(userId: string, projectId: string): Promise<ProjectMemberWithUser[]> {
  await getProjectContext(userId, projectId);
  return projectsRepository.listMembers(projectId);
}

async function addMember(
  actorId: string,
  projectId: string,
  input: AddProjectMemberRequest
): Promise<ProjectMemberWithUser> {
  const { project, projectMembership: actor } = await getProjectContext(actorId, projectId);
  projectsPolicy.assertCanManageProject(actor.role);

  const targetWorkspaceMembership = await projectsRepository.findWorkspaceMembership(
    project.workspaceId,
    input.userId
  );
  if (!targetWorkspaceMembership) {
    throw new AppError(404, ErrorCodes.MEMBER_NOT_FOUND, "User is not a member of this workspace.");
  }

  try {
    return await projectsRepository.addMember({
      projectId,
      userId: input.userId,
      role: input.role,
      addedById: actorId,
    });
  } catch (err) {
    if (isUniqueConstraintViolation(err)) {
      throw new AppError(409, ErrorCodes.MEMBER_ALREADY_EXISTS, "User is already a member of this project.");
    }
    throw err;
  }
}

async function assertNotLastAdmin(projectId: string, message: string): Promise<void> {
  const adminCount = await projectsRepository.countAdmins(projectId);
  if (adminCount <= 1) {
    throw new AppError(409, ErrorCodes.LAST_PROJECT_ADMIN, message);
  }
}

async function updateMemberRole(
  actorId: string,
  projectId: string,
  targetUserId: string,
  input: UpdateProjectMemberRequest
): Promise<ProjectMemberWithUser> {
  const { projectMembership: actor } = await getProjectContext(actorId, projectId);
  projectsPolicy.assertCanManageProject(actor.role);

  const target = await projectsRepository.findProjectMembership(projectId, targetUserId);
  if (!target) {
    throw new AppError(404, ErrorCodes.MEMBER_NOT_FOUND, "User is not a member of this project.");
  }

  if (target.role === "PROJECT_ADMIN" && input.role !== "PROJECT_ADMIN") {
    await assertNotLastAdmin(projectId, "Cannot demote the last project admin.");
  }

  return projectsRepository.updateMemberRole(projectId, targetUserId, input.role);
}

async function removeMember(actorId: string, projectId: string, targetUserId: string): Promise<void> {
  const { projectMembership: actor } = await getProjectContext(actorId, projectId);

  const target = await projectsRepository.findProjectMembership(projectId, targetUserId);
  if (!target) {
    throw new AppError(404, ErrorCodes.MEMBER_NOT_FOUND, "User is not a member of this project.");
  }

  projectsPolicy.assertCanRemoveMember(
    { userId: actorId, role: actor.role },
    { userId: targetUserId }
  );

  if (target.role === "PROJECT_ADMIN") {
    await assertNotLastAdmin(projectId, "Cannot remove the last project admin.");
  }

  await projectsRepository.removeMember(projectId, targetUserId);
}

async function getBoard(
  userId: string,
  projectId: string
): Promise<{ context: ProjectContext; columns: BoardColumn[] }> {
  const context = await getProjectContext(userId, projectId);
  const columns = await projectsRepository.getBoardColumns(projectId);
  return { context, columns };
}

export const projectsService = {
  listProjects,
  createProject,
  getProject,
  updateProject,
  deleteProject,
  listMembers,
  addMember,
  updateMemberRole,
  removeMember,
  getBoard,
};
