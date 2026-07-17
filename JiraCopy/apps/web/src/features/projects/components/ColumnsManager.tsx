import { useState } from "react";
import type { CreateColumnRequest } from "@flowboard/contracts";
import { Button, Input, Modal } from "../../../components/ui";
import { getApiErrorMessage } from "../../../lib/apiClient";
import type { BoardColumnDTO } from "../../../types";
import {
  useCreateColumn,
  useDeleteColumn,
  useReorderColumns,
  useUpdateColumn,
} from "../hooks/useProjects";

function DeleteColumnDialog({
  column,
  otherColumns,
  projectId,
  onClose,
}: {
  column: BoardColumnDTO;
  otherColumns: BoardColumnDTO[];
  projectId: string;
  onClose: () => void;
}) {
  const deleteColumnMutation = useDeleteColumn(projectId);
  const hasIssues = column.issues.length > 0;
  const [moveIssuesTo, setMoveIssuesTo] = useState(otherColumns[0]?.id ?? "");

  const handleDelete = async () => {
    const deleted = await deleteColumnMutation
      .mutateAsync({ columnId: column.id, moveIssuesTo: hasIssues ? moveIssuesTo : undefined })
      .catch(() => null);
    if (deleted !== null) {
      onClose();
    }
  };

  return (
    <Modal title={`Delete "${column.name}"`} onClose={onClose}>
      <div className="confirm-dialog">
        {hasIssues ? (
          <>
            <p className="confirm-dialog__message">
              This column still contains issues. Choose where they should move.
            </p>
            <div className="field">
              <label className="field__label" htmlFor="delete-column-target">
                Move issues to
              </label>
              <select
                id="delete-column-target"
                className="input"
                value={moveIssuesTo}
                onChange={(event) => setMoveIssuesTo(event.target.value)}
              >
                {otherColumns.map((other) => (
                  <option key={other.id} value={other.id}>
                    {other.name}
                  </option>
                ))}
              </select>
            </div>
          </>
        ) : (
          <p className="confirm-dialog__message">
            The column is empty and will be removed from the board.
          </p>
        )}

        {deleteColumnMutation.isError && (
          <p className="form-error" role="alert">
            {getApiErrorMessage(deleteColumnMutation.error)}
          </p>
        )}

        <div className="confirm-dialog__actions">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={handleDelete}
            isLoading={deleteColumnMutation.isPending}
            disabled={hasIssues && otherColumns.length === 0}
          >
            Delete column
          </Button>
        </div>
      </div>
    </Modal>
  );
}

export function ColumnsManager({
  projectId,
  columns,
  canManage,
}: {
  projectId: string;
  columns: BoardColumnDTO[];
  canManage: boolean;
}) {
  const createColumnMutation = useCreateColumn(projectId);
  const updateColumnMutation = useUpdateColumn(projectId);
  const reorderColumnsMutation = useReorderColumns(projectId);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const [newName, setNewName] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<BoardColumnDTO | null>(null);

  const startRename = (column: BoardColumnDTO) => {
    setEditingId(column.id);
    setEditingName(column.name);
  };

  const commitRename = async () => {
    if (!editingId) return;
    const trimmed = editingName.trim();
    const current = columns.find((column) => column.id === editingId);
    if (trimmed && current && trimmed !== current.name) {
      const ok = await updateColumnMutation
        .mutateAsync({ columnId: editingId, input: { name: trimmed } })
        .catch(() => null);
      if (ok === null) return;
    }
    setEditingId(null);
  };

  const move = (index: number, direction: -1 | 1) => {
    const ids = columns.map((column) => column.id);
    const [moved] = ids.splice(index, 1);
    ids.splice(index + direction, 0, moved);
    reorderColumnsMutation.mutate(ids);
  };

  const handleCreate = async (event: React.FormEvent) => {
    event.preventDefault();
    const input: CreateColumnRequest = { name: newName.trim(), isDoneColumn: false };
    if (!input.name) return;
    const created = await createColumnMutation.mutateAsync(input).catch(() => null);
    if (created) {
      setNewName("");
    }
  };

  return (
    <div className="settings-columns">
      <ul className="settings-columns__list">
        {columns.map((column, index) => (
          <li key={column.id} className="settings-columns__row">
            {editingId === column.id ? (
              <form
                className="settings-columns__rename"
                onSubmit={(event) => {
                  event.preventDefault();
                  void commitRename();
                }}
              >
                <Input
                  value={editingName}
                  onChange={(event) => setEditingName(event.target.value)}
                  aria-label={`Rename column ${column.name}`}
                  autoFocus
                />
                <Button type="submit" isLoading={updateColumnMutation.isPending}>
                  Save
                </Button>
                <Button variant="secondary" onClick={() => setEditingId(null)}>
                  Cancel
                </Button>
              </form>
            ) : (
              <>
                <span className="settings-columns__name">
                  {column.name}
                  {column.isDoneColumn && <span className="badge">Done column</span>}
                  <span className="settings-columns__count">
                    {column.issues.length}
                    {column.issues.length === 100 ? "+" : ""} issues
                  </span>
                </span>
                {canManage && (
                  <span className="settings-columns__actions">
                    <Button
                      variant="secondary"
                      onClick={() => move(index, -1)}
                      disabled={index === 0 || reorderColumnsMutation.isPending}
                      aria-label={`Move ${column.name} up`}
                    >
                      ↑
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() => move(index, 1)}
                      disabled={index === columns.length - 1 || reorderColumnsMutation.isPending}
                      aria-label={`Move ${column.name} down`}
                    >
                      ↓
                    </Button>
                    <Button variant="secondary" onClick={() => startRename(column)}>
                      Rename
                    </Button>
                    <Button
                      variant="destructive"
                      onClick={() => setDeleteTarget(column)}
                      disabled={columns.length === 1}
                    >
                      Delete
                    </Button>
                  </span>
                )}
              </>
            )}
          </li>
        ))}
      </ul>

      {(updateColumnMutation.isError || reorderColumnsMutation.isError) && (
        <p className="form-error" role="alert">
          {getApiErrorMessage(updateColumnMutation.error ?? reorderColumnsMutation.error)}
        </p>
      )}

      {canManage && (
        <form className="settings-inline-form" onSubmit={handleCreate}>
          <Input
            value={newName}
            onChange={(event) => setNewName(event.target.value)}
            placeholder="New column name"
            aria-label="New column name"
          />
          <Button type="submit" isLoading={createColumnMutation.isPending} disabled={!newName.trim()}>
            Add column
          </Button>
          {createColumnMutation.isError && (
            <p className="form-error" role="alert">
              {getApiErrorMessage(createColumnMutation.error)}
            </p>
          )}
        </form>
      )}

      {deleteTarget && (
        <DeleteColumnDialog
          column={deleteTarget}
          otherColumns={columns.filter((column) => column.id !== deleteTarget.id)}
          projectId={projectId}
          onClose={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
}
