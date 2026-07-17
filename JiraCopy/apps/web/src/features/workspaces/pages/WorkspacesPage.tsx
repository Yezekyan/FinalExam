import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button, Modal } from "../../../components/ui";
import { AppTopbar, EmptyState, ErrorState } from "../../../components/shared";
import { getApiErrorMessage } from "../../../lib/apiClient";
import { CreateWorkspaceForm } from "../components";
import { useWorkspaces } from "../hooks/useWorkspaces";

export function WorkspacesPage() {
  const navigate = useNavigate();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const workspacesQuery = useWorkspaces();

  return (
    <div>
      <AppTopbar />

      <main className="workspaces-page">
        <div className="page-header">
          <div>
            <p className="page-header__eyebrow">Sheet 01 — Index</p>
            <h1 className="page-header__title">Workspaces</h1>
          </div>
          <Button onClick={() => setIsCreateOpen(true)}>New workspace</Button>
        </div>

        {workspacesQuery.isPending && <p className="page-status">Loading workspaces…</p>}

        {workspacesQuery.isError && (
          <ErrorState
            title="Could not load workspaces"
            description={getApiErrorMessage(workspacesQuery.error)}
          />
        )}

        {workspacesQuery.data && workspacesQuery.data.length === 0 && (
          <EmptyState
            title="No workspaces yet"
            description="Create a workspace to start organizing projects with your team."
            action={
              <Button onClick={() => setIsCreateOpen(true)}>Create your first workspace</Button>
            }
          />
        )}

        {workspacesQuery.data && workspacesQuery.data.length > 0 && (
          <ul className="workspace-grid">
            {workspacesQuery.data.map((workspace) => (
              <li key={workspace.id}>
                <button
                  type="button"
                  className="workspace-card"
                  onClick={() => navigate(`/workspaces/${workspace.id}`)}
                >
                  <span className="workspace-card__stamp">{workspace.role}</span>
                  <span className="workspace-card__name">{workspace.name}</span>
                  <span className="workspace-card__slug">/{workspace.slug}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </main>

      {isCreateOpen && (
        <Modal title="New workspace" onClose={() => setIsCreateOpen(false)}>
          <CreateWorkspaceForm onSuccess={() => setIsCreateOpen(false)} />
        </Modal>
      )}
    </div>
  );
}
