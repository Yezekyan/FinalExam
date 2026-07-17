import { Link, useNavigate } from "react-router-dom";
import { Button } from "../ui";
import { useCurrentUser, useLogout } from "../../features/auth/hooks/useAuth";

export function AppTopbar() {
  const { data: user } = useCurrentUser();
  const logoutMutation = useLogout();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logoutMutation.mutateAsync().catch(() => {});
    navigate("/login", { replace: true });
  };

  return (
    <header className="topbar">
      <Link to="/workspaces" className="topbar__brand">
        FlowBoard
      </Link>
      <span className="topbar__user">
        <Link to="/profile" className="topbar__profile-link">
          {user?.displayName}
        </Link>
        <Button variant="secondary" onClick={handleLogout} isLoading={logoutMutation.isPending}>
          Sign out
        </Button>
      </span>
    </header>
  );
}
