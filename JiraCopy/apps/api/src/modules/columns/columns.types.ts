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
