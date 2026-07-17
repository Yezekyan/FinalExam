import type { Project, ProjectRole } from "../../generated/prisma";
import type { BoardColumn, ProjectMemberWithUser, ProjectWithCallerMembership } from "./projects.repository";
import type {
  BoardColumnDTO,
  BoardIssueDTO,
  ProjectDTO,
  ProjectListItemDTO,
  ProjectMemberDTO,
  ProjectWithRoleDTO,
} from "./projects.types";

export function toProjectDTO(project: Project): ProjectDTO {
  return {
    id: project.id,
    workspaceId: project.workspaceId,
    name: project.name,
    key: project.key,
    description: project.description,
    createdById: project.createdById,
    createdAt: project.createdAt.toISOString(),
    updatedAt: project.updatedAt.toISOString(),
    archivedAt: project.archivedAt ? project.archivedAt.toISOString() : null,
  };
}

export function toProjectWithRoleDTO(project: Project, role: ProjectRole): ProjectWithRoleDTO {
  return { ...toProjectDTO(project), role };
}

export function toProjectListItemDTO(project: ProjectWithCallerMembership): ProjectListItemDTO {
  return { ...toProjectDTO(project), role: project.members[0]?.role ?? null };
}

export function toProjectMemberDTO(member: ProjectMemberWithUser): ProjectMemberDTO {
  return {
    userId: member.userId,
    role: member.role,
    addedById: member.addedById,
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

export function toBoardColumnDTO(column: BoardColumn, projectKey: string): BoardColumnDTO {
  return {
    id: column.id,
    name: column.name,
    color: column.color,
    position: Number(column.position),
    isDoneColumn: column.isDoneColumn,
    issues: column.issues.map((issue): BoardIssueDTO => {
      return {
        id: issue.id,
        columnId: issue.columnId,
        sequence: issue.sequence,
        key: `${projectKey}-${issue.sequence}`,
        title: issue.title,
        type: issue.type,
        priority: issue.priority,
        position: Number(issue.position),
        dueDate: issue.dueDate ? issue.dueDate.toISOString() : null,
        assignee: issue.assignee
          ? {
              id: issue.assignee.id,
              displayName: issue.assignee.displayName,
              avatarUrl: issue.assignee.avatarUrl,
            }
          : null,
        labels: issue.labels.map(({ label }) => ({
          id: label.id,
          name: label.name,
          color: label.color,
        })),
      };
    }),
  };
}
