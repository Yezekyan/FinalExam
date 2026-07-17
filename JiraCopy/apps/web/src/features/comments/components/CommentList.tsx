import { useState } from "react";
import { ConfirmDialog } from "../../../components/ui";
import { getApiErrorMessage } from "../../../lib/apiClient";
import { formatAbsoluteTime, formatRelativeTime } from "../../../lib/format";
import type { CommentDTO, ProjectRole } from "../../../types";
import { useComments, useDeleteComment, useUpdateComment } from "../hooks/useComments";

function canEditComment(role: ProjectRole, authorId: string, userId: string): boolean {
  return (role === "PROJECT_ADMIN" || role === "PROJECT_MEMBER") && authorId === userId;
}

function canDeleteComment(role: ProjectRole, authorId: string, userId: string): boolean {
  if (role === "PROJECT_ADMIN") {
    return true;
  }
  return role === "PROJECT_MEMBER" && authorId === userId;
}

function CommentRow({
  comment,
  issueId,
  canEdit,
  canDelete,
}: {
  comment: CommentDTO;
  issueId: string;
  canEdit: boolean;
  canDelete: boolean;
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(comment.body);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const updateMutation = useUpdateComment(issueId);
  const deleteMutation = useDeleteComment(issueId);

  const startEdit = () => {
    setDraft(comment.body);
    setIsEditing(true);
  };

  const saveEdit = async () => {
    const body = draft.trim();
    if (body.length === 0 || body === comment.body) {
      setIsEditing(false);
      return;
    }
    try {
      await updateMutation.mutateAsync({ commentId: comment.id, input: { body } });
      setIsEditing(false);
    } catch {
    }
  };

  return (
    <li className="comment">
      <div className="comment__header">
        <span className="comment__avatar" aria-hidden="true">
          {comment.author.displayName.charAt(0).toUpperCase()}
        </span>
        <span className="comment__author">{comment.author.displayName}</span>
        <span className="comment__timestamp" title={formatAbsoluteTime(comment.createdAt)}>
          {formatRelativeTime(comment.createdAt)}
          {comment.updatedAt !== comment.createdAt && " (edited)"}
        </span>
      </div>

      {isEditing ? (
        <div className="comment__edit">
          <textarea
            className="input textarea"
            rows={3}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            autoFocus
          />
          {updateMutation.isError && (
            <p className="form-error" role="alert">
              {getApiErrorMessage(updateMutation.error)}
            </p>
          )}
          <div className="comment__edit-actions">
            <button type="button" className="comment__action" onClick={() => setIsEditing(false)}>
              Cancel
            </button>
            <button
              type="button"
              className="comment__action comment__action--primary"
              onClick={saveEdit}
              disabled={updateMutation.isPending}
            >
              {updateMutation.isPending ? "Saving…" : "Save"}
            </button>
          </div>
        </div>
      ) : (
        <>
          <p className="comment__body">{comment.body}</p>
          {(canEdit || canDelete) && (
            <div className="comment__actions">
              {canEdit && (
                <button type="button" className="comment__action" onClick={startEdit}>
                  Edit
                </button>
              )}
              {canDelete && (
                <button
                  type="button"
                  className="comment__action comment__action--danger"
                  onClick={() => setIsConfirmingDelete(true)}
                >
                  Delete
                </button>
              )}
            </div>
          )}
        </>
      )}

      {isConfirmingDelete && (
        <ConfirmDialog
          title="Delete comment"
          message="This comment will be removed from the thread. This cannot be undone."
          confirmLabel="Delete"
          isLoading={deleteMutation.isPending}
          onCancel={() => setIsConfirmingDelete(false)}
          onConfirm={async () => {
            try {
              await deleteMutation.mutateAsync(comment.id);
              setIsConfirmingDelete(false);
            } catch {
            }
          }}
        />
      )}
    </li>
  );
}

export function CommentList({
  issueId,
  currentUserId,
  projectRole,
}: {
  issueId: string;
  currentUserId: string;
  projectRole: ProjectRole;
}) {
  const commentsQuery = useComments(issueId);
  const comments = commentsQuery.data?.pages.flatMap((page) => page.items) ?? [];

  if (commentsQuery.isPending) {
    return <p className="page-status">Loading comments…</p>;
  }

  if (commentsQuery.isError) {
    return (
      <p className="form-error" role="alert">
        {getApiErrorMessage(commentsQuery.error)}
      </p>
    );
  }

  return (
    <div className="comment-list">
      {comments.length === 0 ? (
        <p className="comment-list__empty">No comments yet.</p>
      ) : (
        <ul className="comment-list__items">
          {comments.map((comment) => (
            <CommentRow
              key={comment.id}
              comment={comment}
              issueId={issueId}
              canEdit={canEditComment(projectRole, comment.author.id, currentUserId)}
              canDelete={canDeleteComment(projectRole, comment.author.id, currentUserId)}
            />
          ))}
        </ul>
      )}

      {commentsQuery.hasNextPage && (
        <button
          type="button"
          className="comment-list__load-more"
          onClick={() => commentsQuery.fetchNextPage()}
          disabled={commentsQuery.isFetchingNextPage}
        >
          {commentsQuery.isFetchingNextPage ? "Loading…" : "Load more"}
        </button>
      )}
    </div>
  );
}
