import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Button } from "../../../components/ui";
import { ConfirmDialog } from "../../../components/ui";
import { AppTopbar, ErrorState, ProjectViewToggle } from "../../../components/shared";
import { getApiErrorCode, getApiErrorMessage } from "../../../lib/apiClient";
import { useCurrentUser } from "../../auth/hooks/useAuth";
import { useBoard } from "../../board/hooks/useBoard";
import {
  ColumnsManager,
  LabelsManager,
  ProjectDetailsForm,
  ProjectMembersManager,
} from "../components";
import { useDeleteProject } from "../hooks/useProjects";

function DangerZone({ projectId, workspaceId }: { projectId: string; workspaceId: string }) {
  const navigate = useNavigate();
  const deleteProjectMutation = useDeleteProject(projectId, workspaceId);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  return (
    <div className="settings-danger">
      <p className="settings-section__hint">
        Deleting a project removes its board, issues, and comments for every member.
      </p>
      {deleteProjectMutation.isError && (
        <p className="form-error" role="alert">
          {getApiErrorMessage(deleteProjectMutation.error)}
        </p>
      )}
      <Button variant="destructive" onClick={() => setIsConfirmOpen(true)}>
        Delete project
      </Button>

      {isConfirmOpen && (
        <ConfirmDialog
          title="Delete this project?"
          message="The project and everything in it will be removed. This cannot be undone from the app."
          confirmLabel="Delete project"
          isLoading={deleteProjectMutation.isPending}
          onConfirm={async () => {
            const ok = await deleteProjectMutation.mutateAsync().catch(() => null);
            if (ok !== null) {
              navigate(`/workspaces/${workspaceId}`, { replace: true });
            }
          }}
          onCancel={() => setIsConfirmOpen(false)}
        />
      )}
    </div>
  );
}

export function ProjectSettingsPage() {
  const { id } = useParams<{ id: string }>();
  const projectId = id ?? "";
  const { data: user } = useCurrentUser();
  const boardQuery = useBoard(projectId);

  return (
    <div>
      <AppTopbar />

      {boardQuery.isPending && <p className="page-status">Loading project…</p>}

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

      {boardQuery.data && user && (
        <main className="settings-page">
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
                <h1 className="project-header-strip__name">
                  {boardQuery.data.project.name} — Settings
                </h1>
              </div>
            </div>
            <div className="project-header-strip__actions">
              <ProjectViewToggle projectId={projectId} active="settings" />
            </div>
          </div>

          <div className="settings-page__body">
            <section className="settings-section" aria-labelledby="settings-details-heading">
              <h2 id="settings-details-heading" className="settings-section__title">
                Details
              </h2>
              <ProjectDetailsForm
                project={boardQuery.data.project}
                canManage={boardQuery.data.project.role === "PROJECT_ADMIN"}
              />
            </section>

            <section className="settings-section" aria-labelledby="settings-columns-heading">
              <h2 id="settings-columns-heading" className="settings-section__title">
                Columns
              </h2>
              <ColumnsManager
                projectId={projectId}
                columns={boardQuery.data.columns}
                canManage={boardQuery.data.project.role === "PROJECT_ADMIN"}
              />
            </section>

            <section className="settings-section" aria-labelledby="settings-labels-heading">
              <h2 id="settings-labels-heading" className="settings-section__title">
                Labels
              </h2>
              <LabelsManager
                projectId={projectId}
                canManage={
                  boardQuery.data.project.role === "PROJECT_ADMIN" ||
                  boardQuery.data.project.role === "PROJECT_MEMBER"
                }
              />
            </section>

            <section className="settings-section" aria-labelledby="settings-members-heading">
              <h2 id="settings-members-heading" className="settings-section__title">
                Members
              </h2>
              <ProjectMembersManager
                projectId={projectId}
                workspaceId={boardQuery.data.project.workspaceId}
                canManage={boardQuery.data.project.role === "PROJECT_ADMIN"}
                currentUserId={user.id}
              />
            </section>

            {boardQuery.data.project.role === "PROJECT_ADMIN" && (
              <section
                className="settings-section settings-section--danger"
                aria-labelledby="settings-danger-heading"
              >
                <h2 id="settings-danger-heading" className="settings-section__title">
                  Danger zone
                </h2>
                <DangerZone
                  projectId={projectId}
                  workspaceId={boardQuery.data.project.workspaceId}
                />
              </section>
            )}
          </div>
        </main>
      )}
    </div>
  );
}
