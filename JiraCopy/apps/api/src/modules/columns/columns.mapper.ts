import type { ProjectColumn } from "../../generated/prisma";
import type { ColumnDTO } from "./columns.types";

export function toColumnDTO(column: ProjectColumn): ColumnDTO {
  return {
    id: column.id,
    projectId: column.projectId,
    name: column.name,
    color: column.color,
    position: Number(column.position),
    isDoneColumn: column.isDoneColumn,
    createdAt: column.createdAt.toISOString(),
    updatedAt: column.updatedAt.toISOString(),
  };
}
