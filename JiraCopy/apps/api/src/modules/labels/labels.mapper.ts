import type { Label } from "../../generated/prisma";
import type { LabelDTO } from "./labels.types";

export function toLabelDTO(label: Label): LabelDTO {
  return {
    id: label.id,
    projectId: label.projectId,
    name: label.name,
    color: label.color,
    createdAt: label.createdAt.toISOString(),
  };
}
