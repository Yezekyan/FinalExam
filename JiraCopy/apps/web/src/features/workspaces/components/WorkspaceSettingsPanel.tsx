import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { updateWorkspaceRequestSchema, type UpdateWorkspaceRequest } from "@flowboard/contracts";
import { Button, ConfirmDialog, Input } from "../../../components/ui";
import { getApiErrorMessage } from "../../../lib/apiClient";
import type { WorkspaceWithRoleDTO } from "../../../types";
import { useDeleteWorkspace, useUpdateWorkspace } from "../hooks/useWorkspaces";

export function WorkspaceSettingsPanel({ workspace }: { workspace: WorkspaceWithRoleDTO }) {
  const navigate = useNavigate();
  const updateWorkspaceMutation = useUpdateWorkspace(workspace.id);
  const deleteWorkspaceMutation = useDeleteWorkspace(workspace.id);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<UpdateWorkspaceRequest>({
    resolver: zodResolver(updateWorkspaceRequestSchema),
    defaultValues: { name: workspace.name },
  });

  const onSubmit = handleSubmit(async (values) => {
    const updated = await updateWorkspaceMutation.mutateAsync(values).catch(() => null);
    if (updated) {
      reset({ name: updated.name });
    }
  });

  return (
    <div className="workspace-settings">
      <form className="settings-inline-form" onSubmit={onSubmit} noValidate>
        <div className="field workspace-settings__name-field">
          <label className="field__label" htmlFor="workspace-settings-name">
            Workspace name
          </label>
          <Input id="workspace-settings-name" {...register("name")} />
          {errors.name && <p className="field__error">{errors.name.message}</p>}
        </div>
        <Button type="submit" disabled={!isDirty} isLoading={updateWorkspaceMutation.isPending}>
          Rename
        </Button>
        {updateWorkspaceMutation.isSuccess && !isDirty && (
          <span className="settings-form__saved" role="status">
            Saved
          </span>
        )}
      </form>

      {updateWorkspaceMutation.isError && (
        <p className="form-error" role="alert">
          {getApiErrorMessage(updateWorkspaceMutation.error)}
        </p>
      )}

      {workspace.role === "OWNER" && (
        <div className="settings-danger">
          <p className="settings-section__hint">
            Deleting the workspace removes every project, board, and issue in it, for every member.
          </p>
          {deleteWorkspaceMutation.isError && (
            <p className="form-error" role="alert">
              {getApiErrorMessage(deleteWorkspaceMutation.error)}
            </p>
          )}
          <Button variant="destructive" onClick={() => setIsDeleteOpen(true)}>
            Delete workspace
          </Button>
        </div>
      )}

      {isDeleteOpen && (
        <ConfirmDialog
          title="Delete this workspace?"
          message="The workspace and everything in it will be removed. This cannot be undone from the app."
          confirmLabel="Delete workspace"
          isLoading={deleteWorkspaceMutation.isPending}
          onConfirm={async () => {
            const ok = await deleteWorkspaceMutation.mutateAsync().catch(() => null);
            if (ok !== null) {
              navigate("/workspaces", { replace: true });
            }
          }}
          onCancel={() => setIsDeleteOpen(false)}
        />
      )}
    </div>
  );
}
