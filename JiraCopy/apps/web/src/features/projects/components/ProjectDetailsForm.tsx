import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import type { UpdateProjectRequest } from "@flowboard/contracts";
import { Button, Input } from "../../../components/ui";
import { getApiErrorMessage } from "../../../lib/apiClient";
import type { ProjectWithRoleDTO } from "../../../types";
import { useUpdateProject } from "../hooks/useProjects";

const detailsFormSchema = z.object({
  name: z.string().trim().min(1, "Project name is required").max(100),
  description: z.string().trim().max(2000),
});
type DetailsFormValues = z.infer<typeof detailsFormSchema>;

export function ProjectDetailsForm({
  project,
  canManage,
}: {
  project: ProjectWithRoleDTO;
  canManage: boolean;
}) {
  const updateProjectMutation = useUpdateProject(project.id, project.workspaceId);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, dirtyFields, isDirty },
  } = useForm<DetailsFormValues>({
    resolver: zodResolver(detailsFormSchema),
    defaultValues: { name: project.name, description: project.description ?? "" },
  });

  const onSubmit = handleSubmit(async (values) => {
    const input: UpdateProjectRequest = {
      ...(dirtyFields.name ? { name: values.name } : {}),
      ...(dirtyFields.description
        ? { description: values.description === "" ? null : values.description }
        : {}),
    };
    const updated = await updateProjectMutation.mutateAsync(input).catch(() => null);
    if (updated) {
      reset({ name: updated.name, description: updated.description ?? "" });
    }
  });

  return (
    <form className="settings-form" onSubmit={onSubmit} noValidate>
      <div className="field">
        <label className="field__label" htmlFor="settings-project-name">
          Name
        </label>
        <Input id="settings-project-name" disabled={!canManage} {...register("name")} />
        {errors.name && <p className="field__error">{errors.name.message}</p>}
      </div>

      <div className="field">
        <label className="field__label" htmlFor="settings-project-description">
          Description
        </label>
        <textarea
          id="settings-project-description"
          className="input textarea"
          rows={3}
          disabled={!canManage}
          {...register("description")}
        />
        {errors.description && <p className="field__error">{errors.description.message}</p>}
      </div>

      {updateProjectMutation.isError && (
        <p className="form-error" role="alert">
          {getApiErrorMessage(updateProjectMutation.error)}
        </p>
      )}

      {canManage && (
        <div className="settings-form__actions">
          {updateProjectMutation.isSuccess && !isDirty && (
            <span className="settings-form__saved" role="status">
              Saved
            </span>
          )}
          <Button type="submit" disabled={!isDirty} isLoading={updateProjectMutation.isPending}>
            Save changes
          </Button>
        </div>
      )}
    </form>
  );
}
