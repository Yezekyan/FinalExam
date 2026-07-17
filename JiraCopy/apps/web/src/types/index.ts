export interface UserDTO {
  id: string;
  email: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  createdAt: string;
}

export interface ApiEnvelope<T> {
  data: T;
}

export interface PageMeta {
  nextCursor: string | null;
  hasMore: boolean;
}

export interface PaginatedEnvelope<T> {
  data: T[];
  meta: PageMeta;
}

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    requestId?: string;
    details?: unknown;
  };
}

export type WorkspaceRole = "OWNER" | "ADMIN" | "MEMBER";

export interface WorkspaceDTO {
  id: string;
  name: string;
  slug: string;
  createdById: string;
  createdAt: string;
  updatedAt: string;
}

export interface WorkspaceWithRoleDTO extends WorkspaceDTO {
  role: WorkspaceRole;
}

export interface WorkspaceMemberDTO {
  userId: string;
  role: WorkspaceRole;
  joinedAt: string;
  user: {
    id: string;
    email: string;
    username: string;
    displayName: string;
    avatarUrl: string | null;
  };
}

export type ProjectRole = "PROJECT_ADMIN" | "PROJECT_MEMBER" | "PROJECT_VIEWER";

export interface ProjectDTO {
  id: string;
  workspaceId: string;
  name: string;
  key: string;
  description: string | null;
  createdById: string;
  createdAt: string;
  updatedAt: string;
  archivedAt: string | null;
}

export interface ProjectListItemDTO extends ProjectDTO {
  role: ProjectRole | null;
}

export interface ProjectWithRoleDTO extends ProjectDTO {
  role: ProjectRole;
}

export type IssueType = "TASK" | "BUG" | "STORY" | "EPIC";
export type Priority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

export interface UserSummaryDTO {
  id: string;
  displayName: string;
  avatarUrl: string | null;
}

export interface LabelSummaryDTO {
  id: string;
  name: string;
  color: string;
}

export interface IssueDTO {
  id: string;
  projectId: string;
  columnId: string;
  sequence: number;
  key: string;
  title: string;
  description: string | null;
  type: IssueType;
  priority: Priority;
  position: number;
  version: number;
  dueDate: string | null;
  reporter: UserSummaryDTO;
  assignee: UserSummaryDTO | null;
  labels: LabelSummaryDTO[];
  createdAt: string;
  updatedAt: string;
}

export interface BoardIssueDTO {
  id: string;
  columnId: string;
  sequence: number;
  key: string;
  title: string;
  type: IssueType;
  priority: Priority;
  position: number;
  dueDate: string | null;
  assignee: { id: string; displayName: string; avatarUrl: string | null } | null;
  labels: { id: string; name: string; color: string }[];
}

export interface BoardColumnDTO {
  id: string;
  name: string;
  color: string | null;
  position: number;
  isDoneColumn: boolean;
  issues: BoardIssueDTO[];
}

export interface BoardDTO {
  project: ProjectWithRoleDTO;
  columns: BoardColumnDTO[];
}

export interface ProjectMemberDTO {
  userId: string;
  role: ProjectRole;
  addedById: string;
  joinedAt: string;
  user: {
    id: string;
    email: string;
    username: string;
    displayName: string;
    avatarUrl: string | null;
  };
}

export interface ColumnDTO {
  id: string;
  projectId: string;
  name: string;
  color: string | null;
  position: number;
  isDoneColumn: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface LabelDTO {
  id: string;
  projectId: string;
  name: string;
  color: string;
  createdAt: string;
}

export interface CommentDTO {
  id: string;
  issueId: string;
  author: UserSummaryDTO;
  body: string;
  createdAt: string;
  updatedAt: string;
}

export type ActivityAction =
  | "ISSUE_CREATED"
  | "ISSUE_UPDATED"
  | "ISSUE_MOVED"
  | "ISSUE_DELETED"
  | "ISSUE_ASSIGNED"
  | "ISSUE_PRIORITY_CHANGED"
  | "COMMENT_ADDED"
  | "COMMENT_DELETED"
  | "MEMBER_ADDED"
  | "MEMBER_REMOVED"
  | "COLUMN_CREATED"
  | "COLUMN_RENAMED"
  | "COLUMN_DELETED";

export interface ActivityDTO {
  id: string;
  action: ActivityAction;
  actor: UserSummaryDTO;
  metadata: unknown;
  createdAt: string;
}
