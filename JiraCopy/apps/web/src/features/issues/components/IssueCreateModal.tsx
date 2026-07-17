import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { Button, Input } from "../../../components/ui";
import { getApiErrorMessage } from "../../../lib/apiClient";
import type { BoardColumnDTO } from "../../../types";
import { useCreateIssue } from "../hooks/useIssues";
import { createIssueRequestSchema, type CreateIssueRequest } from "../schemas/issues.schemas";

type IssueFormValues = z.input<typeof createIssueRequestSchema>;

export function IssueCreateModal({
  projectId,
  columns,
  defaultColumnId,
  onSuccess,
}: {
  projectId: string;
  columns: BoardColumnDTO[];
  defaultColumnId?: string;
  onSuccess: () => void;
}) {
  const createIssueMutation = useCreateIssue(projectId);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<IssueFormValues>({
    resolver: zodResolver(createIssueRequestSchema),
    defaultValues: {
      title: "",
      type: "TASK",
      priority: "MEDIUM",
      columnId: defaultColumnId ?? columns[0]?.id,
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      await createIssueMutation.mutateAsync(values as CreateIssueRequest);
    } catch {
      return;
    }
    onSuccess();
  });

  return (
    <form className="auth-form" onSubmit={onSubmit} noValidate>
      <div className="field">
        <label className="field__label" htmlFor="issue-title">
          Title
        </label>
        <Input id="issue-title" autoFocus {...register("title")} />
        {errors.title && <p className="field__error">{errors.title.message}</p>}
      </div>

      <div className="field">
        <label className="field__label" htmlFor="issue-column">
          Column
        </label>
        <select id="issue-column" className="input" {...register("columnId")}>
          {columns.map((column) => (
            <option key={column.id} value={column.id}>
              {column.name}
            </option>
          ))}
        </select>
      </div>

      <div className="field">
        <label className="field__label" htmlFor="issue-type">
          Type
        </label>
        <select id="issue-type" className="input" {...register("type")}>
          <option value="TASK">Task</option>
          <option value="BUG">Bug</option>
          <option value="STORY">Story</option>
          <option value="EPIC">Epic</option>
        </select>
      </div>

      <div className="field">
        <label className="field__label" htmlFor="issue-priority">
          Priority
        </label>
        <select id="issue-priority" className="input" {...register("priority")}>
          <option value="LOW">Low</option>
          <option value="MEDIUM">Medium</option>
          <option value="HIGH">High</option>
          <option value="URGENT">Urgent</option>
        </select>
      </div>

      {createIssueMutation.isError && (
        <p className="form-error" role="alert">
          {getApiErrorMessage(createIssueMutation.error)}
        </p>
      )}

      <Button type="submit" isLoading={createIssueMutation.isPending}>
        Create issue
      </Button>
    </form>
  );
}
