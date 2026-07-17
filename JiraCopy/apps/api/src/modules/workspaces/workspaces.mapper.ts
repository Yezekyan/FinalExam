import type { Workspace, WorkspaceRole } from "../../generated/prisma";
import type { WorkspaceMemberWithUser } from "./workspaces.repository";
import type { WorkspaceDTO, WorkspaceMemberDTO, WorkspaceWithRoleDTO } from "./workspaces.types";

export function toWorkspaceDTO(workspace: Workspace): WorkspaceDTO {
  return {
    id: workspace.id,
    name: workspace.name,
    slug: workspace.slug,
    createdById: workspace.createdById,
    createdAt: workspace.createdAt.toISOString(),
    updatedAt: workspace.updatedAt.toISOString(),
  };
}

export function toWorkspaceWithRoleDTO(workspace: Workspace, role: WorkspaceRole): WorkspaceWithRoleDTO {
  return { ...toWorkspaceDTO(workspace), role };
}

export function toWorkspaceMemberDTO(member: WorkspaceMemberWithUser): WorkspaceMemberDTO {
  return {
    userId: member.userId,
    role: member.role,
    joinedAt: member.joinedAt.toISOString(),
    user: {
      id: member.user.id,
      email: member.user.email,
      username: member.user.username,
      displayName: member.user.displayName,
      avatarUrl: member.user.avatarUrl,
    },
  };
}
