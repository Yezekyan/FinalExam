import type { IssueType, Priority, ProjectRole } from "../../generated/prisma";

export interface ProjectDTO {
  id: string;
  workspaceId: string;
  name: string;
  key: string;
  description: string | null;
  createdById: string;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
}

export interface ProjectListItemDTO extends ProjectDTO {
  role: ProjectRole | null;
}

export interface ProjectWithRoleDTO extends ProjectDTO {
  role: ProjectRole;
}

export interface ProjectMemberDTO {
  userId: string;
  role: ProjectRole;
  addedById: string;
  joinedAt: string;
  user: {
    id: string;
    email: string;
    username: string;
    displayName: string;
    avatarUrl: string | null;
  };
}

export interface BoardIssueDTO {
  id: string;
  columnId: string;
  sequence: number;
  key: string;
  title: string;
  type: IssueType;
  priority: Priority;
  position: number;
  dueDate: string | null;
  assignee: { id: string; displayName: string; avatarUrl: string | null } | null;
  labels: { id: string; name: string; color: string }[];
}

export interface BoardColumnDTO {
  id: string;
  name: string;
  color: string | null;
  position: number;
  isDoneColumn: boolean;
  issues: BoardIssueDTO[];
}

export interface BoardDTO {
  project: ProjectWithRoleDTO;
  columns: BoardColumnDTO[];
}
