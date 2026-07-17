import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Button, Input } from "../../../components/ui";
import { getApiErrorMessage } from "../../../lib/apiClient";
import { useCreateProject } from "../hooks/useProjects";
import { createProjectRequestSchema, type CreateProjectRequest } from "../schemas/projects.schemas";

const emptyToUndefined = (value: string) => (value === "" ? undefined : value);

export function CreateProjectForm({
  workspaceId,
  onSuccess,
}: {
  workspaceId: string;
  onSuccess: () => void;
}) {
  const createProjectMutation = useCreateProject(workspaceId);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CreateProjectRequest>({ resolver: zodResolver(createProjectRequestSchema) });

  const onSubmit = handleSubmit(async (values) => {
    try {
      await createProjectMutation.mutateAsync(values);
    } catch {
      return;
    }
    onSuccess();
  });

  return (
    <form className="auth-form" onSubmit={onSubmit} noValidate>
      <div className="field">
        <label className="field__label" htmlFor="project-name">
          Project name
        </label>
        <Input id="project-name" autoFocus {...register("name")} />
        {errors.name && <p className="field__error">{errors.name.message}</p>}
      </div>

      <div className="field">
        <label className="field__label" htmlFor="project-key">
          Key (optional — derived from the name if left blank)
        </label>
        <Input
          id="project-key"
          placeholder="e.g. WEB"
          {...register("key", { setValueAs: emptyToUndefined })}
        />
        {errors.key && <p className="field__error">{errors.key.message}</p>}
      </div>

      <div className="field">
        <label className="field__label" htmlFor="project-description">
          Description (optional)
        </label>
        <textarea
          id="project-description"
          className="input textarea"
          {...register("description", { setValueAs: emptyToUndefined })}
        />
        {errors.description && <p className="field__error">{errors.description.message}</p>}
      </div>

      {createProjectMutation.isError && (
        <p className="form-error" role="alert">
          {getApiErrorMessage(createProjectMutation.error)}
        </p>
      )}

      <Button type="submit" isLoading={createProjectMutation.isPending}>
        Create project
      </Button>
    </form>
  );
}
