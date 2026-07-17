import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  RealtimeClientEvents,
  RealtimeEvents,
  type CommentEventPayload,
  type IssueEventPayload,
  type RealtimeEnvelope,
  type RoomAck,
} from "@flowboard/contracts";
import { connectSocket } from "../../../lib/socketClient";
import { queryKeys } from "../../../lib/queryClient";
import { useUiStore } from "../../../stores/uiStore";

export function useProjectRealtime(projectId: string): { connected: boolean } {
  const queryClient = useQueryClient();
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!projectId) {
      return;
    }
    const socket = connectSocket();

    function join() {
      socket.emit(RealtimeClientEvents.PROJECT_JOIN, projectId, (ack: RoomAck) => {
        if (!ack.ok) {
          console.warn(`realtime: project:join denied (${ack.code})`);
        }
      });
    }

    function invalidateBoard() {
      void queryClient.invalidateQueries({ queryKey: queryKeys.projects.board(projectId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.projects.issues(projectId) });
    }

    function invalidateIssue(issueId: string) {
      void queryClient.invalidateQueries({ queryKey: queryKeys.issues.detail(issueId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.issues.activity(issueId) });
    }

    function invalidateComments(issueId: string) {
      void queryClient.invalidateQueries({ queryKey: queryKeys.issues.comments(issueId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.issues.activity(issueId) });
    }

    function handleConnect() {
      setConnected(true);
      join();
      invalidateBoard();
      const openIssueId = useUiStore.getState().selectedIssueId;
      if (openIssueId) {
        invalidateIssue(openIssueId);
        invalidateComments(openIssueId);
      }
    }

    function handleDisconnect() {
      setConnected(false);
    }

    function handleIssueCreated() {
      invalidateBoard();
    }

    function handleIssueUpdated(envelope: RealtimeEnvelope<IssueEventPayload>) {
      invalidateBoard();
      invalidateIssue(envelope.payload.issueId);
    }

    function handleIssueMoved() {
      invalidateBoard();
    }

    function handleIssueDeleted(envelope: RealtimeEnvelope<IssueEventPayload>) {
      invalidateBoard();
      invalidateIssue(envelope.payload.issueId);
    }

    function handleCommentEvent(envelope: RealtimeEnvelope<CommentEventPayload>) {
      invalidateComments(envelope.payload.issueId);
    }

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on(RealtimeEvents.ISSUE_CREATED, handleIssueCreated);
    socket.on(RealtimeEvents.ISSUE_UPDATED, handleIssueUpdated);
    socket.on(RealtimeEvents.ISSUE_MOVED, handleIssueMoved);
    socket.on(RealtimeEvents.ISSUE_DELETED, handleIssueDeleted);
    socket.on(RealtimeEvents.COMMENT_CREATED, handleCommentEvent);
    socket.on(RealtimeEvents.COMMENT_UPDATED, handleCommentEvent);
    socket.on(RealtimeEvents.COMMENT_DELETED, handleCommentEvent);

    if (socket.connected) {
      handleConnect();
    }

    return () => {
      socket.emit(RealtimeClientEvents.PROJECT_LEAVE, projectId);
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off(RealtimeEvents.ISSUE_CREATED, handleIssueCreated);
      socket.off(RealtimeEvents.ISSUE_UPDATED, handleIssueUpdated);
      socket.off(RealtimeEvents.ISSUE_MOVED, handleIssueMoved);
      socket.off(RealtimeEvents.ISSUE_DELETED, handleIssueDeleted);
      socket.off(RealtimeEvents.COMMENT_CREATED, handleCommentEvent);
      socket.off(RealtimeEvents.COMMENT_UPDATED, handleCommentEvent);
      socket.off(RealtimeEvents.COMMENT_DELETED, handleCommentEvent);
    };
  }, [projectId, queryClient]);

  return { connected };
}
