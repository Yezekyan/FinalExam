import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Button, Input } from "../../../components/ui";
import { getApiErrorMessage } from "../../../lib/apiClient";
import { useCreateWorkspace } from "../hooks/useWorkspaces";
import { createWorkspaceRequestSchema, type CreateWorkspaceRequest } from "../schemas/workspaces.schemas";

export function CreateWorkspaceForm({ onSuccess }: { onSuccess: () => void }) {
  const createWorkspaceMutation = useCreateWorkspace();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CreateWorkspaceRequest>({ resolver: zodResolver(createWorkspaceRequestSchema) });

  const onSubmit = handleSubmit(async (values) => {
    try {
      await createWorkspaceMutation.mutateAsync(values);
    } catch {
      return;
    }
    onSuccess();
  });

  return (
    <form className="auth-form" onSubmit={onSubmit} noValidate>
      <div className="field">
        <label className="field__label" htmlFor="workspace-name">
          Workspace name
        </label>
        <Input id="workspace-name" autoFocus {...register("name")} />
        {errors.name && <p className="field__error">{errors.name.message}</p>}
      </div>

      {createWorkspaceMutation.isError && (
        <p className="form-error" role="alert">
          {getApiErrorMessage(createWorkspaceMutation.error)}
        </p>
      )}

      <Button type="submit" isLoading={createWorkspaceMutation.isPending}>
        Create workspace
      </Button>
    </form>
  );
}
