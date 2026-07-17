import { useEffect, useRef } from "react";
import { ErrorState } from "../../../components/shared";
import { getApiErrorCode, getApiErrorMessage } from "../../../lib/apiClient";
import { useCurrentUser } from "../../auth/hooks/useAuth";
import { CommentForm, CommentList } from "../../comments/components";
import { useProjectLabels, useProjectMembers } from "../../projects/hooks/useProjects";
import { useUiStore } from "../../../stores/uiStore";
import type { ProjectRole } from "../../../types";
import { useIssue, useIssueActivity } from "../hooks/useIssues";
import { ActivityTimeline } from "./ActivityTimeline";
import { IssueEditForm } from "./IssueEditForm";

function DrawerPanel({
  issueId,
  projectId,
  projectRole,
  onClose,
}: {
  issueId: string;
  projectId: string;
  projectRole: ProjectRole;
  onClose: () => void;
}) {
  const { data: user } = useCurrentUser();
  const issueQuery = useIssue(issueId);
  const activityQuery = useIssueActivity(issueId);
  const membersQuery = useProjectMembers(projectId);
  const labelsQuery = useProjectLabels(projectId);

  const canComment = projectRole === "PROJECT_ADMIN" || projectRole === "PROJECT_MEMBER";

  return (
    <aside className="issue-drawer" role="dialog" aria-modal="true" aria-label="Issue details">
      <header className="issue-drawer__header">
        <span className="issue-drawer__key">{issueQuery.data?.key ?? "…"}</span>
        <button type="button" className="issue-drawer__close" onClick={onClose} aria-label="Close issue">
          &times;
        </button>
      </header>

      <div className="issue-drawer__body">
        {issueQuery.isPending && <p className="page-status">Loading issue…</p>}

        {issueQuery.isError && (
          <ErrorState
            title={
              getApiErrorCode(issueQuery.error) === "PROJECT_ACCESS_DENIED"
                ? "You don't have access to this issue"
                : "Issue not found"
            }
            description={getApiErrorMessage(issueQuery.error)}
          />
        )}

        {issueQuery.data && user && (
          <>
            <IssueEditForm
              issue={issueQuery.data}
              projectId={projectId}
              projectRole={projectRole}
              currentUserId={user.id}
              members={membersQuery.data ?? []}
              labels={labelsQuery.data ?? []}
              onDeleted={onClose}
              refetchIssue={issueQuery.refetch}
            />

            <dl className="issue-drawer__meta">
              <div>
                <dt>Reporter</dt>
                <dd>{issueQuery.data.reporter.displayName}</dd>
              </div>
              <div>
                <dt>Created</dt>
                <dd>{new Date(issueQuery.data.createdAt).toLocaleString()}</dd>
              </div>
              <div>
                <dt>Updated</dt>
                <dd>{new Date(issueQuery.data.updatedAt).toLocaleString()}</dd>
              </div>
            </dl>

            <section className="issue-drawer__section">
              <h3 className="issue-drawer__section-title">Comments</h3>
              <CommentList issueId={issueId} currentUserId={user.id} projectRole={projectRole} />
              {canComment && <CommentForm issueId={issueId} />}
            </section>

            <section className="issue-drawer__section">
              <h3 className="issue-drawer__section-title">Activity</h3>
              {activityQuery.isPending && <p className="page-status">Loading activity…</p>}
              {activityQuery.data && <ActivityTimeline activity={activityQuery.data} />}
            </section>
          </>
        )}
      </div>
    </aside>
  );
}

export function IssueDetailDrawer({
  projectId,
  projectRole,
}: {
  projectId: string;
  projectRole: ProjectRole;
}) {
  const selectedIssueId = useUiStore((state) => state.selectedIssueId);
  const closeIssueDrawer = useUiStore((state) => state.closeIssueDrawer);
  const mouseDownOnOverlay = useRef(false);

  useEffect(() => {
    if (!selectedIssueId) {
      return;
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        closeIssueDrawer();
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [selectedIssueId, closeIssueDrawer]);

  if (!selectedIssueId) {
    return null;
  }

  return (
    <div
      className="issue-drawer-overlay"
      onMouseDown={(event) => {
        mouseDownOnOverlay.current = event.target === event.currentTarget;
      }}
      onClick={(event) => {
        if (mouseDownOnOverlay.current && event.target === event.currentTarget) {
          closeIssueDrawer();
        }
      }}
    >
      <DrawerPanel
        key={selectedIssueId}
        issueId={selectedIssueId}
        projectId={projectId}
        projectRole={projectRole}
        onClose={closeIssueDrawer}
      />
    </div>
  );
}
