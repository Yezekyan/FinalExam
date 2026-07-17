import { useState } from "react";
import { useNavigate } from "react-router-dom";
import type { AssignableWorkspaceRole } from "@flowboard/contracts";
import { Button, ConfirmDialog } from "../../../components/ui";
import { getApiErrorMessage } from "../../../lib/apiClient";
import type { WorkspaceMemberDTO, WorkspaceRole } from "../../../types";
import { useRemoveWorkspaceMember, useUpdateWorkspaceMember } from "../hooks/useWorkspaces";

function canRemove(
  callerRole: WorkspaceRole,
  callerUserId: string,
  target: WorkspaceMemberDTO
): boolean {
  if (target.role === "OWNER") return false;
  if (target.userId === callerUserId) return true;
  if (callerRole === "OWNER") return true;
  return callerRole === "ADMIN" && target.role === "MEMBER";
}

export function MemberList({
  members,
  workspaceId,
  callerRole,
  callerUserId,
}: {
  members: WorkspaceMemberDTO[];
  workspaceId: string;
  callerRole: WorkspaceRole;
  callerUserId: string;
}) {
  const navigate = useNavigate();
  const updateMemberMutation = useUpdateWorkspaceMember(workspaceId);
  const removeMemberMutation = useRemoveWorkspaceMember(workspaceId);
  const [removeTarget, setRemoveTarget] = useState<WorkspaceMemberDTO | null>(null);

  if (members.length === 0) {
    return <p className="members-panel__empty">No members yet.</p>;
  }

  return (
    <>
      <ul className="member-list">
        {members.map((member) => {
          const isSelf = member.userId === callerUserId;
          const showRoleSelect = callerRole === "OWNER" && member.role !== "OWNER";
          return (
            <li key={member.userId} className="member-row">
              <span className="member-row__avatar" aria-hidden="true">
                {member.user.displayName.charAt(0).toUpperCase()}
              </span>
              <span className="member-row__identity">
                <span className="member-row__name">
                  {member.user.displayName}
                  {isSelf && <span className="badge">You</span>}
                </span>
                <span className="member-row__email">{member.user.email}</span>
              </span>
              <span className="member-row__controls">
                {showRoleSelect ? (
                  <select
                    className="input"
                    value={member.role}
                    onChange={(event) =>
                      updateMemberMutation.mutate({
                        userId: member.userId,
                        input: { role: event.target.value as AssignableWorkspaceRole },
                      })
                    }
                    aria-label={`Role for ${member.user.displayName}`}
                  >
                    <option value="ADMIN">Admin</option>
                    <option value="MEMBER">Member</option>
                  </select>
                ) : (
                  <span className="badge">{member.role}</span>
                )}
                {canRemove(callerRole, callerUserId, member) && (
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

      {removeTarget && (
        <ConfirmDialog
          title={
            removeTarget.userId === callerUserId
              ? "Leave this workspace?"
              : `Remove ${removeTarget.user.displayName}?`
          }
          message={
            removeTarget.userId === callerUserId
              ? "You will lose access to this workspace and all of its projects."
              : "They will lose access to this workspace and all of its projects."
          }
          confirmLabel={removeTarget.userId === callerUserId ? "Leave workspace" : "Remove member"}
          isLoading={removeMemberMutation.isPending}
          onConfirm={async () => {
            const isSelf = removeTarget.userId === callerUserId;
            const ok = await removeMemberMutation
              .mutateAsync(removeTarget.userId)
              .catch(() => null);
            if (ok !== null) {
              setRemoveTarget(null);
              if (isSelf) {
                navigate("/workspaces", { replace: true });
              }
            }
          }}
          onCancel={() => setRemoveTarget(null)}
        />
      )}
    </>
  );
}
