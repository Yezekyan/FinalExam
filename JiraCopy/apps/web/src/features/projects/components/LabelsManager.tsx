import { useState } from "react";
import { Button, ConfirmDialog, Input } from "../../../components/ui";
import { getApiErrorMessage } from "../../../lib/apiClient";
import type { LabelDTO } from "../../../types";
import { useCreateLabel, useDeleteLabel, useProjectLabels, useUpdateLabel } from "../hooks/useProjects";

const DEFAULT_COLOR = "#7c3aed";

export function LabelsManager({ projectId, canManage }: { projectId: string; canManage: boolean }) {
  const labelsQuery = useProjectLabels(projectId);
  const createLabelMutation = useCreateLabel(projectId);
  const updateLabelMutation = useUpdateLabel(projectId);
  const deleteLabelMutation = useDeleteLabel(projectId);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const [editingColor, setEditingColor] = useState(DEFAULT_COLOR);
  const [newName, setNewName] = useState("");
  const [newColor, setNewColor] = useState(DEFAULT_COLOR);
  const [deleteTarget, setDeleteTarget] = useState<LabelDTO | null>(null);

  const startEdit = (label: LabelDTO) => {
    setEditingId(label.id);
    setEditingName(label.name);
    setEditingColor(label.color);
  };

  const commitEdit = async (label: LabelDTO) => {
    const name = editingName.trim();
    if (!name) return;
    if (name === label.name && editingColor === label.color) {
      setEditingId(null);
      return;
    }
    const ok = await updateLabelMutation
      .mutateAsync({ labelId: label.id, input: { name, color: editingColor } })
      .catch(() => null);
    if (ok !== null) {
      setEditingId(null);
    }
  };

  const handleCreate = async (event: React.FormEvent) => {
    event.preventDefault();
    const name = newName.trim();
    if (!name) return;
    const created = await createLabelMutation
      .mutateAsync({ name, color: newColor })
      .catch(() => null);
    if (created) {
      setNewName("");
      setNewColor(DEFAULT_COLOR);
    }
  };

  if (labelsQuery.isPending) {
    return <p className="page-status">Loading labels…</p>;
  }
  if (labelsQuery.isError) {
    return (
      <p className="form-error" role="alert">
        {getApiErrorMessage(labelsQuery.error)}
      </p>
    );
  }

  const labels = labelsQuery.data ?? [];

  return (
    <div className="settings-labels">
      {labels.length === 0 && <p className="settings-section__empty">No labels yet.</p>}

      <ul className="settings-labels__list">
        {labels.map((label) => (
          <li key={label.id} className="settings-labels__row">
            {editingId === label.id ? (
              <form
                className="settings-inline-form"
                onSubmit={(event) => {
                  event.preventDefault();
                  void commitEdit(label);
                }}
              >
                <input
                  type="color"
                  className="settings-labels__color"
                  value={editingColor}
                  onChange={(event) => setEditingColor(event.target.value)}
                  aria-label={`Color for ${label.name}`}
                />
                <Input
                  value={editingName}
                  onChange={(event) => setEditingName(event.target.value)}
                  aria-label={`Rename label ${label.name}`}
                  autoFocus
                />
                <Button type="submit" isLoading={updateLabelMutation.isPending}>
                  Save
                </Button>
                <Button variant="secondary" onClick={() => setEditingId(null)}>
                  Cancel
                </Button>
              </form>
            ) : (
              <>
                <span className="label-chip label-chip--static" style={{ borderColor: label.color }}>
                  <span className="label-chip__dot" style={{ background: label.color }} />
                  {label.name}
                </span>
                {canManage && (
                  <span className="settings-labels__actions">
                    <Button variant="secondary" onClick={() => startEdit(label)}>
                      Edit
                    </Button>
                    <Button variant="destructive" onClick={() => setDeleteTarget(label)}>
                      Delete
                    </Button>
                  </span>
                )}
              </>
            )}
          </li>
        ))}
      </ul>

      {(updateLabelMutation.isError || deleteLabelMutation.isError) && (
        <p className="form-error" role="alert">
          {getApiErrorMessage(updateLabelMutation.error ?? deleteLabelMutation.error)}
        </p>
      )}

      {canManage && (
        <form className="settings-inline-form" onSubmit={handleCreate}>
          <input
            type="color"
            className="settings-labels__color"
            value={newColor}
            onChange={(event) => setNewColor(event.target.value)}
            aria-label="New label color"
          />
          <Input
            value={newName}
            onChange={(event) => setNewName(event.target.value)}
            placeholder="New label name"
            aria-label="New label name"
          />
          <Button type="submit" isLoading={createLabelMutation.isPending} disabled={!newName.trim()}>
            Add label
          </Button>
          {createLabelMutation.isError && (
            <p className="form-error" role="alert">
              {getApiErrorMessage(createLabelMutation.error)}
            </p>
          )}
        </form>
      )}

      {deleteTarget && (
        <ConfirmDialog
          title={`Delete label "${deleteTarget.name}"?`}
          message="The label is removed from every issue that carries it."
          confirmLabel="Delete label"
          isLoading={deleteLabelMutation.isPending}
          onConfirm={async () => {
            const ok = await deleteLabelMutation.mutateAsync(deleteTarget.id).catch(() => null);
            if (ok !== null) {
              setDeleteTarget(null);
            }
          }}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
}
