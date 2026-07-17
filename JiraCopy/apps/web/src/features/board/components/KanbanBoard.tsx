import { useState } from "react";
import {
  closestCorners,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { useQueryClient } from "@tanstack/react-query";
import type { MoveIssueRequest } from "@flowboard/contracts";
import { getApiErrorMessage } from "../../../lib/apiClient";
import { queryKeys } from "../../../lib/queryClient";
import type { BoardColumnDTO, BoardDTO, BoardIssueDTO } from "../../../types";
import { IssueCardStatic } from "../../issues/components/IssueCard";
import { useMoveIssue } from "../../issues/hooks/useIssues";
import { BoardColumn } from "./BoardColumn";

function findColumnOf(columns: BoardColumnDTO[], issueId: string): BoardColumnDTO | undefined {
  return columns.find((column) => column.issues.some((issue) => issue.id === issueId));
}

interface PlannedMove {
  sourceColumn: BoardColumnDTO;
  targetColumn: BoardColumnDTO;
  targetIds: string[];
  body: MoveIssueRequest;
}

function planMove(board: BoardDTO, activeId: string, overId: string): PlannedMove | null {
  const sourceColumn = findColumnOf(board.columns, activeId);
  if (!sourceColumn) {
    return null;
  }

  const targetColumn =
    board.columns.find((column) => column.id === overId) ?? findColumnOf(board.columns, overId);
  if (!targetColumn) {
    return null;
  }

  const droppedOnColumnItself = board.columns.some((column) => column.id === overId);
  const overIssueId = droppedOnColumnItself ? null : overId;

  const targetIds = targetColumn.issues.map((issue) => issue.id).filter((id) => id !== activeId);
  const insertIndex = overIssueId ? Math.max(targetIds.indexOf(overIssueId), 0) : targetIds.length;
  targetIds.splice(insertIndex, 0, activeId);

  const body: MoveIssueRequest = {
    targetColumnId: targetColumn.id,
    beforeIssueId: insertIndex > 0 ? targetIds[insertIndex - 1] : undefined,
    afterIssueId: insertIndex < targetIds.length - 1 ? targetIds[insertIndex + 1] : undefined,
  };

  return { sourceColumn, targetColumn, targetIds, body };
}

function applyPlannedMove(board: BoardDTO, activeId: string, plan: PlannedMove): BoardDTO {
  const { sourceColumn, targetColumn, targetIds } = plan;
  const movedIssue = sourceColumn.issues.find((issue) => issue.id === activeId);
  if (!movedIssue) {
    return board;
  }
  const relocated: BoardIssueDTO = { ...movedIssue, columnId: targetColumn.id };

  const columns = board.columns.map((column) => {
    if (column.id === targetColumn.id) {
      const byId = new Map(column.issues.map((issue) => [issue.id, issue]));
      byId.set(activeId, relocated);
      return {
        ...column,
        issues: targetIds
          .map((id) => byId.get(id))
          .filter((issue): issue is BoardIssueDTO => issue !== undefined),
      };
    }
    if (column.id === sourceColumn.id) {
      return { ...column, issues: column.issues.filter((issue) => issue.id !== activeId) };
    }
    return column;
  });

  return { ...board, columns };
}

export function KanbanBoard({
  projectId,
  board,
  onAddIssue,
}: {
  projectId: string;
  board: BoardDTO;
  onAddIssue: (columnId: string) => void;
}) {
  const queryClient = useQueryClient();
  const moveIssueMutation = useMoveIssue();
  const [activeIssue, setActiveIssue] = useState<BoardIssueDTO | null>(null);
  const [moveError, setMoveError] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  function issueKey(issueId: string): string {
    return findColumnOf(board.columns, issueId)?.issues.find((issue) => issue.id === issueId)?.key
      ?? issueId;
  }

  function columnName(overId: string): string {
    return (
      (board.columns.find((column) => column.id === overId) ?? findColumnOf(board.columns, overId))
        ?.name ?? "the board"
    );
  }

  const announcements: Announcements = {
    onDragStart({ active }) {
      return `Picked up issue ${issueKey(String(active.id))}.`;
    },
    onDragOver({ active, over }) {
      if (!over) {
        return `Issue ${issueKey(String(active.id))} is no longer over a droppable column.`;
      }
      return `Issue ${issueKey(String(active.id))} is over column ${columnName(String(over.id))}.`;
    },
    onDragEnd({ active, over }) {
      if (!over) {
        return `Issue ${issueKey(String(active.id))} was dropped outside any column; no change made.`;
      }
      return `Issue ${issueKey(String(active.id))} was moved to column ${columnName(String(over.id))}.`;
    },
    onDragCancel({ active }) {
      return `Moving issue ${issueKey(String(active.id))} was cancelled.`;
    },
  };

  function handleDragStart(event: DragStartEvent) {
    const activeId = String(event.active.id);
    const column = findColumnOf(board.columns, activeId);
    setActiveIssue(column?.issues.find((issue) => issue.id === activeId) ?? null);
  }

  async function handleDragEnd(event: DragEndEvent) {
    setActiveIssue(null);
    const { active, over } = event;
    if (!over || String(active.id) === String(over.id)) {
      return;
    }

    const activeId = String(active.id);
    const overId = String(over.id);
    const plan = planMove(board, activeId, overId);
    if (!plan) {
      return;
    }
    const { sourceColumn, targetColumn, targetIds, body } = plan;

    if (sourceColumn.id === targetColumn.id) {
      const unchanged = targetIds.every((id, index) => id === sourceColumn.issues[index]?.id);
      if (unchanged) {
        return;
      }
    }

    const optimisticBoard = applyPlannedMove(board, activeId, plan);
    const queryKey = queryKeys.projects.board(projectId);

    await queryClient.cancelQueries({ queryKey });
    const snapshot = queryClient.getQueryData<BoardDTO>(queryKey);
    queryClient.setQueryData(queryKey, optimisticBoard);
    setMoveError(null);

    try {
      await moveIssueMutation.mutateAsync({ issueId: activeId, body });
      await queryClient.invalidateQueries({ queryKey });
    } catch (err) {
      queryClient.setQueryData(queryKey, snapshot);
      setMoveError(getApiErrorMessage(err));
    }
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      accessibility={{ announcements }}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={() => setActiveIssue(null)}
    >
      <div className="board">
        {moveError && (
          <p className="form-error board__error" role="alert">
            {moveError}
            <button
              type="button"
              className="board__error-dismiss"
              onClick={() => setMoveError(null)}
              aria-label="Dismiss error"
            >
              &times;
            </button>
          </p>
        )}
        <div className="board__columns">
          {board.columns.map((column) => (
            <BoardColumn
              key={column.id}
              projectId={projectId}
              column={column}
              onAddIssue={onAddIssue}
            />
          ))}
        </div>
      </div>
      <DragOverlay>{activeIssue ? <IssueCardStatic issue={activeIssue} /> : null}</DragOverlay>
    </DndContext>
  );
}
