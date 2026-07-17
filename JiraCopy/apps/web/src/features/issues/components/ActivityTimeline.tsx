import { formatAbsoluteTime, formatRelativeTime } from "../../../lib/format";
import type { ActivityDTO } from "../../../types";

const PRIORITY_LABEL: Record<string, string> = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
  URGENT: "Urgent",
};

const FIELD_LABEL: Record<string, string> = {
  title: "title",
  description: "description",
  type: "type",
  dueDate: "due date",
  labelIds: "labels",
};

function describeActivity(activity: ActivityDTO): string {
  const metadata = (activity.metadata ?? {}) as Record<string, unknown>;

  switch (activity.action) {
    case "ISSUE_CREATED":
      return "created this issue";
    case "ISSUE_UPDATED": {
      const changed = Array.isArray(metadata.changed) ? (metadata.changed as string[]) : [];
      if (changed.length === 0) {
        return "updated this issue";
      }
      return `updated ${changed.map((field) => FIELD_LABEL[field] ?? field).join(", ")}`;
    }
    case "ISSUE_MOVED":
      return "moved this issue to another column";
    case "ISSUE_DELETED":
      return "deleted this issue";
    case "ISSUE_ASSIGNED":
      return metadata.to ? "changed the assignee" : "unassigned this issue";
    case "ISSUE_PRIORITY_CHANGED": {
      const to = typeof metadata.to === "string" ? PRIORITY_LABEL[metadata.to] ?? metadata.to : "?";
      return `changed priority to ${to}`;
    }
    case "COMMENT_ADDED":
      return "added a comment";
    case "COMMENT_DELETED":
      return "deleted a comment";
    default:
      return activity.action.toLowerCase().replaceAll("_", " ");
  }
}

export function ActivityTimeline({ activity }: { activity: ActivityDTO[] }) {
  if (activity.length === 0) {
    return <p className="activity-timeline__empty">No activity yet.</p>;
  }

  return (
    <ul className="activity-timeline">
      {activity.map((entry) => (
        <li key={entry.id} className="activity-entry">
          <span className="activity-entry__actor">{entry.actor.displayName}</span>{" "}
          <span className="activity-entry__action">{describeActivity(entry)}</span>
          <span className="activity-entry__time" title={formatAbsoluteTime(entry.createdAt)}>
            {formatRelativeTime(entry.createdAt)}
          </span>
        </li>
      ))}
    </ul>
  );
}
