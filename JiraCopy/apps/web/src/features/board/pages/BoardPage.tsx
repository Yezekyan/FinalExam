import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Button, Modal } from "../../../components/ui";
import { AppTopbar, ErrorState, ProjectViewToggle } from "../../../components/shared";
import { getApiErrorCode, getApiErrorMessage } from "../../../lib/apiClient";
import { IssueCreateModal, IssueDetailDrawer } from "../../issues/components";
import { KanbanBoard } from "../components";
import { useBoard } from "../hooks/useBoard";
import { useProjectRealtime } from "../hooks/useProjectRealtime";

export function BoardPage() {
  const { id } = useParams<{ id: string }>();
  const projectId = id ?? "";
  const boardQuery = useBoard(projectId);
  const { connected: isLive } = useProjectRealtime(projectId);

  const [isCreateIssueOpen, setIsCreateIssueOpen] = useState(false);
  const [createIssueColumnId, setCreateIssueColumnId] = useState<string | undefined>(undefined);

  const openCreateIssue = (columnId?: string) => {
    setCreateIssueColumnId(columnId);
    setIsCreateIssueOpen(true);
  };

  return (
    <div>
      <AppTopbar />

      {boardQuery.isPending && <p className="page-status">Loading board…</p>}

      {boardQuery.isError && (
        <ErrorState
          title={
            getApiErrorCode(boardQuery.error) === "PROJECT_ACCESS_DENIED"
              ? "You don't have access to this project"
              : "Project not found"
          }
          description={getApiErrorMessage(boardQuery.error)}
        />
      )}

      {boardQuery.data && (
        <main className="board-page">
          <div className="project-header-strip">
            <div className="project-header-strip__identity">
              <Link
                to={`/workspaces/${boardQuery.data.project.workspaceId}`}
                className="project-header-strip__back"
              >
                ← Back to workspace
              </Link>
              <div className="project-header-strip__title-row">
                <span className="project-header-strip__key">{boardQuery.data.project.key}</span>
                <h1 className="project-header-strip__name">{boardQuery.data.project.name}</h1>
                <span
                  className={
                    isLive ? "realtime-indicator realtime-indicator--live" : "realtime-indicator"
                  }
                  role="status"
                  aria-label={isLive ? "Live updates connected" : "Live updates offline"}
                >
                  <span className="realtime-indicator__dot" aria-hidden="true" />
                  {isLive ? "LIVE" : "OFFLINE"}
                </span>
              </div>
            </div>
            <div className="project-header-strip__actions">
              <ProjectViewToggle projectId={projectId} active="board" />
              <Button onClick={() => openCreateIssue(undefined)}>New issue</Button>
            </div>
          </div>

          <KanbanBoard projectId={projectId} board={boardQuery.data} onAddIssue={openCreateIssue} />
        </main>
      )}

      {boardQuery.data && (
        <IssueDetailDrawer projectId={projectId} projectRole={boardQuery.data.project.role} />
      )}

      {isCreateIssueOpen && boardQuery.data && (
        <Modal title="New issue" onClose={() => setIsCreateIssueOpen(false)}>
          <IssueCreateModal
            projectId={projectId}
            columns={boardQuery.data.columns}
            defaultColumnId={createIssueColumnId}
            onSuccess={() => setIsCreateIssueOpen(false)}
          />
        </Modal>
      )}
    </div>
  );
}
