import type { Label, Project, ProjectMember, WorkspaceMember } from "../../generated/prisma";
import { prisma } from "../../database/prisma";

type Db = typeof prisma;

export const labelsRepository = {
  findProjectById(id: string, db: Db = prisma): Promise<Project | null> {
    return db.project.findUnique({ where: { id } });
  },

  findWorkspaceMembership(
    workspaceId: string,
    userId: string,
    db: Db = prisma
  ): Promise<WorkspaceMember | null> {
    return db.workspaceMember.findUnique({
      where: { workspaceId_userId: { workspaceId, userId } },
    });
  },

  findProjectMembership(
    projectId: string,
    userId: string,
    db: Db = prisma
  ): Promise<ProjectMember | null> {
    return db.projectMember.findUnique({
      where: { projectId_userId: { projectId, userId } },
    });
  },

  listLabels(projectId: string, db: Db = prisma): Promise<Label[]> {
    return db.label.findMany({ where: { projectId }, orderBy: { name: "asc" } });
  },

  findLabelById(id: string, db: Db = prisma): Promise<Label | null> {
    return db.label.findUnique({ where: { id } });
  },

  createLabel(data: { projectId: string; name: string; color: string }, db: Db = prisma): Promise<Label> {
    return db.label.create({ data });
  },

  updateLabel(id: string, data: { name?: string; color?: string }, db: Db = prisma): Promise<Label> {
    return db.label.update({ where: { id }, data });
  },

  deleteLabel(id: string, db: Db = prisma): Promise<Label> {
    return db.label.delete({ where: { id } });
  },
};
