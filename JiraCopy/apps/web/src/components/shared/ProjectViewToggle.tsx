import { Link } from "react-router-dom";

type ProjectView = "board" | "list" | "settings";

const VIEWS: { view: ProjectView; path: string; label: string }[] = [
  { view: "board", path: "board", label: "Board" },
  { view: "list", path: "issues", label: "List" },
  { view: "settings", path: "settings", label: "Settings" },
];

export function ProjectViewToggle({
  projectId,
  active,
}: {
  projectId: string;
  active: ProjectView;
}) {
  return (
    <nav className="view-toggle" aria-label="Project view">
      {VIEWS.map(({ view, path, label }) => (
        <Link
          key={view}
          to={`/projects/${projectId}/${path}`}
          className={
            view === active ? "view-toggle__link view-toggle__link--active" : "view-toggle__link"
          }
          aria-current={view === active ? "page" : undefined}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
