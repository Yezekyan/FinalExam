import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button, ConfirmDialog } from "../../../components/ui";
import { getApiErrorCode, getApiErrorMessage } from "../../../lib/apiClient";
import { useDeleteIssue, useUpdateIssue } from "../hooks/useIssues";
import { issueEditFormSchema, type IssueEditFormValues } from "../schemas/issues.schemas";
import type { IssueDTO, LabelDTO, ProjectMemberDTO, ProjectRole } from "../../../types";
import type { UpdateIssueRequest } from "@flowboard/contracts";

const TYPE_OPTIONS: { value: IssueDTO["type"]; label: string }[] = [
  { value: "TASK", label: "Task" },
  { value: "BUG", label: "Bug" },
  { value: "STORY", label: "Story" },
  { value: "EPIC", label: "Epic" },
];

const PRIORITY_OPTIONS: { value: IssueDTO["priority"]; label: string }[] = [
  { value: "LOW", label: "Low" },
  { value: "MEDIUM", label: "Medium" },
  { value: "HIGH", label: "High" },
  { value: "URGENT", label: "Urgent" },
];

function buildDefaults(issue: IssueDTO): IssueEditFormValues {
  return {
    title: issue.title,
    description: issue.description ?? "",
    type: issue.type,
    priority: issue.priority,
    assigneeId: issue.assignee?.id ?? "",
    dueDate: issue.dueDate ? issue.dueDate.slice(0, 10) : "",
  };
}

function sameIds(a: string[], b: string[]): boolean {
  if (a.length !== b.length) {
    return false;
  }
  const sortedA = [...a].sort();
  const sortedB = [...b].sort();
  return sortedA.every((id, index) => id === sortedB[index]);
}

export function IssueEditForm({
  issue,
  projectId,
  projectRole,
  currentUserId,
  members,
  labels,
  onDeleted,
  refetchIssue,
}: {
  issue: IssueDTO;
  projectId: string;
  projectRole: ProjectRole;
  currentUserId: string;
  members: ProjectMemberDTO[];
  labels: LabelDTO[];
  onDeleted: () => void;
  refetchIssue: () => Promise<unknown>;
}) {
  const canEdit = projectRole === "PROJECT_ADMIN" || projectRole === "PROJECT_MEMBER";
  const canDelete =
    projectRole === "PROJECT_ADMIN" ||
    (projectRole === "PROJECT_MEMBER" && issue.reporter.id === currentUserId);

  const updateMutation = useUpdateIssue(issue.id);
  const deleteMutation = useDeleteIssue(issue.id, projectId);

  const baselineLabelIds = issue.labels.map((label) => label.id);
  const [labelIds, setLabelIds] = useState<string[]>(baselineLabelIds);
  const [conflict, setConflict] = useState(false);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, dirtyFields, isDirty },
  } = useForm<IssueEditFormValues>({
    resolver: zodResolver(issueEditFormSchema),
    defaultValues: buildDefaults(issue),
  });

  const labelIdsChanged = !sameIds(labelIds, baselineLabelIds);

  const onSubmit = handleSubmit(async (values) => {
    const payload: UpdateIssueRequest = { expectedVersion: issue.version };
    let hasChange = false;

    if (dirtyFields.title) {
      payload.title = values.title.trim();
      hasChange = true;
    }
    if (dirtyFields.description) {
      payload.description = values.description.trim() === "" ? null : values.description.trim();
      hasChange = true;
    }
    if (dirtyFields.type) {
      payload.type = values.type;
      hasChange = true;
    }
    if (dirtyFields.priority) {
      payload.priority = values.priority;
      hasChange = true;
    }
    if (dirtyFields.assigneeId) {
      payload.assigneeId = values.assigneeId === "" ? null : values.assigneeId;
      hasChange = true;
    }
    if (dirtyFields.dueDate) {
      payload.dueDate = values.dueDate === "" ? null : new Date(values.dueDate);
      hasChange = true;
    }
    if (labelIdsChanged) {
      payload.labelIds = labelIds;
      hasChange = true;
    }

    if (!hasChange) {
      return;
    }

    try {
      const updated = await updateMutation.mutateAsync(payload);
      setConflict(false);
      reset(buildDefaults(updated));
      setLabelIds(updated.labels.map((label) => label.id));
    } catch (err) {
      if (getApiErrorCode(err) === "ISSUE_VERSION_CONFLICT") {
        setConflict(true);
        await refetchIssue();
      }
    }
  });

  const fieldsDisabled = !canEdit;

  return (
    <div className="issue-edit-form">
      {conflict && (
        <p className="issue-edit-form__conflict" role="alert">
          This issue was changed by someone else. Your edits are kept below — review and press Save
          again to apply them against the latest version.
        </p>
      )}

      <form onSubmit={onSubmit} noValidate>
        <div className="field">
          <label className="field__label" htmlFor="issue-edit-title">
            Title
          </label>
          <input
            id="issue-edit-title"
            className="input"
            disabled={fieldsDisabled}
            {...register("title")}
          />
          {errors.title && <p className="field__error">{errors.title.message}</p>}
        </div>

        <div className="field">
          <label className="field__label" htmlFor="issue-edit-description">
            Description
          </label>
          <textarea
            id="issue-edit-description"
            className="input textarea"
            rows={5}
            disabled={fieldsDisabled}
            {...register("description")}
          />
        </div>

        <div className="issue-edit-form__row">
          <div className="field">
            <label className="field__label" htmlFor="issue-edit-type">
              Type
            </label>
            <select id="issue-edit-type" className="input" disabled={fieldsDisabled} {...register("type")}>
              {TYPE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label className="field__label" htmlFor="issue-edit-priority">
              Priority
            </label>
            <select
              id="issue-edit-priority"
              className="input"
              disabled={fieldsDisabled}
              {...register("priority")}
            >
              {PRIORITY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="issue-edit-form__row">
          <div className="field">
            <label className="field__label" htmlFor="issue-edit-assignee">
              Assignee
            </label>
            <select
              id="issue-edit-assignee"
              className="input"
              disabled={fieldsDisabled}
              {...register("assigneeId")}
            >
              <option value="">Unassigned</option>
              {members.map((member) => (
                <option key={member.userId} value={member.userId}>
                  {member.user.displayName}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label className="field__label" htmlFor="issue-edit-due-date">
              Due date
            </label>
            <input
              id="issue-edit-due-date"
              type="date"
              className="input"
              disabled={fieldsDisabled}
              {...register("dueDate")}
            />
          </div>
        </div>

        {labels.length > 0 && (
          <div className="field">
            <span className="field__label">Labels</span>
            <div className="issue-edit-form__labels">
              {labels.map((label) => {
                const checked = labelIds.includes(label.id);
                return (
                  <label key={label.id} className="label-chip" style={{ borderColor: label.color }}>
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={fieldsDisabled}
                      onChange={(event) => {
                        setLabelIds((current) =>
                          event.target.checked
                            ? [...current, label.id]
                            : current.filter((id) => id !== label.id)
                        );
                      }}
                    />
                    <span className="label-chip__dot" style={{ background: label.color }} />
                    {label.name}
                  </label>
                );
              })}
            </div>
          </div>
        )}

        {updateMutation.isError && getApiErrorCode(updateMutation.error) !== "ISSUE_VERSION_CONFLICT" && (
          <p className="form-error" role="alert">
            {getApiErrorMessage(updateMutation.error)}
          </p>
        )}

        {canEdit && (
          <div className="issue-edit-form__actions">
            <Button type="submit" isLoading={updateMutation.isPending} disabled={!isDirty && !labelIdsChanged}>
              Save
            </Button>
            {canDelete && (
              <Button
                type="button"
                variant="destructive"
                onClick={() => setIsConfirmingDelete(true)}
                disabled={deleteMutation.isPending}
              >
                Delete issue
              </Button>
            )}
          </div>
        )}
      </form>

      {isConfirmingDelete && (
        <ConfirmDialog
          title="Delete issue"
          message={`${issue.key} will be removed from the board. This cannot be undone.`}
          confirmLabel="Delete"
          isLoading={deleteMutation.isPending}
          onCancel={() => setIsConfirmingDelete(false)}
          onConfirm={async () => {
            try {
              await deleteMutation.mutateAsync();
              onDeleted();
            } catch {
            }
          }}
        />
      )}
    </div>
  );
}
