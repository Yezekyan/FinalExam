import { useState } from "react";
import { useNavigate } from "react-router-dom";
import type { ProjectRoleValue } from "@flowboard/contracts";
import { Button, ConfirmDialog } from "../../../components/ui";
import { getApiErrorMessage } from "../../../lib/apiClient";
import type { ProjectMemberDTO, ProjectRole } from "../../../types";
import { useWorkspaceMembers } from "../../workspaces/hooks/useWorkspaces";
import {
  useAddProjectMember,
  useProjectMembers,
  useRemoveProjectMember,
  useUpdateProjectMember,
} from "../hooks/useProjects";

const ROLE_OPTIONS: { value: ProjectRole; label: string }[] = [
  { value: "PROJECT_ADMIN", label: "Admin" },
  { value: "PROJECT_MEMBER", label: "Member" },
  { value: "PROJECT_VIEWER", label: "Viewer" },
];

export function ProjectMembersManager({
  projectId,
  workspaceId,
  canManage,
  currentUserId,
}: {
  projectId: string;
  workspaceId: string;
  canManage: boolean;
  currentUserId: string;
}) {
  const navigate = useNavigate();
  const membersQuery = useProjectMembers(projectId);
  const workspaceMembersQuery = useWorkspaceMembers(workspaceId);
  const addMemberMutation = useAddProjectMember(projectId);
  const updateMemberMutation = useUpdateProjectMember(projectId);
  const removeMemberMutation = useRemoveProjectMember(projectId);

  const [addUserId, setAddUserId] = useState("");
  const [addRole, setAddRole] = useState<ProjectRoleValue>("PROJECT_MEMBER");
  const [removeTarget, setRemoveTarget] = useState<ProjectMemberDTO | null>(null);

  if (membersQuery.isPending) {
    return <p className="page-status">Loading members…</p>;
  }
  if (membersQuery.isError) {
    return (
      <p className="form-error" role="alert">
        {getApiErrorMessage(membersQuery.error)}
      </p>
    );
  }

  const members = membersQuery.data ?? [];
  const memberIds = new Set(members.map((member) => member.userId));
  const candidates = (workspaceMembersQuery.data ?? []).filter(
    (wsMember) => !memberIds.has(wsMember.userId)
  );

  const handleAdd = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!addUserId) return;
    const added = await addMemberMutation
      .mutateAsync({ userId: addUserId, role: addRole })
      .catch(() => null);
    if (added) {
      setAddUserId("");
      setAddRole("PROJECT_MEMBER");
    }
  };

  return (
    <div className="settings-members">
      <ul className="settings-members__list">
        {members.map((member) => {
          const isSelf = member.userId === currentUserId;
          return (
            <li key={member.userId} className="settings-members__row">
              <span className="settings-members__identity">
                <span className="settings-members__name">
                  {member.user.displayName}
                  {isSelf && <span className="badge">You</span>}
                </span>
                <span className="settings-members__email">{member.user.email}</span>
              </span>
              <span className="settings-members__actions">
                {canManage ? (
                  <select
                    className="input"
                    value={member.role}
                    onChange={(event) =>
                      updateMemberMutation.mutate({
                        userId: member.userId,
                        input: { role: event.target.value as ProjectRoleValue },
                      })
                    }
                    aria-label={`Role for ${member.user.displayName}`}
                  >
                    {ROLE_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className="badge">{member.role.replace("PROJECT_", "")}</span>
                )}
                {(canManage || isSelf) && (
                  <Button variant="destructive" onClick={() => setRemoveTarget(member)}>
                    {isSelf ? "Leave" : "Remove"}
                  </Button>
                )}
              </span>
            </li>
          );
        })}
      </ul>

      {(updateMemberMutation.isError || removeMemberMutation.isError) && (
        <p className="form-error" role="alert">
          {getApiErrorMessage(updateMemberMutation.error ?? removeMemberMutation.error)}
        </p>
      )}

      {canManage && (
        <form className="settings-inline-form" onSubmit={handleAdd}>
          <select
            className="input"
            value={addUserId}
            onChange={(event) => setAddUserId(event.target.value)}
            aria-label="Workspace member to add"
          >
            <option value="">Add a workspace member…</option>
            {candidates.map((candidate) => (
              <option key={candidate.userId} value={candidate.userId}>
                {candidate.user.displayName} ({candidate.user.email})
              </option>
            ))}
          </select>
          <select
            className="input"
            value={addRole}
            onChange={(event) => setAddRole(event.target.value as ProjectRoleValue)}
            aria-label="Role for the new member"
          >
            {ROLE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <Button type="submit" isLoading={addMemberMutation.isPending} disabled={!addUserId}>
            Add
          </Button>
          {addMemberMutation.isError && (
            <p className="form-error" role="alert">
              {getApiErrorMessage(addMemberMutation.error)}
            </p>
          )}
        </form>
      )}

      {removeTarget && (
        <ConfirmDialog
          title={
            removeTarget.userId === currentUserId
              ? "Leave this project?"
              : `Remove ${removeTarget.user.displayName}?`
          }
          message={
            removeTarget.userId === currentUserId
              ? "You will lose access to this project's board and issues."
              : "They will lose access to this project's board and issues."
          }
          confirmLabel={removeTarget.userId === currentUserId ? "Leave project" : "Remove member"}
          isLoading={removeMemberMutation.isPending}
          onConfirm={async () => {
            const isSelf = removeTarget.userId === currentUserId;
            const ok = await removeMemberMutation
              .mutateAsync(removeTarget.userId)
              .catch(() => null);
            if (ok !== null) {
              setRemoveTarget(null);
              if (isSelf) {
                navigate(`/workspaces/${workspaceId}`, { replace: true });
              }
            }
          }}
          onCancel={() => setRemoveTarget(null)}
        />
      )}
    </div>
  );
}
