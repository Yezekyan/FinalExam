import { useNavigate } from "react-router-dom";
import type { ProjectListItemDTO } from "../../../types";

export function ProjectCard({ project }: { project: ProjectListItemDTO }) {
  const navigate = useNavigate();
  const isClickable = project.role !== null;

  const body = (
    <>
      <div className="project-card__stamp">{project.key}</div>
      <h3 className="project-card__name">{project.name}</h3>
      {project.description && <p className="project-card__description">{project.description}</p>}
      <div className="project-card__footer">
        <span className="project-card__role">{project.role ?? "No project access"}</span>
      </div>
    </>
  );

  if (!isClickable) {
    return <article className="project-card project-card--disabled">{body}</article>;
  }

  return (
    <button
      type="button"
      className="project-card project-card--clickable"
      onClick={() => navigate(`/projects/${project.id}/board`)}
    >
      {body}
    </button>
  );
}
