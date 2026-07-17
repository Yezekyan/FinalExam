import type { User } from "../../generated/prisma";
import type { ActivityWithActor, IssueWithRelations } from "./issues.repository";
import type { ActivityDTO, IssueDTO, UserSummaryDTO } from "./issues.types";

function toUserSummaryDTO(user: Pick<User, "id" | "displayName" | "avatarUrl">): UserSummaryDTO {
  return { id: user.id, displayName: user.displayName, avatarUrl: user.avatarUrl };
}

export function toIssueDTO(issue: IssueWithRelations): IssueDTO {
  return {
    id: issue.id,
    projectId: issue.projectId,
    columnId: issue.columnId,
    sequence: issue.sequence,
    key: `${issue.project.key}-${issue.sequence}`,
    title: issue.title,
    description: issue.description,
    type: issue.type,
    priority: issue.priority,
    position: Number(issue.position),
    version: issue.version,
    dueDate: issue.dueDate ? issue.dueDate.toISOString() : null,
    reporter: toUserSummaryDTO(issue.reporter),
    assignee: issue.assignee ? toUserSummaryDTO(issue.assignee) : null,
    labels: issue.labels.map(({ label }) => ({ id: label.id, name: label.name, color: label.color })),
    createdAt: issue.createdAt.toISOString(),
    updatedAt: issue.updatedAt.toISOString(),
  };
}

export function toActivityDTO(activity: ActivityWithActor): ActivityDTO {
  return {
    id: activity.id,
    action: activity.action,
    actor: toUserSummaryDTO(activity.actor),
    metadata: activity.metadata,
    createdAt: activity.createdAt.toISOString(),
  };
}
