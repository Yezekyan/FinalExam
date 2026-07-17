import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useUiStore } from "../../../stores/uiStore";
import type { BoardIssueDTO, Priority } from "../../../types";

const PRIORITY_LABEL: Record<Priority, string> = {
  LOW: "Low",
  MEDIUM: "Med",
  HIGH: "High",
  URGENT: "Urgent",
};

function CardBody({ issue }: { issue: BoardIssueDTO }) {
  return (
    <>
      <div className="issue-card__top">
        <span className="issue-card__key">{issue.key}</span>
        <span
          className={`issue-card__priority issue-card__priority--${issue.priority.toLowerCase()}`}
        >
          {PRIORITY_LABEL[issue.priority]}
        </span>
      </div>
      <p className="issue-card__title">{issue.title}</p>
      {issue.assignee && (
        <div className="issue-card__footer">
          <span className="issue-card__avatar" aria-hidden="true">
            {issue.assignee.displayName.charAt(0).toUpperCase()}
          </span>
          <span className="issue-card__assignee-name">{issue.assignee.displayName}</span>
        </div>
      )}
    </>
  );
}

export function IssueCard({ issue }: { issue: BoardIssueDTO }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: issue.id,
  });
  const openIssueDrawer = useUiStore((state) => state.openIssueDrawer);

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <article
      ref={setNodeRef}
      style={style}
      className={[
        "issue-card",
        `issue-card--priority-${issue.priority.toLowerCase()}`,
        isDragging && "issue-card--lifted",
      ]
        .filter(Boolean)
        .join(" ")}
      aria-label={`${issue.key}: ${issue.title}. Priority ${PRIORITY_LABEL[issue.priority]}.${
        issue.assignee ? ` Assigned to ${issue.assignee.displayName}.` : ""
      }`}
      onClick={() => openIssueDrawer(issue.id)}
      {...attributes}
      {...listeners}
    >
      <CardBody issue={issue} />
    </article>
  );
}

export function IssueCardStatic({ issue }: { issue: BoardIssueDTO }) {
  return (
    <article
      className={`issue-card issue-card--priority-${issue.priority.toLowerCase()} issue-card--overlay`}
    >
      <CardBody issue={issue} />
    </article>
  );
}
