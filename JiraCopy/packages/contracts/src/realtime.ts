export const RealtimeEvents = {
  ISSUE_CREATED: "issue:created",
  ISSUE_UPDATED: "issue:updated",
  ISSUE_MOVED: "issue:moved",
  ISSUE_DELETED: "issue:deleted",
  COMMENT_CREATED: "comment:created",
  COMMENT_UPDATED: "comment:updated",
  COMMENT_DELETED: "comment:deleted",
  PROJECT_MEMBER_ADDED: "project:member-added",
  PROJECT_MEMBER_REMOVED: "project:member-removed",
  PRESENCE_UPDATED: "presence:updated",
} as const;

export type RealtimeEventName = (typeof RealtimeEvents)[keyof typeof RealtimeEvents];

export const RealtimeClientEvents = {
  PROJECT_JOIN: "project:join",
  PROJECT_LEAVE: "project:leave",
} as const;

export type RealtimeClientEventName = (typeof RealtimeClientEvents)[keyof typeof RealtimeClientEvents];

export interface ActorSummary {
  id: string;
  displayName: string;
}

export interface RealtimeEnvelope<TPayload = unknown> {
  eventId: string;
  type: string;
  projectId: string;
  actor: ActorSummary;
  payload: TPayload;
  occurredAt: string;
}

export interface IssueEventPayload {
  issueId: string;
  columnId: string;
}

export interface IssueMovedPayload {
  issueId: string;
  fromColumnId: string;
  toColumnId: string;
}

export interface CommentEventPayload {
  commentId: string;
  issueId: string;
}

export type RoomAck = { ok: true } | { ok: false; code: string };
