export interface UserSummaryDTO {
  id: string;
  displayName: string;
  avatarUrl: string | null;
}

export interface CommentDTO {
  id: string;
  issueId: string;
  author: UserSummaryDTO;
  body: string;
  createdAt: string;
  updatedAt: string;
}
