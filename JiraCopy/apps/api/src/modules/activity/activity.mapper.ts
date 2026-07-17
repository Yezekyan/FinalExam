import type { ActivityWithActor } from "./activity.repository";
import type { ProjectActivityDTO } from "./activity.types";

export function toProjectActivityDTO(activity: ActivityWithActor): ProjectActivityDTO {
  return {
    id: activity.id,
    action: activity.action,
    issueId: activity.issueId,
    actor: {
      id: activity.actor.id,
      displayName: activity.actor.displayName,
      avatarUrl: activity.actor.avatarUrl,
    },
    metadata: activity.metadata,
    createdAt: activity.createdAt.toISOString(),
  };
}
