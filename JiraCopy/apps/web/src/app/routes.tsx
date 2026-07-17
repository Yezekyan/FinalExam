import { createBrowserRouter, Navigate, Outlet, useLocation } from "react-router-dom";
import { Button } from "../components/ui";
import { ErrorState } from "../components/shared";
import { AuthPage } from "../features/auth/pages/AuthPage";
import { useCurrentUser } from "../features/auth/hooks/useAuth";
import { WorkspacesPage } from "../features/workspaces/pages/WorkspacesPage";
import { WorkspaceDetailPage } from "../features/workspaces/pages/WorkspaceDetailPage";
import { BoardPage } from "../features/board/pages/BoardPage";
import { IssuesPage } from "../features/issues/pages/IssuesPage";
import { ProfilePage } from "../features/auth/pages/ProfilePage";
import { ProjectSettingsPage } from "../features/projects/pages/ProjectSettingsPage";

function FullScreenLoader() {
  return (
    <div className="page-loader" aria-busy="true">
      Loading…
    </div>
  );
}

function RequireAuth() {
  const { data: user, isPending, isError, refetch } = useCurrentUser();
  const location = useLocation();

  if (isPending) {
    return <FullScreenLoader />;
  }
  if (isError) {
    return (
      <main className="auth-page">
        <div className="auth-card">
          <ErrorState
            title="Can't reach FlowBoard"
            description="Your session couldn't be checked. The server may be briefly unavailable."
          />
          <Button onClick={() => refetch()}>Retry</Button>
        </div>
      </main>
    );
  }
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  return <Outlet />;
}

function RedirectIfAuthed() {
  const { data: user, isPending } = useCurrentUser();

  if (isPending) {
    return <FullScreenLoader />;
  }
  if (user) {
    return <Navigate to="/workspaces" replace />;
  }
  return <Outlet />;
}

export const router = createBrowserRouter([
  { path: "/", element: <Navigate to="/workspaces" replace /> },
  {
    element: <RedirectIfAuthed />,
    children: [
      { path: "/login", element: <AuthPage mode="login" /> },
      { path: "/register", element: <AuthPage mode="register" /> },
    ],
  },
  {
    element: <RequireAuth />,
    children: [
      { path: "/workspaces", element: <WorkspacesPage /> },
      { path: "/workspaces/:id", element: <WorkspaceDetailPage /> },
      { path: "/projects/:id/board", element: <BoardPage /> },
      { path: "/projects/:id/issues", element: <IssuesPage /> },
      { path: "/projects/:id/settings", element: <ProjectSettingsPage /> },
      { path: "/profile", element: <ProfilePage /> },
    ],
  },
  { path: "*", element: <Navigate to="/workspaces" replace /> },
]);
