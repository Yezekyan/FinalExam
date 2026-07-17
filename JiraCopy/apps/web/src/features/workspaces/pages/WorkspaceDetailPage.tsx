import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Button, Modal } from "../../../components/ui";
import { AppTopbar, EmptyState, ErrorState } from "../../../components/shared";
import { getApiErrorCode, getApiErrorMessage } from "../../../lib/apiClient";
import { useCurrentUser } from "../../auth/hooks/useAuth";
import { CreateProjectForm, ProjectCard } from "../../projects/components";
import { useProjects } from "../../projects/hooks/useProjects";
import {
  AddMemberForm,
  MemberList,
  WorkspaceSettingsPanel,
  WorkspaceSwitcher,
} from "../components";
import { useWorkspace, useWorkspaceMembers } from "../hooks/useWorkspaces";

export function WorkspaceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const workspaceId = id ?? "";
  const { data: user } = useCurrentUser();
  const [isCreateProjectOpen, setIsCreateProjectOpen] = useState(false);

  const workspaceQuery = useWorkspace(workspaceId);
  const projectsQuery = useProjects(workspaceId);
  const membersQuery = useWorkspaceMembers(workspaceId);

  return (
    <div>
      <AppTopbar />

      <main className="workspace-detail">
        {workspaceQuery.isPending && <p className="page-status">Loading workspace…</p>}

        {workspaceQuery.isError && (
          <ErrorState
            title={
              getApiErrorCode(workspaceQuery.error) === "WORKSPACE_ACCESS_DENIED"
                ? "You don't have access to this workspace"
                : "Workspace not found"
            }
            description={getApiErrorMessage(workspaceQuery.error)}
          />
        )}

        {workspaceQuery.data && (
          <>
            <div className="workspace-title-strip">
              <div>
                <Link to="/workspaces" className="workspace-title-strip__back">
                  ← All workspaces
                </Link>
                <h1 className="workspace-title-strip__name">{workspaceQuery.data.name}</h1>
                <p className="workspace-title-strip__meta">
                  /{workspaceQuery.data.slug} · {workspaceQuery.data.role}
                </p>
              </div>
              <WorkspaceSwitcher currentWorkspaceId={workspaceQuery.data.id} />
            </div>

            <section className="workspace-section" aria-labelledby="projects-heading">
              <div className="workspace-section__header">
                <h2 id="projects-heading" className="workspace-section__title">
                  Projects
                </h2>
                <Button onClick={() => setIsCreateProjectOpen(true)}>New project</Button>
              </div>

              {projectsQuery.isPending && <p className="page-status">Loading projects…</p>}

              {projectsQuery.isError && (
                <ErrorState
                  title="Could not load projects"
                  description={getApiErrorMessage(projectsQuery.error)}
                />
              )}

              {projectsQuery.data && projectsQuery.data.length === 0 && (
                <EmptyState
                  title="No projects yet"
                  description="Create a project to start tracking issues."
                  action={
                    <Button onClick={() => setIsCreateProjectOpen(true)}>
                      Create your first project
                    </Button>
                  }
                />
              )}

              {projectsQuery.data && projectsQuery.data.length > 0 && (
                <ul className="project-grid">
                  {projectsQuery.data.map((project) => (
                    <li key={project.id}>
                      <ProjectCard project={project} />
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="workspace-section" aria-labelledby="members-heading">
              <div className="workspace-section__header">
                <h2 id="members-heading" className="workspace-section__title">
                  Members
                </h2>
              </div>

              {(workspaceQuery.data.role === "OWNER" || workspaceQuery.data.role === "ADMIN") && (
                <AddMemberForm
                  workspaceId={workspaceQuery.data.id}
                  canGrantAdmin={workspaceQuery.data.role === "OWNER"}
                />
              )}

              {membersQuery.isPending && <p className="page-status">Loading members…</p>}

              {membersQuery.isError && (
                <ErrorState
                  title="Could not load members"
                  description={getApiErrorMessage(membersQuery.error)}
                />
              )}

              {membersQuery.data && user && (
                <MemberList
                  members={membersQuery.data}
                  workspaceId={workspaceQuery.data.id}
                  callerRole={workspaceQuery.data.role}
                  callerUserId={user.id}
                />
              )}
            </section>

            {(workspaceQuery.data.role === "OWNER" || workspaceQuery.data.role === "ADMIN") && (
              <section className="workspace-section" aria-labelledby="workspace-settings-heading">
                <div className="workspace-section__header">
                  <h2 id="workspace-settings-heading" className="workspace-section__title">
                    Workspace settings
                  </h2>
                </div>
                <WorkspaceSettingsPanel workspace={workspaceQuery.data} />
              </section>
            )}
          </>
        )}
      </main>

      {isCreateProjectOpen && workspaceQuery.data && (
        <Modal title="New project" onClose={() => setIsCreateProjectOpen(false)}>
          <CreateProjectForm
            workspaceId={workspaceQuery.data.id}
            onSuccess={() => setIsCreateProjectOpen(false)}
          />
        </Modal>
      )}
    </div>
  );
}
