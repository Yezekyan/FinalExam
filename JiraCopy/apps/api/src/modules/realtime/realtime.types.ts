export type {
  ActorSummary,
  RealtimeEnvelope,
  IssueEventPayload,
  IssueMovedPayload,
  CommentEventPayload,
  RoomAck,
} from "@flowboard/contracts";

export interface SocketUser {
  id: string;
  email: string;
}
