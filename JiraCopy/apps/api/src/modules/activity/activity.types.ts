import type { ActivityAction } from "../../generated/prisma";

export interface UserSummaryDTO {
  id: string;
  displayName: string;
  avatarUrl: string | null;
}

export interface ProjectActivityDTO {
  id: string;
  action: ActivityAction;
  issueId: string | null;
  actor: UserSummaryDTO;
  metadata: unknown;
  createdAt: string;
}
