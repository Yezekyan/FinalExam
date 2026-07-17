import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Button } from "../../../components/ui";
import { getApiErrorMessage } from "../../../lib/apiClient";
import { useCreateComment } from "../hooks/useComments";
import { createCommentRequestSchema, type CreateCommentRequest } from "../schemas/comments.schemas";

export function CommentForm({ issueId }: { issueId: string }) {
  const createCommentMutation = useCreateComment(issueId);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateCommentRequest>({
    resolver: zodResolver(createCommentRequestSchema),
    defaultValues: { body: "" },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      await createCommentMutation.mutateAsync(values);
      reset({ body: "" });
    } catch {
    }
  });

  return (
    <form className="comment-form" onSubmit={onSubmit} noValidate>
      <div className="field">
        <label className="field__label" htmlFor="comment-body">
          Add a comment
        </label>
        <textarea
          id="comment-body"
          className="input textarea"
          rows={3}
          {...register("body")}
        />
        {errors.body && <p className="field__error">{errors.body.message}</p>}
      </div>
      {createCommentMutation.isError && (
        <p className="form-error" role="alert">
          {getApiErrorMessage(createCommentMutation.error)}
        </p>
      )}
      <Button type="submit" variant="secondary" isLoading={createCommentMutation.isPending}>
        Comment
      </Button>
    </form>
  );
}
