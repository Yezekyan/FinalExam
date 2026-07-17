import { Prisma, type Workspace, type WorkspaceMember } from "../../generated/prisma";
import { AppError } from "../../shared/errors/AppError";
import { ErrorCodes } from "../../shared/errors/errorCodes";
import { slugify, withRandomSuffix } from "../../shared/utils/slug";
import { workspacesRepository, type WorkspaceMemberWithUser } from "./workspaces.repository";
import { workspacesPolicy } from "./workspaces.policy";
import type {
  AddWorkspaceMemberRequest,
  CreateWorkspaceRequest,
  UpdateWorkspaceMemberRequest,
  UpdateWorkspaceRequest,
} from "@flowboard/contracts";

export interface WorkspaceWithMembership {
  workspace: Workspace;
  membership: WorkspaceMember;
}

function isUniqueConstraintViolation(err: unknown): err is Prisma.PrismaClientKnownRequestError {
  return err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002";
}

async function getWorkspaceForMember(
  userId: string,
  workspaceId: string
): Promise<WorkspaceWithMembership> {
  const workspace = await workspacesRepository.findWorkspaceById(workspaceId);
  if (!workspace) {
    throw new AppError(404, ErrorCodes.WORKSPACE_NOT_FOUND, "Workspace not found.");
  }
  const membership = await workspacesRepository.findMembership(workspaceId, userId);
  if (!membership) {
    throw new AppError(403, ErrorCodes.WORKSPACE_ACCESS_DENIED, "You are not a member of this workspace.");
  }
  return { workspace, membership };
}

async function generateUniqueSlug(name: string): Promise<string> {
  const base = slugify(name);
  const taken = await workspacesRepository.findWorkspaceBySlug(base);
  return taken ? withRandomSuffix(base) : base;
}

async function listWorkspaces(userId: string) {
  return workspacesRepository.findMembershipsForUser(userId);
}

async function createWorkspace(
  userId: string,
  input: CreateWorkspaceRequest
): Promise<WorkspaceWithMembership> {
  for (let attempt = 0; ; attempt++) {
    const slug = attempt === 0 ? await generateUniqueSlug(input.name) : withRandomSuffix(slugify(input.name));
    try {
      return await workspacesRepository.withTransaction(async (tx) => {
        const workspace = await workspacesRepository.createWorkspace(
          { name: input.name, slug, createdById: userId },
          tx
        );
        const membership = await workspacesRepository.addMember(
          { workspaceId: workspace.id, userId, role: "OWNER" },
          tx
        );
        return { workspace, membership };
      });
    } catch (err) {
      if (isUniqueConstraintViolation(err) && attempt === 0) {
        continue;
      }
      throw err;
    }
  }
}

async function getWorkspace(userId: string, workspaceId: string): Promise<WorkspaceWithMembership> {
  return getWorkspaceForMember(userId, workspaceId);
}

async function updateWorkspace(
  userId: string,
  workspaceId: string,
  input: UpdateWorkspaceRequest
): Promise<Workspace> {
  const { membership } = await getWorkspaceForMember(userId, workspaceId);
  workspacesPolicy.assertCanUpdateWorkspace(membership.role);
  return workspacesRepository.updateWorkspace(workspaceId, { name: input.name });
}

async function deleteWorkspace(userId: string, workspaceId: string): Promise<void> {
  const { membership } = await getWorkspaceForMember(userId, workspaceId);
  workspacesPolicy.assertCanDeleteWorkspace(membership.role);
  await workspacesRepository.deleteWorkspace(workspaceId);
}

async function listMembers(userId: string, workspaceId: string): Promise<WorkspaceMemberWithUser[]> {
  await getWorkspaceForMember(userId, workspaceId);
  return workspacesRepository.listMembers(workspaceId);
}

async function addMember(
  actorId: string,
  workspaceId: string,
  input: AddWorkspaceMemberRequest
): Promise<WorkspaceMemberWithUser> {
  const { membership: actor } = await getWorkspaceForMember(actorId, workspaceId);
  workspacesPolicy.assertCanAddMember(actor.role, input.role);

  const user = await workspacesRepository.findUserByEmail(input.email);
  if (!user) {
    throw new AppError(404, ErrorCodes.USER_NOT_FOUND, "No user with this email exists.");
  }

  try {
    const member = await workspacesRepository.addMember({
      workspaceId,
      userId: user.id,
      role: input.role,
    });
    return { ...member, user };
  } catch (err) {
    if (isUniqueConstraintViolation(err)) {
      throw new AppError(409, ErrorCodes.MEMBER_ALREADY_EXISTS, "User is already a member of this workspace.");
    }
    throw err;
  }
}

async function updateMemberRole(
  actorId: string,
  workspaceId: string,
  targetUserId: string,
  input: UpdateWorkspaceMemberRequest
): Promise<WorkspaceMemberWithUser> {
  const { membership: actor } = await getWorkspaceForMember(actorId, workspaceId);
  const target = await workspacesRepository.findMembership(workspaceId, targetUserId);
  if (!target) {
    throw new AppError(404, ErrorCodes.MEMBER_NOT_FOUND, "User is not a member of this workspace.");
  }
  workspacesPolicy.assertCanChangeMemberRole(actor.role, target.role, input.role);
  return workspacesRepository.updateMemberRole(workspaceId, targetUserId, input.role);
}

async function removeMember(actorId: string, workspaceId: string, targetUserId: string): Promise<void> {
  const { membership: actor } = await getWorkspaceForMember(actorId, workspaceId);
  const target = await workspacesRepository.findMembership(workspaceId, targetUserId);
  if (!target) {
    throw new AppError(404, ErrorCodes.MEMBER_NOT_FOUND, "User is not a member of this workspace.");
  }
  workspacesPolicy.assertCanRemoveMember(
    { userId: actorId, role: actor.role },
    { userId: targetUserId, role: target.role }
  );
  await workspacesRepository.removeMember(workspaceId, targetUserId);
}

export const workspacesService = {
  listWorkspaces,
  createWorkspace,
  getWorkspace,
  updateWorkspace,
  deleteWorkspace,
  listMembers,
  addMember,
  updateMemberRole,
  removeMember,
};
