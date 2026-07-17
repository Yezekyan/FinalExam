import { useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { Button, Modal } from "../../../components/ui";
import { AppTopbar, EmptyState, ErrorState, ProjectViewToggle } from "../../../components/shared";
import { getApiErrorCode, getApiErrorMessage } from "../../../lib/apiClient";
import { formatRelativeTime } from "../../../lib/format";
import { useUiStore } from "../../../stores/uiStore";
import { useCurrentUser } from "../../auth/hooks/useAuth";
import { useBoard } from "../../board/hooks/useBoard";
import { useProjectRealtime } from "../../board/hooks/useProjectRealtime";
import { useProjectLabels, useProjectMembers } from "../../projects/hooks/useProjects";
import type { IssueDTO, IssueType, Priority } from "../../../types";
import type { IssuesListFilters } from "../api/issues.api";
import { useProjectIssues } from "../hooks/useIssues";
import { IssueCreateModal, IssueDetailDrawer } from "../components";
import {
  IssueFilterBar,
  PRIORITY_FILTER_OPTIONS,
  SORT_FILTER_OPTIONS,
  TYPE_FILTER_OPTIONS,
  type IssueFilterValues,
} from "../components/IssueFilterBar";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const SORT_MAP: Record<string, { sort: IssuesListFilters["sort"]; order: "asc" | "desc" }> = {
  newest: { sort: "createdAt", order: "desc" },
  oldest: { sort: "createdAt", order: "asc" },
  updated: { sort: "updatedAt", order: "desc" },
  priority: { sort: "priority", order: "desc" },
};

const TYPE_LABEL: Record<IssueType, string> = { TASK: "Task", BUG: "Bug", STORY: "Story", EPIC: "Epic" };
const PRIORITY_LABEL: Record<Priority, string> = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
  URGENT: "Urgent",
};

function sanitizeFilters(params: URLSearchParams): IssueFilterValues {
  const type = params.get("type") ?? "";
  const priority = params.get("priority") ?? "";
  const assignee = params.get("assignee") ?? "";
  const label = params.get("label") ?? "";
  const column = params.get("column") ?? "";
  const sort = params.get("sort") ?? "newest";
  return {
    search: params.get("search") ?? "",
    type: (TYPE_FILTER_OPTIONS as readonly string[]).includes(type) ? type : "",
    priority: (PRIORITY_FILTER_OPTIONS as readonly string[]).includes(priority) ? priority : "",
    assignee: assignee === "me" || assignee === "none" || UUID_RE.test(assignee) ? assignee : "",
    label: UUID_RE.test(label) ? label : "",
    column: UUID_RE.test(column) ? column : "",
    sort: SORT_FILTER_OPTIONS.some((option) => option.value === sort) ? sort : "newest",
  };
}

export function IssuesPage() {
  const { id } = useParams<{ id: string }>();
  const projectId = id ?? "";
  const { data: user } = useCurrentUser();
  const [searchParams, setSearchParams] = useSearchParams();
  const openIssueDrawer = useUiStore((state) => state.openIssueDrawer);

  const boardQuery = useBoard(projectId);
  const membersQuery = useProjectMembers(projectId);
  const labelsQuery = useProjectLabels(projectId);
  const { connected: isLive } = useProjectRealtime(projectId);

  const [isCreateIssueOpen, setIsCreateIssueOpen] = useState(false);

  const filterValues = useMemo(() => sanitizeFilters(searchParams), [searchParams]);

  const apiFilters = useMemo<IssuesListFilters>(
    () => ({
      search: filterValues.search || undefined,
      type: (filterValues.type as IssueType) || undefined,
      priority: (filterValues.priority as Priority) || undefined,
      assigneeId: filterValues.assignee === "me" ? user?.id : filterValues.assignee || undefined,
      labelId: filterValues.label || undefined,
      columnId: filterValues.column || undefined,
      ...SORT_MAP[filterValues.sort],
    }),
    [filterValues, user?.id]
  );

  const issuesQuery = useProjectIssues(projectId, apiFilters);
  const issues = useMemo(
    () => issuesQuery.data?.pages.flatMap((page) => page.data) ?? [],
    [issuesQuery.data]
  );

  const hasActiveFilters =
    Boolean(filterValues.search) ||
    Boolean(filterValues.type) ||
    Boolean(filterValues.priority) ||
    Boolean(filterValues.assignee) ||
    Boolean(filterValues.label) ||
    Boolean(filterValues.column);

  const handleFilterChange = (key: keyof IssueFilterValues, value: string) => {
    const next = new URLSearchParams(window.location.search);
    const isDefault = value === "" || (key === "sort" && value === "newest");
    if (isDefault) {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    setSearchParams(next, { replace: true });
  };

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

      {boardQuery.data && (
        <main className="issues-page">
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
              <ProjectViewToggle projectId={projectId} active="list" />
              <Button onClick={() => setIsCreateIssueOpen(true)}>New issue</Button>
            </div>
          </div>

          <section className="issues-page__body">
            <IssueFilterBar
              values={filterValues}
              onChange={handleFilterChange}
              members={membersQuery.data ?? []}
              labels={labelsQuery.data ?? []}
              columns={boardQuery.data.columns}
            />

            {issuesQuery.isPending && <p className="page-status">Loading issues…</p>}

            {issuesQuery.isError && (
              <ErrorState
                title="Couldn't load issues"
                description={getApiErrorMessage(issuesQuery.error)}
              />
            )}

            {issuesQuery.data && issues.length === 0 && (
              <EmptyState
                title={hasActiveFilters ? "No issues match these filters" : "No issues yet"}
                description={
                  hasActiveFilters
                    ? "Try widening or clearing the filters above."
                    : "Create the first issue to get this project moving."
                }
                action={
                  hasActiveFilters ? undefined : (
                    <Button onClick={() => setIsCreateIssueOpen(true)}>New issue</Button>
                  )
                }
              />
            )}

            {issues.length > 0 && (
              <div className="issues-table-wrap">
                <table className="issues-table">
                  <thead>
                    <tr>
                      <th scope="col">Key</th>
                      <th scope="col">Type</th>
                      <th scope="col">Title</th>
                      <th scope="col">Priority</th>
                      <th scope="col">Assignee</th>
                      <th scope="col">Labels</th>
                      <th scope="col">Updated</th>
                    </tr>
                  </thead>
                  <tbody>
                    {issues.map((issue: IssueDTO) => (
                      <tr
                        key={issue.id}
                        className="issues-table__row"
                        onClick={() => openIssueDrawer(issue.id)}
                      >
                        <td className="issues-table__key">{issue.key}</td>
                        <td>
                          <span className="badge">{TYPE_LABEL[issue.type]}</span>
                        </td>
                        <td className="issues-table__title-cell">
                          <button
                            type="button"
                            className="issues-table__title-btn"
                            onClick={(event) => {
                              event.stopPropagation();
                              openIssueDrawer(issue.id);
                            }}
                          >
                            {issue.title}
                          </button>
                        </td>
                        <td>
                          <span
                            className={`priority-tag priority-tag--${issue.priority.toLowerCase()}`}
                          >
                            {PRIORITY_LABEL[issue.priority]}
                          </span>
                        </td>
                        <td className="issues-table__assignee">
                          {issue.assignee ? issue.assignee.displayName : "—"}
                        </td>
                        <td>
                          <span className="issues-table__labels">
                            {issue.labels.map((label) => (
                              <span
                                key={label.id}
                                className="label-chip label-chip--static"
                                style={{ borderColor: label.color }}
                              >
                                <span
                                  className="label-chip__dot"
                                  style={{ background: label.color }}
                                />
                                {label.name}
                              </span>
                            ))}
                          </span>
                        </td>
                        <td className="issues-table__updated">
                          {formatRelativeTime(issue.updatedAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {issuesQuery.hasNextPage && (
              <div className="issues-page__load-more">
                <Button
                  variant="secondary"
                  onClick={() => issuesQuery.fetchNextPage()}
                  isLoading={issuesQuery.isFetchingNextPage}
                >
                  Load more
                </Button>
              </div>
            )}
          </section>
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
            onSuccess={() => setIsCreateIssueOpen(false)}
          />
        </Modal>
      )}
    </div>
  );
}
