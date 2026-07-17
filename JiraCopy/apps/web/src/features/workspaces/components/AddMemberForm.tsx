import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { Button, Input } from "../../../components/ui";
import { getApiErrorMessage } from "../../../lib/apiClient";
import { useAddWorkspaceMember } from "../hooks/useWorkspaces";
import { addWorkspaceMemberRequestSchema } from "../schemas/workspaces.schemas";

type AddMemberFormValues = z.input<typeof addWorkspaceMemberRequestSchema>;

export function AddMemberForm({
  workspaceId,
  canGrantAdmin,
}: {
  workspaceId: string;
  canGrantAdmin: boolean;
}) {
  const addMemberMutation = useAddWorkspaceMember(workspaceId);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AddMemberFormValues>({
    resolver: zodResolver(addWorkspaceMemberRequestSchema),
    defaultValues: { email: "", role: "MEMBER" },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      await addMemberMutation.mutateAsync({ email: values.email, role: values.role ?? "MEMBER" });
      reset({ email: "", role: "MEMBER" });
    } catch {
    }
  });

  return (
    <form className="member-add-form" onSubmit={onSubmit} noValidate>
      <div className="field member-add-form__email">
        <label className="field__label" htmlFor="member-email">
          Add member by email
        </label>
        <Input
          id="member-email"
          type="email"
          placeholder="teammate@example.com"
          {...register("email")}
        />
        {errors.email && <p className="field__error">{errors.email.message}</p>}
      </div>

      <div className="field member-add-form__role">
        <label className="field__label" htmlFor="member-role">
          Role
        </label>
        <select id="member-role" className="input" {...register("role")}>
          <option value="MEMBER">Member</option>
          {canGrantAdmin && <option value="ADMIN">Admin</option>}
        </select>
      </div>

      <Button type="submit" variant="secondary" isLoading={addMemberMutation.isPending}>
        Add
      </Button>

      {addMemberMutation.isError && (
        <p className="form-error" role="alert">
          {getApiErrorMessage(addMemberMutation.error)}
        </p>
      )}
    </form>
  );
}
