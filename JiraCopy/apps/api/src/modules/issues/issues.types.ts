import type { ActivityAction, IssueType, Priority } from "../../generated/prisma";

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

export interface ActivityDTO {
  id: string;
  action: ActivityAction;
  actor: UserSummaryDTO;
  metadata: unknown;
  createdAt: string;
}
