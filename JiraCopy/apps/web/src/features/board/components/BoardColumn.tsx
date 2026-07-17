import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { Link } from "react-router-dom";
import { IssueCard } from "../../issues/components/IssueCard";
import type { BoardColumnDTO } from "../../../types";

const BOARD_COLUMN_ISSUE_CAP = 100;

export function BoardColumn({
  projectId,
  column,
  onAddIssue,
}: {
  projectId: string;
  column: BoardColumnDTO;
  onAddIssue: (columnId: string) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: column.id });
  const headingId = `board-column-${column.id}-heading`;
  const isCapped = column.issues.length >= BOARD_COLUMN_ISSUE_CAP;

  return (
    <section
      className={["board-column", isOver && "board-column--over"].filter(Boolean).join(" ")}
      aria-labelledby={headingId}
    >
      <header className="board-column__header">
        <h3 id={headingId} className="board-column__title">
          {column.name}
          <span className="board-column__count">
            {column.issues.length}
            {isCapped ? "+" : ""}
          </span>
        </h3>
        <button
          type="button"
          className="board-column__add"
          onClick={() => onAddIssue(column.id)}
          aria-label={`Add issue to ${column.name}`}
        >
          +
        </button>
      </header>

      <div className="board-column__body" ref={setNodeRef}>
        <SortableContext
          items={column.issues.map((issue) => issue.id)}
          strategy={verticalListSortingStrategy}
        >
          {column.issues.length === 0 ? (
            <p className="board-column__empty">Drop issues here</p>
          ) : (
            <ul className="board-column__list">
              {column.issues.map((issue) => (
                <li key={issue.id}>
                  <IssueCard issue={issue} />
                </li>
              ))}
            </ul>
          )}
        </SortableContext>

        {isCapped && (
          <Link
            className="board-column__overflow-link"
            to={`/projects/${projectId}/issues?column=${column.id}`}
          >
            Showing first {BOARD_COLUMN_ISSUE_CAP} — view all in list →
          </Link>
        )}
      </div>
    </section>
  );
}
