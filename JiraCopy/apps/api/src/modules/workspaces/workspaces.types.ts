import type { WorkspaceRole } from "../../generated/prisma";

export interface WorkspaceDTO {
  id: string;
  name: string;
  slug: string;
  createdById: string;
  createdAt: string;
  updatedAt: string;
}

export interface WorkspaceWithRoleDTO extends WorkspaceDTO {
  role: WorkspaceRole;
}

export interface WorkspaceMemberDTO {
  userId: string;
  role: WorkspaceRole;
  joinedAt: string;
  user: {
    id: string;
    email: string;
    username: string;
    displayName: string;
    avatarUrl: string | null;
  };
}
